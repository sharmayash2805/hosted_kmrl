import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  buildInitialTrains,
  INITIAL_FITNESS,
  INITIAL_JOB_CARDS,
  INITIAL_BRANDING,
  INITIAL_MILEAGE,
  INITIAL_STAFF,
  INITIAL_ALERTS,
  SAMPLE_CREDENTIALS,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
} from './src/data/initialData';
import { GeneticAlgorithmOptimizer } from './src/services/optimizationEngine';
import { WhatIfSimulationEngine } from './src/services/simulationEngine';
import {
  Train,
  FitnessCertificate,
  JobCard,
  BrandingContract,
  MileageRecord,
  StaffMember,
  AlertItem,
  OptimizationResult,
  UserAccount,
  UserRole,
  AuditLogEntry,
} from './src/types/kmrl';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ephemeral or environment-backed 256-bit HMAC secret (never hardcoded in client bundles)
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredUser extends UserAccount {
  passwordSalt: string;
  passwordHash: string;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPasswordConstantTime(password: string, salt: string, expectedHashHex: string): boolean {
  const candidateHex = hashPassword(password, salt);
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(expectedHashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Sanitize log & input strings against CWE-117 log injection and XSS control chars
function cleanText(input: unknown, maxLen = 200): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\r\n\0\t<>]/g, ' ').trim().slice(0, maxLen);
}

// Minimal, zero-dependency HS256 JWT implementation with alg:none rejection
interface TokenPayload {
  sub: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  iat: number;
  exp: number;
}

function signJwt(payload: Omit<TokenPayload, 'iat' | 'exp'>, expiresInSeconds = 8 * 3600): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: TokenPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(signingInput).digest('base64url');
  return `${signingInput}.${signature}`;
}

function verifyJwt(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, signature] = parts;
    const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    if (!header || header.alg !== 'HS256') {
      return null; // Explicitly reject alg:none or unexpected algorithms
    }
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(signingInput).digest('base64url');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as TokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// Build initial hashed user store from SAMPLE_CREDENTIALS
function buildInitialStoredUsers(): StoredUser[] {
  return INITIAL_USERS.map(u => {
    const cred = SAMPLE_CREDENTIALS.find(c => c.id === u.id);
    const rawPassword = cred ? cred.password : 'Default@KMRL2026!';
    const salt = crypto.randomBytes(16).toString('hex');
    return {
      ...u,
      passwordSalt: salt,
      passwordHash: hashPassword(rawPassword, salt),
    };
  });
}

// In-memory application state
let trains: Train[] = buildInitialTrains();
let fitnessCertificates: FitnessCertificate[] = [...INITIAL_FITNESS];
let jobCards: JobCard[] = [...INITIAL_JOB_CARDS];
let brandingContracts: BrandingContract[] = [...INITIAL_BRANDING];
let mileageRecords: MileageRecord[] = [...INITIAL_MILEAGE];
let staffMembers: StaffMember[] = [...INITIAL_STAFF];
let alerts: AlertItem[] = [...INITIAL_ALERTS];
let users: StoredUser[] = buildInitialStoredUsers();
let auditLogs: AuditLogEntry[] = [...INITIAL_AUDIT_LOGS];
let lastOptimizationResult: OptimizationResult | null = null;

function recordAudit(
  actor: { name: string; role: UserRole | 'ANONYMOUS'; email: string },
  action: string,
  resource: string,
  outcome: 'ALLOWED' | 'DENIED' | 'FAILED_AUTH',
  details: string,
  ip = '127.0.0.1'
) {
  const entry: AuditLogEntry = {
    id: `AUD-${1000 + auditLogs.length + 1}`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    actorName: cleanText(actor.name, 80),
    actorRole: actor.role,
    actorEmail: cleanText(actor.email, 80),
    action: cleanText(action, 60),
    resource: cleanText(resource, 100),
    outcome,
    ipAddress: cleanText(ip, 45),
    details: cleanText(details, 240),
  };
  auditLogs.unshift(entry);
  if (auditLogs.length > 250) {
    auditLogs = auditLogs.slice(0, 250);
  }
}

