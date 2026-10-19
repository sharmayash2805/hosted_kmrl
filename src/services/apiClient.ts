import {
  Train,
  FitnessCertificate,
  JobCard,
  BrandingContract,
  MileageRecord,
  StaffMember,
  AlertItem,
  KMRLStats,
  OptimizationResult,
  SimulationResult,
  FailureEvent,
  UserAccount,
  UserRole,
  AuditLogEntry,
} from '../types/kmrl';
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
} from '../data/initialData';
import { GeneticAlgorithmOptimizer, GAConfig } from './optimizationEngine';
import { WhatIfSimulationEngine } from './simulationEngine';

// Base URL for decoupled deployments (Vercel Frontend + Render Backend).
// In Vercel, set VITE_API_URL="https://<your-service>.onrender.com".
// In local dev and unified preview, VITE_API_URL defaults to "" (same-origin /api/*).
export const API_BASE_URL: string = (
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL
    ? String(import.meta.env.VITE_API_URL).trim().replace(/\/+$/, '')
    : ''
);

export function apiUrl(endpoint: string): string {
  const clean = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${clean}`;
}

// Session token held in memory (per zero-persistence security rules)
let currentAuthToken: string | null = null;
let currentActiveUser: UserAccount = INITIAL_USERS[0];

// Local fallback stores if offline or cold-starting
let fallbackTrains: Train[] = buildInitialTrains();
let fallbackFitness: FitnessCertificate[] = [...INITIAL_FITNESS];
let fallbackJobCards: JobCard[] = [...INITIAL_JOB_CARDS];
let fallbackBranding: BrandingContract[] = [...INITIAL_BRANDING];
let fallbackMileage: MileageRecord[] = [...INITIAL_MILEAGE];
let fallbackStaff: StaffMember[] = [...INITIAL_STAFF];
let fallbackAlerts: AlertItem[] = [...INITIAL_ALERTS];
let fallbackUsers: UserAccount[] = [...INITIAL_USERS];
let fallbackAuditLogs: AuditLogEntry[] = [...INITIAL_AUDIT_LOGS];
let fallbackLastOptimization: OptimizationResult | null = null;

try {
  const optimizer = new GeneticAlgorithmOptimizer(fallbackTrains);
  fallbackLastOptimization = optimizer.optimize();
} catch (e) {
  console.warn('Local fallback optimizer init:', e);
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (currentAuthToken) {
    headers['Authorization'] = `Bearer ${currentAuthToken}`;
  }
  return headers;
}

export const apiClient = {
  getApiBaseUrl(): string {
    return API_BASE_URL;
  },

  getCurrentUser(): UserAccount {
    return currentActiveUser;
  },

  getToken(): string | null {
    return currentAuthToken;
  },

  async checkBackendHealth(): Promise<{ ok: boolean; status?: string; service?: string }> {
    try {
      const res = await fetch(apiUrl('/api/health'), { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const data = await res.json();
        return { ok: true, status: data.status, service: data.service };
      }
    } catch {
      // Backend may be sleeping on Render free tier
    }
    return { ok: false };
  },

  async login(identifier: string, password: string): Promise<{ user: UserAccount; token: string }> {
    const cleanId = identifier.trim().toLowerCase();
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanId, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Authentication failed.');
      }
      currentAuthToken = data.token;
      currentActiveUser = data.user;
      return { user: data.user, token: data.token };
    } catch (err) {
      if (err instanceof Error && err.message && !err.message.includes('Failed to fetch')) {
        throw err;
      }
      // Fallback offline check against SAMPLE_CREDENTIALS
      const matched = SAMPLE_CREDENTIALS.find(
        c =>
          (c.email.toLowerCase() === cleanId || c.username.toLowerCase() === cleanId) &&
          c.password === password
      );
      if (!matched) {
        throw new Error('Invalid login credentials. Check the sample credentials table and try again.');
      }
      const userObj = fallbackUsers.find(u => u.id === matched.id) || INITIAL_USERS[0];
      if (userObj.status !== 'Active') {
        throw new Error('This user account is currently suspended.');
      }
      currentAuthToken = `local-token-${userObj.id}-${Date.now()}`;
      currentActiveUser = userObj;
      return { user: userObj, token: currentAuthToken };
    }
  },

  logout(): void {
    currentAuthToken = null;
  },

  async getUsers(): Promise<UserAccount[]> {
    try {
      const res = await fetch(apiUrl('/api/admin/users'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.users) {
          fallbackUsers = data.users;
          return data.users;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackUsers;
  },

  async createUser(input: {
    name: string;
    username: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
    depotLocation: string;
  }): Promise<UserAccount> {
    const res = await fetch(apiUrl('/api/admin/users'), {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to create user account.');
    }
    fallbackUsers = [...fallbackUsers, data.user];
    return data.user;
  },

  async updateUserStatus(id: string, status: 'Active' | 'Suspended'): Promise<UserAccount> {
    const res = await fetch(apiUrl(`/api/admin/users/${id}/status`), {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update account status.');
    }
    fallbackUsers = fallbackUsers.map(u => (u.id === id ? data.user : u));
    return data.user;
  },

  async getAuditLogs(): Promise<AuditLogEntry[]> {
    try {
      const res = await fetch(apiUrl('/api/admin/audit-logs'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.logs) {
          fallbackAuditLogs = data.logs;
          return data.logs;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackAuditLogs;
  },

  async getTrains(): Promise<Train[]> {
    try {
      const res = await fetch(apiUrl('/api/trains'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.trains) {
          fallbackTrains = data.trains;
          return data.trains;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackTrains;
  },

  async updateTrain(id: string, updates: Partial<Train>): Promise<Train> {
    const res = await fetch(apiUrl(`/api/trains/${id}`), {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update train status.');
    }
    const idx = fallbackTrains.findIndex(t => t.id === id);
    if (idx !== -1) fallbackTrains[idx] = data.train;
    return data.train;
  },

  async getFitnessCertificates(): Promise<FitnessCertificate[]> {
    try {
      const res = await fetch(apiUrl('/api/fitness-certificates'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.certificates) {
          fallbackFitness = data.certificates;
          return data.certificates;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackFitness;
  },

  async updateCertificate(id: string, updates: Partial<FitnessCertificate>): Promise<FitnessCertificate> {
    const res = await fetch(apiUrl(`/api/fitness-certificates/${id}`), {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update fitness certificate.');
    }
    const idx = fallbackFitness.findIndex(c => c.certificateId === id);
    if (idx !== -1) fallbackFitness[idx] = data.certificate;
    return data.certificate;
  },

  async getJobCards(): Promise<JobCard[]> {
    try {
      const res = await fetch(apiUrl('/api/job-cards'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.jobCards) {
          fallbackJobCards = data.jobCards;
          return data.jobCards;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackJobCards;
  },

  async createJobCard(jobCard: Partial<JobCard>): Promise<JobCard> {
    const res = await fetch(apiUrl('/api/job-cards'), {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(jobCard),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to create job card.');
    }
    fallbackJobCards.unshift(data.jobCard);
    return data.jobCard;
  },

  async updateJobCard(id: string, updates: Partial<JobCard>): Promise<JobCard> {
    const res = await fetch(apiUrl(`/api/job-cards/${id}`), {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update job card.');
    }
    const idx = fallbackJobCards.findIndex(j => j.jobCardId === id);
    if (idx !== -1) fallbackJobCards[idx] = data.jobCard;
    return data.jobCard;
  },

  async getBranding(): Promise<BrandingContract[]> {
    try {
      const res = await fetch(apiUrl('/api/branding'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.branding) {
          fallbackBranding = data.branding;
          return data.branding;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackBranding;
  },

  async updateBranding(contractId: string, updates: Partial<BrandingContract>): Promise<BrandingContract> {
    const res = await fetch(apiUrl(`/api/branding/${contractId}`), {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update branding contract.');
    }
    const idx = fallbackBranding.findIndex(b => b.contractId === contractId);
    if (idx !== -1) fallbackBranding[idx] = data.contract;
    return data.contract;
  },

  async getMileage(): Promise<MileageRecord[]> {
    try {
      const res = await fetch(apiUrl('/api/mileage'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.mileage) {
          fallbackMileage = data.mileage;
          return data.mileage;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackMileage;
  },

  async runOptimization(config?: GAConfig): Promise<OptimizationResult> {
    const res = await fetch(apiUrl('/api/schedule/optimize'), {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(config || {}),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to run schedule optimization.');
    }
    fallbackLastOptimization = data.result;
    return data.result;
  },

  async getLatestOptimization(): Promise<OptimizationResult> {
    try {
      const res = await fetch(apiUrl('/api/schedule/latest'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.result) {
          fallbackLastOptimization = data.result;
          return data.result;
        }
      }
    } catch {
      // Fallback
    }
    if (!fallbackLastOptimization) {
      const optimizer = new GeneticAlgorithmOptimizer(fallbackTrains);
      fallbackLastOptimization = optimizer.optimize();
    }
    return fallbackLastOptimization;
  },

  async runSimulation(failures: FailureEvent[], criteria: 'mileage' | 'branding'): Promise<SimulationResult> {
    const res = await fetch(apiUrl('/api/simulate'), {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ failures, criteria }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to run disruption simulation.');
    }
    return data.simulation;
  },

  async getStaff(): Promise<StaffMember[]> {
    try {
      const res = await fetch(apiUrl('/api/staff'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.staff) {
          fallbackStaff = data.staff;
          return data.staff;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackStaff;
  },

  async getAlerts(): Promise<AlertItem[]> {
    try {
      const res = await fetch(apiUrl('/api/alerts'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.alerts) {
          fallbackAlerts = data.alerts;
          return data.alerts;
        }
      }
    } catch {
      // Fallback
    }
    return fallbackAlerts;
  },

  async ackAlert(id: string): Promise<AlertItem[]> {
    const res = await fetch(apiUrl('/api/alerts/ack'), {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to acknowledge alert.');
    }
    fallbackAlerts = data.alerts;
    return data.alerts;
  },

  async getStats(): Promise<KMRLStats> {
    try {
      const res = await fetch(apiUrl('/api/stats'), { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.stats) return data.stats;
      }
    } catch {
      // Fallback
    }
    const totalFleet = fallbackTrains.length;
    const inServiceCount = fallbackTrains.filter(t => t.status === 'SERVICE').length;
    const inStandbyCount = fallbackTrains.filter(t => t.status === 'STANDBY').length;
    const inMaintenanceCount = fallbackTrains.filter(t => t.status === 'MAINTENANCE').length;
    const validFitnessCount = fallbackFitness.filter(c => c.isValid).length;
    const completedJobCardsCount = fallbackJobCards.filter(j => j.status === 'Completed').length;
    const totalDailyRevenue = fallbackBranding.reduce((sum, b) => sum + b.revenuePerDay, 0);
    const avgFleetMileage = Math.round(
      fallbackTrains.reduce((sum, t) => sum + t.totalMileage, 0) / (totalFleet || 1)
    );
    const activeAlertsCount = fallbackAlerts.filter(a => !a.acknowledged).length;

    return {
      totalFleet,
      inServiceCount,
      inStandbyCount,
      inMaintenanceCount,
      fitnessCompliancePercent: Math.round((validFitnessCount / totalFleet) * 100),
      jobCardsCompletedPercent: Math.round((completedJobCardsCount / (fallbackJobCards.length || 1)) * 100),
      totalDailyRevenue: Math.round(totalDailyRevenue),
      avgFleetMileage,
      activeAlertsCount,
    };
  },

  async resetData(): Promise<void> {
    const res = await fetch(apiUrl('/api/reset-data'), {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to reset fleet database.');
    }
    fallbackTrains = buildInitialTrains();
    fallbackFitness = [...INITIAL_FITNESS];
    fallbackJobCards = [...INITIAL_JOB_CARDS];
    fallbackBranding = [...INITIAL_BRANDING];
    fallbackMileage = [...INITIAL_MILEAGE];
    fallbackStaff = [...INITIAL_STAFF];
    fallbackAlerts = [...INITIAL_ALERTS];
    const optimizer = new GeneticAlgorithmOptimizer(fallbackTrains);
    fallbackLastOptimization = optimizer.optimize();
  },
};