// Pre-run optimization once at startup
try {
  const optimizer = new GeneticAlgorithmOptimizer(trains);
  lastOptimizationResult = optimizer.optimize();
} catch (e) {
  console.error('Initial optimization error:', e);
}

// Rate limiter map
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= maxRequests;
}

interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

function extractUser(req: AuthenticatedRequest): TokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return verifyJwt(token);
}

function requireRoles(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const payload = extractUser(req);
    const clientIp = req.ip || '127.0.0.1';
    if (!payload) {
      recordAudit(
        { name: 'Unauthenticated Client', role: 'ANONYMOUS', email: 'none' },
        `${req.method}_UNAUTHENTICATED`,
        req.originalUrl,
        'FAILED_AUTH',
        'Missing, expired, or invalid Bearer token.',
        clientIp
      );
      return res.status(401).json({
        success: false,
        error: 'Authentication required. Please sign in with a valid KMRL account.',
      });
    }

    // Verify account is still active in store
    const stored = users.find(u => u.id === payload.sub);
    if (!stored || stored.status !== 'Active') {
      recordAudit(
        { name: payload.name, role: payload.role, email: payload.email },
        `${req.method}_SUSPENDED_ACCOUNT`,
        req.originalUrl,
        'DENIED',
        'Account is suspended or no longer active.',
        clientIp
      );
      return res.status(403).json({
        success: false,
        error: 'Account is suspended. Contact System Administrator.',
      });
    }

    if (!allowedRoles.includes(payload.role)) {
      recordAudit(
        { name: payload.name, role: payload.role, email: payload.email },
        `${req.method}_RBAC_DENIED`,
        req.originalUrl,
        'DENIED',
        `Role ${payload.role} is not authorized. Allowed: ${allowedRoles.join(', ')}.`,
        clientIp
      );
      return res.status(403).json({
        success: false,
        error: `Access denied for role ${payload.role}. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }

    req.user = payload;
    next();
  };
}

async function startServer() {
  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Security headers & Cross-Origin Resource Sharing (CORS) for Vercel/Render
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    const requestOrigin = req.headers.origin;
    const envCors = (process.env.CORS_ORIGIN || '').trim();
    const appUrl = (process.env.APP_URL || '').trim();

    let isOriginAllowed = false;
    let allowOriginValue = '*';

    if (!requestOrigin) {
      // Non-browser or same-origin request (curl, Render health check, server-to-server)
      isOriginAllowed = true;
    } else if (envCors === '*' || !envCors) {
      // Permissive in dev or when wildcard specified
      isOriginAllowed = true;
      allowOriginValue = requestOrigin;
    } else {
      const allowedOrigins = envCors.split(',').map(s => s.trim().toLowerCase());
      if (appUrl) allowedOrigins.push(appUrl.toLowerCase());

      const lowerReqOrigin = requestOrigin.toLowerCase();
      if (
        allowedOrigins.includes(lowerReqOrigin) ||
        lowerReqOrigin.endsWith('.vercel.app') ||
        lowerReqOrigin.includes('localhost') ||
        lowerReqOrigin.includes('127.0.0.1')
      ) {
        isOriginAllowed = true;
        allowOriginValue = requestOrigin;
      }
    }

    if (isOriginAllowed && requestOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowOriginValue);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
      if (allowOriginValue !== '*') {
        res.setHeader('Access-Control-Allow-Credentials', 'true');
      }
      res.setHeader('Access-Control-Max-Age', '86400');
      res.setHeader('Vary', 'Origin');
    }

    // Preflight OPTIONS requests respond immediately with 204
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    next();
  });

  // Health check endpoint for Render deployment monitoring and Vercel uptime checks
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'KMRL RISE Metro Operations Backend',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      fleetTotal: trains.length,
      activeAlerts: alerts.filter(a => !a.acknowledged).length,
    });
  });

  // === 0. AUTHENTICATION & RBAC ENDPOINTS ===

  app.post('/api/auth/login', (req, res) => {
    const clientIp = req.ip || '127.0.0.1';
    if (!checkRateLimit(`login:${clientIp}`, 20, 60_000)) {
      return res.status(429).json({
        success: false,
        error: 'Too many sign-in attempts. Please wait 60 seconds before retrying.',
      });
    }

    const identifier = cleanText(req.body?.identifier || req.body?.email || req.body?.username, 100).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        error: 'Both login ID (username or email) and password are required.',
      });
    }

    const foundUser = users.find(
      u => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier
    );

    if (!foundUser || !verifyPasswordConstantTime(password, foundUser.passwordSalt, foundUser.passwordHash)) {
      recordAudit(
        { name: identifier, role: 'ANONYMOUS', email: identifier },
        'AUTH_LOGIN_FAILED',
        '/api/auth/login',
        'FAILED_AUTH',
        'Invalid login identifier or password.',
        clientIp
      );
      return res.status(401).json({
        success: false,
        error: 'Invalid login credentials. Check the sample credentials table and try again.',
      });
    }

    if (foundUser.status !== 'Active') {
      recordAudit(
        { name: foundUser.name, role: foundUser.role, email: foundUser.email },
        'AUTH_LOGIN_SUSPENDED',
        '/api/auth/login',
        'DENIED',
        'Attempted sign-in on suspended account.',
        clientIp
      );
      return res.status(403).json({
        success: false,
        error: 'This user account is currently suspended.',
      });
    }

    foundUser.lastLogin = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    const token = signJwt({
      sub: foundUser.id,
      username: foundUser.username,
      email: foundUser.email,
      name: foundUser.name,
      role: foundUser.role,
    });

    recordAudit(
      { name: foundUser.name, role: foundUser.role, email: foundUser.email },
      'AUTH_LOGIN_SUCCESS',
      '/api/auth/login',
      'ALLOWED',
      `Authenticated session issued for role ${foundUser.role}.`,
      clientIp
    );

    const { passwordSalt: _s, passwordHash: _h, ...safeUser } = foundUser;
    res.json({
      success: true,
      token,
      user: safeUser,
    });
  });

  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    const payload = extractUser(req);
    if (!payload) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }
    const foundUser = users.find(u => u.id === payload.sub);
    if (!foundUser) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    const { passwordSalt: _s, passwordHash: _h, ...safeUser } = foundUser;
    res.json({ success: true, user: safeUser });
  });

  // Admin & User Management Endpoints
  app.get('/api/admin/users', (_req, res) => {
    const safeUsers = users.map(({ passwordSalt: _s, passwordHash: _h, ...u }) => u);
    res.json({ success: true, users: safeUsers });
  });

  app.post('/api/admin/users', requireRoles(['ADMIN']), (req: AuthenticatedRequest, res) => {
    const name = cleanText(req.body?.name, 80);
    const username = cleanText(req.body?.username, 40).toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const email = cleanText(req.body?.email, 80).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const role = req.body?.role as UserRole;
    const department = cleanText(req.body?.department || 'Operations', 60);
    const depotLocation = cleanText(req.body?.depotLocation || 'Muttom Depot OCC', 60);

    const validRoles: UserRole[] = [
      'ADMIN',
      'OCC_CONTROLLER',
      'MAINTENANCE_ENGINEER',
      'SAFETY_INSPECTOR',
      'COMMERCIAL_MANAGER',
    ];

    if (!name || !username || !email || !email.includes('@') || password.length < 8 || !validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user parameters. Provide name, username, valid email, role, and a password of at least 8 characters.',
      });
    }

    if (users.some(u => u.email.toLowerCase() === email || u.username.toLowerCase() === username)) {
      return res.status(409).json({
        success: false,
        error: 'A user with that username or email already exists.',
      });
    }

    const roleLabels: Record<UserRole, string> = {
      ADMIN: 'System Administrator',
      OCC_CONTROLLER: 'Operations Controller',
      MAINTENANCE_ENGINEER: 'Rolling Stock Engineer',
      SAFETY_INSPECTOR: 'Safety & Signalling Inspector',
      COMMERCIAL_MANAGER: 'Commercial & SLA Manager',
    };

    const salt = crypto.randomBytes(16).toString('hex');
    const newUser: StoredUser = {
      id: `USR-${String(users.length + 1).padStart(3, '0')}`,
      username,
      email,
      name,
      role,
      roleLabel: roleLabels[role],
      department,
      depotLocation,
      status: 'Active',
      lastLogin: 'Never',
      permissions:
        role === 'ADMIN'
          ? ['trains:write', 'schedule:write', 'simulate:write', 'fitness:write', 'jobcards:write', 'branding:write', 'users:admin', 'system:reset']
          : role === 'OCC_CONTROLLER'
          ? ['trains:write', 'schedule:write', 'simulate:write', 'alerts:ack']
          : role === 'MAINTENANCE_ENGINEER'
          ? ['jobcards:write', 'mileage:read', 'trains:read']
          : role === 'SAFETY_INSPECTOR'
          ? ['fitness:write', 'alerts:ack', 'trains:read']
          : ['branding:write', 'simulate:write', 'trains:read'],
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt),
    };

    users.push(newUser);
    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'USER_CREATED',
      `/api/admin/users/${newUser.id}`,
      'ALLOWED',
      `Created user ${newUser.email} with role ${newUser.role}.`,
      req.ip
    );

    const { passwordSalt: _s, passwordHash: _h, ...safeUser } = newUser;
    res.status(201).json({ success: true, user: safeUser });
  });

  app.put('/api/admin/users/:id/status', requireRoles(['ADMIN']), (req: AuthenticatedRequest, res) => {
    const { id } = req.params;
    const status = req.body?.status === 'Suspended' ? 'Suspended' : 'Active';
    const target = users.find(u => u.id === id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    if (target.id === req.user!.sub && status === 'Suspended') {
      return res.status(400).json({ success: false, error: 'Administrators cannot suspend their own active session.' });
    }
    target.status = status;
    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'USER_STATUS_UPDATED',
      `/api/admin/users/${id}/status`,
      'ALLOWED',
      `Changed account status for ${target.email} to ${status}.`,
      req.ip
    );
    const { passwordSalt: _s, passwordHash: _h, ...safeUser } = target;
    res.json({ success: true, user: safeUser });
  });

  app.get('/api/admin/audit-logs', (_req, res) => {
    res.json({ success: true, logs: auditLogs });
  });

  // === 1. FLEET & TRAINS ===
  app.get('/api/trains', (_req, res) => {
    res.json({ success: true, trains });
  });

  app.put('/api/trains/:id', requireRoles(['ADMIN', 'OCC_CONTROLLER']), (req: AuthenticatedRequest, res) => {
    const { id } = req.params;
    const index = trains.findIndex(t => t.id === id);
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Train not found' });
    }
    const allowedStatuses = ['SERVICE', 'STANDBY', 'MAINTENANCE'];
    const nextStatus = allowedStatuses.includes(req.body?.status) ? req.body.status : trains[index].status;

    // Safety invariant: cannot force unfit train into revenue SERVICE unless fitnessValid is true
    if (nextStatus === 'SERVICE' && !trains[index].fitnessValid) {
      recordAudit(
        { name: req.user!.name, role: req.user!.role, email: req.user!.email },
        'TRAIN_INDUCTION_BLOCKED',
        `/api/trains/${id}`,
        'DENIED',
        `Safety lock prevented inducting ${trains[index].name} into SERVICE with invalid fitness certificate.`,
        req.ip
      );
      return res.status(400).json({
        success: false,
        error: `Safety violation: ${trains[index].name} has an expired or failed Fitness Certificate and cannot enter revenue service.`,
      });
    }

    trains[index] = {
      ...trains[index],
      status: nextStatus,
      bayLocation: req.body?.bayLocation ? cleanText(req.body.bayLocation, 30) : trains[index].bayLocation,
      cleaningStatus: ['Completed', 'In-Progress', 'Pending'].includes(req.body?.cleaningStatus)
        ? req.body.cleaningStatus
        : trains[index].cleaningStatus,
    };

    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'TRAIN_STATUS_UPDATED',
      `/api/trains/${id}`,
      'ALLOWED',
      `Updated ${trains[index].name} (${id}) status to ${trains[index].status}.`,
      req.ip
    );

    res.json({ success: true, train: trains[index] });
  });

  // === 2. FITNESS CERTIFICATES ===
  app.get('/api/fitness-certificates', (_req, res) => {
    res.json({ success: true, certificates: fitnessCertificates });
  });

  app.put('/api/fitness-certificates/:id', requireRoles(['ADMIN', 'SAFETY_INSPECTOR']), (req: AuthenticatedRequest, res) => {
    const { id } = req.params;
    const index = fitnessCertificates.findIndex(c => c.certificateId === id);
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Certificate not found' });
    }

    const braking = req.body?.braking === 'Fail' ? 'Fail' : req.body?.braking === 'Pass' ? 'Pass' : fitnessCertificates[index].braking;
    const signaling = req.body?.signaling === 'Fail' ? 'Fail' : req.body?.signaling === 'Pass' ? 'Pass' : fitnessCertificates[index].signaling;
    const structuralIntegrity =
      req.body?.structuralIntegrity === 'Fail'
        ? 'Fail'
        : req.body?.structuralIntegrity === 'Pass'
        ? 'Pass'
        : fitnessCertificates[index].structuralIntegrity;
    const expiryDate = req.body?.expiryDate ? cleanText(req.body.expiryDate, 20) : fitnessCertificates[index].expiryDate;
    const isValid =
      typeof req.body?.isValid === 'boolean'
        ? req.body.isValid
        : braking === 'Pass' && signaling === 'Pass' && structuralIntegrity === 'Pass';

    fitnessCertificates[index] = {
      ...fitnessCertificates[index],
      braking,
      signaling,
      structuralIntegrity,
      expiryDate,
      isValid,
    };

    const trainIdx = trains.findIndex(t => t.id === fitnessCertificates[index].trainId);
    if (trainIdx !== -1) {
      trains[trainIdx].fitnessValid = fitnessCertificates[index].isValid;
      if (!trains[trainIdx].fitnessValid && trains[trainIdx].status === 'SERVICE') {
        trains[trainIdx].status = 'MAINTENANCE';
      }
    }

    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'FITNESS_CERT_UPDATED',
      `/api/fitness-certificates/${id}`,
      'ALLOWED',
      `Certificate ${id} (${fitnessCertificates[index].trainName}) set to ${isValid ? 'VALID' : 'REVOKED'}.`,
      req.ip
    );

    res.json({ success: true, certificate: fitnessCertificates[index] });
  });

  // === 3. MAINTENANCE & JOB CARDS ===
  app.get('/api/job-cards', (_req, res) => {
    res.json({ success: true, jobCards });
  });

  app.post('/api/job-cards', requireRoles(['ADMIN', 'MAINTENANCE_ENGINEER']), (req: AuthenticatedRequest, res) => {
    const trainId = cleanText(req.body?.trainId, 20);
    const taskDescription = cleanText(req.body?.taskDescription, 200);
    const technicianAssigned = cleanText(req.body?.technicianAssigned, 80);
    const partsUsed = cleanText(req.body?.partsUsed || 'STANDARD-KIT', 100);
    const hours = Number(req.body?.timeToCompleteHours);

    const foundTrain = trains.find(t => t.id === trainId);
    if (!foundTrain || !taskDescription || !technicianAssigned || !Number.isFinite(hours) || hours <= 0 || hours > 240) {
      return res.status(400).json({
        success: false,
        error: 'Invalid job card input. Provide a valid train, description, technician, and positive hours (0.5 to 240).',
      });
    }

    const newJobCard: JobCard = {
      jobCardId: `JC-${String(jobCards.length + 1).padStart(3, '0')}`,
      trainId: foundTrain.id,
      trainName: foundTrain.name,
      taskDescription,
      dateCreated: new Date().toISOString().split('T')[0],
      status: 'Pending',
      technicianAssigned,
      partsUsed,
      timeToCompleteHours: hours,
      maintenanceType: ['Major', 'Minor', 'Cleaning', 'Branding'].includes(req.body?.maintenanceType)
        ? req.body.maintenanceType
        : 'Minor',
      estimatedCompletion: `${hours} hrs`,
    };
    jobCards.unshift(newJobCard);

    foundTrain.jobCardStatus = 'PENDING';

    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'JOBCARD_CREATED',
      `/api/job-cards/${newJobCard.jobCardId}`,
      'ALLOWED',
      `Created ${newJobCard.jobCardId} for ${foundTrain.name} (${hours}h).`,
      req.ip
    );

    res.status(201).json({ success: true, jobCard: newJobCard });
  });

  app.put('/api/job-cards/:id', requireRoles(['ADMIN', 'MAINTENANCE_ENGINEER']), (req: AuthenticatedRequest, res) => {
    const { id } = req.params;
    const index = jobCards.findIndex(j => j.jobCardId === id);
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Job Card not found' });
    }

    const allowedStatuses: JobCard['status'][] = ['Pending', 'In Progress', 'Completed'];
    const nextStatus = allowedStatuses.includes(req.body?.status) ? req.body.status : jobCards[index].status;

    jobCards[index] = {
      ...jobCards[index],
      status: nextStatus,
      partsUsed: req.body?.partsUsed ? cleanText(req.body.partsUsed, 100) : jobCards[index].partsUsed,
      technicianAssigned: req.body?.technicianAssigned
        ? cleanText(req.body.technicianAssigned, 80)
        : jobCards[index].technicianAssigned,
    };

    const trainIdx = trains.findIndex(t => t.id === jobCards[index].trainId);
    if (trainIdx !== -1) {
      trains[trainIdx].jobCardStatus =
        nextStatus === 'Completed' ? 'COMPLETED' : nextStatus === 'In Progress' ? 'INPROGRESS' : 'PENDING';
    }

    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'JOBCARD_STATUS_UPDATED',
      `/api/job-cards/${id}`,
      'ALLOWED',
      `Updated ${id} (${jobCards[index].trainName}) to ${nextStatus}.`,
      req.ip
    );

    res.json({ success: true, jobCard: jobCards[index] });
  });

  // === 4. BRANDING & COMMERCIAL CONTRACTS ===
  app.get('/api/branding', (_req, res) => {
    res.json({ success: true, branding: brandingContracts });
  });

  app.put('/api/branding/:contractId', requireRoles(['ADMIN', 'COMMERCIAL_MANAGER']), (req: AuthenticatedRequest, res) => {
    const { contractId } = req.params;
    const idx = brandingContracts.findIndex(b => b.contractId === contractId);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: 'Branding contract not found' });
    }

    const priority = Number(req.body?.priority);
    const revenuePerDay = Number(req.body?.revenuePerDay);
    if (!Number.isFinite(priority) || priority < 0 || priority > 3 || !Number.isFinite(revenuePerDay) || revenuePerDay < 0 || revenuePerDay > 500000) {
      return res.status(400).json({
        success: false,
        error: 'Invalid branding contract parameters. Priority must be 0..3 and daily revenue between 0 and 500,000 INR.',
      });
    }

    brandingContracts[idx] = {
      ...brandingContracts[idx],
      priority,
      revenuePerDay,
      advertiser: req.body?.advertiser ? cleanText(req.body.advertiser, 80) : brandingContracts[idx].advertiser,
    };

    const trainIdx = trains.findIndex(t => t.id === brandingContracts[idx].trainId);
    if (trainIdx !== -1) {
      trains[trainIdx].brandingPriority = priority;
      trains[trainIdx].brandingRevenuePerDay = revenuePerDay;
      trains[trainIdx].brandingAdvertiser = brandingContracts[idx].advertiser;
    }

    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'BRANDING_SLA_UPDATED',
      `/api/branding/${contractId}`,
      'ALLOWED',
      `Updated ${brandingContracts[idx].trainName} contract (${brandingContracts[idx].advertiser}) to Tier ${priority}, INR ${revenuePerDay}/day.`,
      req.ip
    );

    res.json({ success: true, contract: brandingContracts[idx] });
  });

  // === 5. MILEAGE & EQUALIZATION ===
  app.get('/api/mileage', (_req, res) => {
    res.json({ success: true, mileage: mileageRecords });
  });

  // === 6. GENETIC ALGORITHM INDUCTION & SCHEDULING ===
  app.post('/api/schedule/optimize', requireRoles(['ADMIN', 'OCC_CONTROLLER']), (req: AuthenticatedRequest, res) => {
    try {
      const rawConfig = req.body || {};
      const config = {
        populationSize: Math.min(500, Math.max(20, Number(rawConfig.populationSize) || 150)),
        generations: Math.min(250, Math.max(10, Number(rawConfig.generations) || 60)),
        minServiceTrains: Math.min(22, Math.max(8, Number(rawConfig.minServiceTrains) || 15)),
        maxCleaningSlots: Math.min(10, Math.max(2, Number(rawConfig.maxCleaningSlots) || 5)),
        crossoverRate: Math.min(0.95, Math.max(0.1, Number(rawConfig.crossoverRate) || 0.7)),
        mutationRate: Math.min(0.8, Math.max(0.01, Number(rawConfig.mutationRate) || 0.2)),
      };

      const optimizer = new GeneticAlgorithmOptimizer(trains, config);
      const result = optimizer.optimize();
      lastOptimizationResult = result;

      result.bestPlan.forEach(p => {
        const trIdx = trains.findIndex(t => t.id === p.trainId);
        if (trIdx !== -1) {
          trains[trIdx].status = p.action;
        }
      });

      recordAudit(
        { name: req.user!.name, role: req.user!.role, email: req.user!.email },
        'GA_SCHEDULE_OPTIMIZED',
        '/api/schedule/optimize',
        'ALLOWED',
        `Executed GA (${config.populationSize} pop, ${config.generations} gen). Service: ${result.serviceCount}, Standby: ${result.standbyCount}, Maint: ${result.maintenanceCount}.`,
        req.ip
      );

      res.json({ success: true, result });
    } catch (error) {
      console.error('Optimization error:', error);
      res.status(500).json({ success: false, error: 'Failed to execute genetic optimization.' });
    }
  });

  app.get('/api/schedule/latest', (_req, res) => {
    if (!lastOptimizationResult) {
      const optimizer = new GeneticAlgorithmOptimizer(trains);
      lastOptimizationResult = optimizer.optimize();
    }
    res.json({ success: true, result: lastOptimizationResult });
  });

  // === 7. WHAT-IF DISRUPTION SIMULATOR ===
  app.post(
    '/api/simulate',
    requireRoles(['ADMIN', 'OCC_CONTROLLER', 'COMMERCIAL_MANAGER']),
    (req: AuthenticatedRequest, res) => {
      try {
        const failures = Array.isArray(req.body?.failures) ? req.body.failures.slice(0, 15) : [];
        const criteria = req.body?.criteria === 'branding' ? 'branding' : 'mileage';
        const baseTimetable = lastOptimizationResult?.timetable || [];

        if (baseTimetable.length === 0) {
          return res.status(400).json({ success: false, error: 'No active schedule found. Run optimizer first.' });
        }

        const simEngine = new WhatIfSimulationEngine(trains, baseTimetable);
        const simResult = simEngine.simulate(failures, criteria);

        recordAudit(
          { name: req.user!.name, role: req.user!.role, email: req.user!.email },
          'DISRUPTION_SIMULATED',
          '/api/simulate',
          'ALLOWED',
          `Simulated ${failures.length} disruption(s) under ${criteria.toUpperCase()} standby replacement policy.`,
          req.ip
        );

        res.json({ success: true, simulation: simResult });
      } catch (error) {
        console.error('Simulation error:', error);
        res.status(500).json({ success: false, error: 'Simulation execution failed.' });
      }
    }
  );

  // === 8. STAFF ROSTER ===
  app.get('/api/staff', (_req, res) => {
    res.json({ success: true, staff: staffMembers });
  });

  // === 9. OPERATIONAL ALERTS ===
  app.get('/api/alerts', (_req, res) => {
    res.json({ success: true, alerts });
  });

  app.post(
    '/api/alerts/ack',
    requireRoles(['ADMIN', 'OCC_CONTROLLER', 'SAFETY_INSPECTOR']),
    (req: AuthenticatedRequest, res) => {
      const id = cleanText(req.body?.id, 30);
      const alert = alerts.find(a => a.id === id);
      if (!alert) {
        return res.status(404).json({ success: false, error: 'Alert not found' });
      }
      alert.acknowledged = true;

      recordAudit(
        { name: req.user!.name, role: req.user!.role, email: req.user!.email },
        'ALERT_ACKNOWLEDGED',
        `/api/alerts/ack/${id}`,
        'ALLOWED',
        `Acknowledged ${alert.level} alert ${id} on ${alert.trainName}.`,
        req.ip
      );

      res.json({ success: true, alerts });
    }
  );

  // === 10. SUMMARY KPIS & STATS ===
  app.get('/api/stats', (_req, res) => {
    const totalFleet = trains.length;
    const inServiceCount = trains.filter(t => t.status === 'SERVICE').length;
    const inStandbyCount = trains.filter(t => t.status === 'STANDBY').length;
    const inMaintenanceCount = trains.filter(t => t.status === 'MAINTENANCE').length;
    const validFitnessCount = fitnessCertificates.filter(c => c.isValid).length;
    const completedJobCardsCount = jobCards.filter(j => j.status === 'Completed').length;
    const totalDailyRevenue = brandingContracts.reduce((sum, b) => sum + b.revenuePerDay, 0);
    const avgFleetMileage = Math.round(trains.reduce((sum, t) => sum + t.totalMileage, 0) / (totalFleet || 1));
    const activeAlertsCount = alerts.filter(a => !a.acknowledged).length;

    res.json({
      success: true,
      stats: {
        totalFleet,
        inServiceCount,
        inStandbyCount,
        inMaintenanceCount,
        fitnessCompliancePercent: Math.round((validFitnessCount / totalFleet) * 100),
        jobCardsCompletedPercent: Math.round((completedJobCardsCount / (jobCards.length || 1)) * 100),
        totalDailyRevenue: Math.round(totalDailyRevenue),
        avgFleetMileage,
        activeAlertsCount,
      },
    });
  });

  // === 11. RESET DATABASE TO INITIAL (ADMIN ONLY) ===
  app.post('/api/reset-data', requireRoles(['ADMIN']), (req: AuthenticatedRequest, res) => {
    trains = buildInitialTrains();
    fitnessCertificates = [...INITIAL_FITNESS];
    jobCards = [...INITIAL_JOB_CARDS];
    brandingContracts = [...INITIAL_BRANDING];
    mileageRecords = [...INITIAL_MILEAGE];
    staffMembers = [...INITIAL_STAFF];
    alerts = [...INITIAL_ALERTS];
    const optimizer = new GeneticAlgorithmOptimizer(trains);
    lastOptimizationResult = optimizer.optimize();

    recordAudit(
      { name: req.user!.name, role: req.user!.role, email: req.user!.email },
      'DATABASE_RESET',
      '/api/reset-data',
      'ALLOWED',
      'Reset KMRL 25-train dataset, certificates, job cards, and schedule to baseline.',
      req.ip
    );

    res.json({ success: true, message: 'KMRL Fleet database reset to baseline.' });
  });

  // Deny unknown /api/* routes explicitly (OWASP A01/A02 deny-by-default)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ success: false, error: 'API endpoint not found.' });
  });

  // === VITE / STATIC / STANDALONE API SERVING ===
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const distIndex = path.resolve(distDir, 'index.html');
    if (fs.existsSync(distIndex)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(distIndex);
      });
    } else {
      // Standalone backend mode on Render without static bundle
      app.get('/', (_req, res) => {
        res.json({
          service: 'KMRL RISE Metro Operations Backend API',
          status: 'OPERATIONAL',
          version: '1.0.0',
          healthCheck: '/api/health',
          documentation: 'Kochi Metro Rail Limited - AI Train Induction & Fleet Operations API',
          endpoints: [
            '/api/health',
            '/api/auth/login',
            '/api/auth/me',
            '/api/trains',
            '/api/stats',
            '/api/schedule/optimize',
            '/api/schedule/latest',
            '/api/simulate',
            '/api/branding',
            '/api/fitness-certificates',
            '/api/job-cards',
            '/api/mileage',
            '/api/staff',
            '/api/alerts',
            '/api/admin/users',
            '/api/admin/audit-logs',
          ],
        });
      });
    }
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`KMRL RISE Server listening on http://0.0.0.0:${PORT}`);
  });

  // Graceful shutdown handling for Render zero-downtime reboots
  const gracefulShutdown = (signal: string) => {
    console.log(`Received ${signal}. Shutting down KMRL RISE Server gracefully...`);
    server.close(() => {
      console.log('HTTP server closed. Exiting process.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('Force closing after timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

startServer().catch(err => {
  console.error('Fatal error starting server:', err);
  process.exit(1);
});
