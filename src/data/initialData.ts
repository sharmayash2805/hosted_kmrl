import {
  Train,
  FitnessCertificate,
  JobCard,
  BrandingContract,
  MileageRecord,
  StaffMember,
  AlertItem,
  SampleCredential,
  UserAccount,
  AuditLogEntry,
} from '../types/kmrl';

export const TRAIN_NAMES: string[] = [
  "KRISHNA", "TAPTI", "NILA", "SARAYU", "ARUTH",
  "VAIGAI", "JHANAVI", "DHWANIL", "BHAVANI", "PADMA",
  "MANDAKINI", "YAMUNA", "PERIYAR", "KABANI", "VAAYU",
  "KAVERI", "SHIRIYA", "PAMPA", "NARMADA", "MAHE",
  "MAARUT", "SABARMATHI", "GODHAVARI", "GANGA", "PAVAN"
];

export const SAMPLE_CREDENTIALS: SampleCredential[] = [
  {
    id: "USR-001",
    username: "kmrl_admin",
    email: "admin@kmrl.co.in",
    password: "Admin@KMRL2026!",
    name: "Rajesh Pillai",
    role: "ADMIN",
    roleLabel: "System Administrator",
    department: "Systems & Governance",
    accessSummary: "Full access: Fleet induction, GA optimizer, simulator, engineering, commercial contracts, user RBAC, and database reset."
  },
  {
    id: "USR-002",
    username: "occ_dispatch",
    email: "occ.controller@kmrl.co.in",
    password: "Occ@Dispatch26!",
    name: "Capt. V. Nair",
    role: "OCC_CONTROLLER",
    roleLabel: "Operations Controller",
    department: "Operations Control Center (Muttom)",
    accessSummary: "Authorized to execute Genetic Algorithm schedules, run disruption simulations, change train induction status, and acknowledge alerts."
  },
  {
    id: "USR-003",
    username: "maint_eng",
    email: "engineer.muttom@kmrl.co.in",
    password: "Muttom@Maint26!",
    name: "Arun Kumar",
    role: "MAINTENANCE_ENGINEER",
    roleLabel: "Rolling Stock Engineer",
    department: "Muttom Depot Maintenance",
    accessSummary: "Authorized to create and update maintenance job cards, log spare parts, and manage bogie wear records. Read-only on dispatch."
  },
  {
    id: "USR-004",
    username: "safety_insp",
    email: "inspector.safety@kmrl.co.in",
    password: "Safety@Cert26!",
    name: "Meera Krishnan",
    role: "SAFETY_INSPECTOR",
    roleLabel: "Safety & Signalling Inspector",
    department: "Rail Safety & Signalling Audit",
    accessSummary: "Authorized to issue, renew, or revoke Fitness Certificates (Braking, CBTC Signalling, Structural Integrity)."
  },
  {
    id: "USR-005",
    username: "comm_mgr",
    email: "branding.comm@kmrl.co.in",
    password: "Brand@Revenue26!",
    name: "Sanjay Menon",
    role: "COMMERCIAL_MANAGER",
    roleLabel: "Commercial & SLA Manager",
    department: "Non-Fare Box Revenue & Branding",
    accessSummary: "Authorized to manage advertiser branding contracts, update SLA priority weights, and audit daily commercial exposure."
  }
];

export const INITIAL_USERS: UserAccount[] = SAMPLE_CREDENTIALS.map((cred, idx) => ({
  id: cred.id,
  username: cred.username,
  email: cred.email,
  name: cred.name,
  role: cred.role,
  roleLabel: cred.roleLabel,
  department: cred.department,
  depotLocation: idx === 4 ? "JLN Stadium Commercial Wing" : "Muttom Depot OCC",
  status: "Active",
  lastLogin: "2026-10-18 06:00 IST",
  permissions:
    cred.role === "ADMIN"
      ? ["trains:write", "schedule:write", "simulate:write", "fitness:write", "jobcards:write", "branding:write", "users:admin", "system:reset"]
      : cred.role === "OCC_CONTROLLER"
      ? ["trains:write", "schedule:write", "simulate:write", "alerts:ack"]
      : cred.role === "MAINTENANCE_ENGINEER"
      ? ["jobcards:write", "mileage:read", "trains:read"]
      : cred.role === "SAFETY_INSPECTOR"
      ? ["fitness:write", "alerts:ack", "trains:read"]
      : ["branding:write", "simulate:write", "trains:read"]
}));

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "AUD-1001",
    timestamp: "2026-10-18 05:45:12 IST",
    actorName: "Rajesh Pillai",
    actorRole: "ADMIN",
    actorEmail: "admin@kmrl.co.in",
    action: "SYSTEM_BOOT_AUDIT",
    resource: "/api/schedule/latest",
    outcome: "ALLOWED",
    ipAddress: "10.24.12.10",
    details: "Initial 25-train Alstom Metropolis induction plan verified for Aluva to Thrippunithura corridor."
  },
  {
    id: "AUD-1002",
    timestamp: "2026-10-18 06:02:40 IST",
    actorName: "Meera Krishnan",
    actorRole: "SAFETY_INSPECTOR",
    actorEmail: "inspector.safety@kmrl.co.in",
    action: "FITNESS_REVOKE_HOLD",
    resource: "/api/fitness-certificates/CERT-004",
    outcome: "ALLOWED",
    ipAddress: "10.24.12.44",
    details: "Flagged Train-4 (SARAYU) signalling check failure; blocked from revenue service."
  },
  {
    id: "AUD-1003",
    timestamp: "2026-10-18 06:15:09 IST",
    actorName: "Arun Kumar",
    actorRole: "MAINTENANCE_ENGINEER",
    actorEmail: "engineer.muttom@kmrl.co.in",
    action: "JOBCARD_UPDATE",
    resource: "/api/job-cards/JC-008",
    outcome: "ALLOWED",
    ipAddress: "10.24.14.19",
    details: "Assigned traction control calibration on Train-8 (DHWANIL) to Muttom Inspection Bay A2."
  },
  {
    id: "AUD-1004",
    timestamp: "2026-10-18 06:22:51 IST",
    actorName: "Sanjay Menon",
    actorRole: "COMMERCIAL_MANAGER",
    actorEmail: "branding.comm@kmrl.co.in",
    action: "UNAUTHORIZED_FITNESS_EDIT",
    resource: "/api/fitness-certificates/CERT-005",
    outcome: "DENIED",
    ipAddress: "10.24.18.05",
    details: "Blocked by RBAC policy: Role COMMERCIAL_MANAGER lacks permission fitness:write."
  }
];

// Initial Branding Data from new_branding_priorities.csv (updated to active 2026-2028 contract windows)
export const INITIAL_BRANDING: BrandingContract[] = [
  { trainId: "Train-1", trainName: "KRISHNA", contractId: "f6a4b8e0-2c9d", advertiser: "Metro Foods Pvt Ltd", startDate: "2025-03-15", endDate: "2027-03-14", revenuePerDay: 12450.75, impressionsPerRun: 56780, priority: 2 },
  { trainId: "Train-2", trainName: "TAPTI", contractId: "5a6b7c8d-9e0f", advertiser: "Orbit Mobile", startDate: "2025-01-15", endDate: "2027-12-31", revenuePerDay: 15240.25, impressionsPerRun: 61220, priority: 3 },
  { trainId: "Train-3", trainName: "NILA", contractId: "ece1f3a2-5d4b", advertiser: "GreenLine Foods", startDate: "2025-03-15", endDate: "2027-03-14", revenuePerDay: 12500.75, impressionsPerRun: 45000, priority: 3 },
  { trainId: "Train-4", trainName: "SARAYU", contractId: "7b2a6a9d-4f3f", advertiser: "AquaPure Bottling", startDate: "2025-07-01", endDate: "2027-06-30", revenuePerDay: 9800.5, impressionsPerRun: 32000, priority: 3 },
  { trainId: "Train-5", trainName: "ARUTH", contractId: "a9f5d1c4-8b2a", advertiser: "UrbanWear Metro", startDate: "2025-01-20", endDate: "2027-01-19", revenuePerDay: 15675.25, impressionsPerRun: 52000, priority: 1 },
  { trainId: "Train-6", trainName: "VAIGAI", contractId: "2d7e9b4a-6f3c", advertiser: "Pulse Coffee", startDate: "2025-11-03", endDate: "2027-11-02", revenuePerDay: 7400.4, impressionsPerRun: 21000, priority: 3 },
  { trainId: "Train-7", trainName: "JHANAVI", contractId: "f6e2a1b9-3d4f", advertiser: "Sunrise Properties", startDate: "2025-02-10", endDate: "2028-02-09", revenuePerDay: 10250.95, impressionsPerRun: 38000, priority: 0 },
  { trainId: "Train-8", trainName: "DHWANIL", contractId: "d4f7a6c2-2a3e", advertiser: "Nimbus Banks", startDate: "2025-05-22", endDate: "2027-05-21", revenuePerDay: 13240.0, impressionsPerRun: 41000, priority: 3 },
  { trainId: "Train-9", trainName: "BHAVANI", contractId: "e4a9b7d6-8f2c", advertiser: "MetroBike Rentals", startDate: "2025-09-18", endDate: "2027-09-17", revenuePerDay: 8900.3, impressionsPerRun: 27000, priority: 3 },
  { trainId: "Train-10", trainName: "PADMA", contractId: "c1d2e3f4-5a6b", advertiser: "EcoHome Furnishings", startDate: "2025-04-05", endDate: "2027-04-04", revenuePerDay: 15250.6, impressionsPerRun: 52000, priority: 0 },
  { trainId: "Train-11", trainName: "MANDAKINI", contractId: "b3a7c1d2-4e5f", advertiser: "HealthyMe Clinics", startDate: "2025-12-12", endDate: "2027-12-11", revenuePerDay: 6800.25, impressionsPerRun: 18000, priority: 3 },
  { trainId: "Train-12", trainName: "YAMUNA", contractId: "a0b1c2d3-4e5f", advertiser: "CityCraft Furniture", startDate: "2025-02-28", endDate: "2027-02-27", revenuePerDay: 7300.45, impressionsPerRun: 24000, priority: 0 },
  { trainId: "Train-13", trainName: "PERIYAR", contractId: "f1e2d3c4-5b6a", advertiser: "AeroTech Labs", startDate: "2025-07-14", endDate: "2027-07-13", revenuePerDay: 16420.9, impressionsPerRun: 56000, priority: 1 },
  { trainId: "Train-14", trainName: "KABANI", contractId: "d1e2f3a4-5b6c", advertiser: "PetroVault", startDate: "2025-08-01", endDate: "2027-07-31", revenuePerDay: 9100.75, impressionsPerRun: 30000, priority: 2 },
  { trainId: "Train-15", trainName: "VAAYU", contractId: "a7b8c9d0-1e2f", advertiser: "SilkRoad Textiles", startDate: "2025-03-09", endDate: "2027-03-08", revenuePerDay: 12550.2, impressionsPerRun: 43000, priority: 1 },
  { trainId: "Train-16", trainName: "KAVERI", contractId: "e2f3a4b5-6c7d", advertiser: "BlueSky Airlines", startDate: "2025-06-25", endDate: "2027-06-24", revenuePerDay: 19875.4, impressionsPerRun: 65000, priority: 1 },
  { trainId: "Train-17", trainName: "SHIRIYA", contractId: "c4d5e6f7-8a9b", advertiser: "Garden Grove", startDate: "2025-04-14", endDate: "2027-04-13", revenuePerDay: 7100.0, impressionsPerRun: 19000, priority: 0 },
  { trainId: "Train-18", trainName: "PAMPA", contractId: "b9a8c7d6-5e4f", advertiser: "Nova Pharm", startDate: "2025-01-02", endDate: "2028-01-01", revenuePerDay: 12275.55, impressionsPerRun: 47000, priority: 1 },
  { trainId: "Train-19", trainName: "NARMADA", contractId: "a1b2c3d4-5e6f", advertiser: "Harbor Foods", startDate: "2025-10-11", endDate: "2027-10-10", revenuePerDay: 9700.8, impressionsPerRun: 32000, priority: 0 },
  { trainId: "Train-20", trainName: "MAHE", contractId: "d9e8f7a6-5b4c", advertiser: "NextGen Robotics", startDate: "2025-09-09", endDate: "2027-09-08", revenuePerDay: 14400.1, impressionsPerRun: 48000, priority: 3 },
  { trainId: "Train-21", trainName: "MAARUT", contractId: "e5f6a7b8-9c0d", advertiser: "Peak Energy", startDate: "2025-01-15", endDate: "2027-01-14", revenuePerDay: 11950.45, impressionsPerRun: 41000, priority: 2 },
  { trainId: "Train-22", trainName: "SABARMATHI", contractId: "f2a3b4c5-6d7e", advertiser: "Lumen Hotels", startDate: "2025-05-05", endDate: "2027-05-04", revenuePerDay: 10320.7, impressionsPerRun: 35000, priority: 0 },
  { trainId: "Train-23", trainName: "GODHAVARI", contractId: "8a1f9e4b-2a3b", advertiser: "Apex Mobility", startDate: "2025-03-15", endDate: "2027-12-31", revenuePerDay: 15230.45, impressionsPerRun: 84210, priority: 2 },
  { trainId: "Train-24", trainName: "GANGA", contractId: "3f4e5d6c-7b8a", advertiser: "Crest Bank", startDate: "2025-03-21", endDate: "2028-03-31", revenuePerDay: 19875.4, impressionsPerRun: 98000, priority: 1 },
  { trainId: "Train-25", trainName: "PAVAN", contractId: "c4f8a2d9-3b1e", advertiser: "Aurora Electronics", startDate: "2025-03-15", endDate: "2027-12-31", revenuePerDay: 24500.5, impressionsPerRun: 78000, priority: 1 }
];

// Initial Fitness Certificates from new_fitness_certificates.csv
export const INITIAL_FITNESS: FitnessCertificate[] = [
  { certificateId: "CERT-001", trainId: "Train-1", trainName: "KRISHNA", issueDate: "2025-03-15", expiryDate: "2027-03-14", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: true },
  { certificateId: "CERT-002", trainId: "Train-2", trainName: "TAPTI", issueDate: "2025-07-22", expiryDate: "2027-07-21", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: true },
  { certificateId: "CERT-003", trainId: "Train-3", trainName: "NILA", issueDate: "2025-01-10", expiryDate: "2027-01-09", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "ORR", isValid: true },
  { certificateId: "CERT-004", trainId: "Train-4", trainName: "SARAYU", issueDate: "2024-05-30", expiryDate: "2026-05-29", braking: "Pass", signaling: "Fail", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: false },
  { certificateId: "CERT-005", trainId: "Train-5", trainName: "ARUTH", issueDate: "2024-02-18", expiryDate: "2026-02-17", braking: "Fail", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: false },
  { certificateId: "CERT-006", trainId: "Train-6", trainName: "VAIGAI", issueDate: "2025-11-04", expiryDate: "2027-11-03", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "ORR", isValid: true },
  { certificateId: "CERT-007", trainId: "Train-7", trainName: "JHANAVI", issueDate: "2025-04-12", expiryDate: "2027-04-11", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: true },
  { certificateId: "CERT-008", trainId: "Train-8", trainName: "DHWANIL", issueDate: "2024-09-26", expiryDate: "2026-09-25", braking: "Pass", signaling: "Fail", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: false },
  { certificateId: "CERT-009", trainId: "Train-9", trainName: "BHAVANI", issueDate: "2025-12-01", expiryDate: "2027-11-30", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "ORR", isValid: true },
  { certificateId: "CERT-010", trainId: "Train-10", trainName: "PADMA", issueDate: "2024-06-17", expiryDate: "2026-06-16", braking: "Fail", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: false },
  { certificateId: "CERT-011", trainId: "Train-11", trainName: "MANDAKINI", issueDate: "2025-01-28", expiryDate: "2027-01-27", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: true },
  { certificateId: "CERT-012", trainId: "Train-12", trainName: "YAMUNA", issueDate: "2024-08-09", expiryDate: "2026-08-08", braking: "Pass", signaling: "Fail", structuralIntegrity: "Pass", certifyingAuthority: "ORR", isValid: false },
  { certificateId: "CERT-013", trainId: "Train-13", trainName: "PERIYAR", issueDate: "2024-03-14", expiryDate: "2026-03-13", braking: "Pass", signaling: "Pass", structuralIntegrity: "Fail", certifyingAuthority: "Rail Safety Board", isValid: false },
  { certificateId: "CERT-014", trainId: "Train-14", trainName: "KABANI", issueDate: "2025-12-20", expiryDate: "2027-12-19", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: true },
  { certificateId: "CERT-015", trainId: "Train-15", trainName: "VAAYU", issueDate: "2025-01-05", expiryDate: "2027-01-04", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "ORR", isValid: true },
  { certificateId: "CERT-016", trainId: "Train-16", trainName: "KAVERI", issueDate: "2024-04-14", expiryDate: "2026-04-13", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: false },
  { certificateId: "CERT-017", trainId: "Train-17", trainName: "SHIRIYA", issueDate: "2024-09-25", expiryDate: "2026-09-24", braking: "Fail", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: false },
  { certificateId: "CERT-018", trainId: "Train-18", trainName: "PAMPA", issueDate: "2025-07-08", expiryDate: "2027-07-07", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "ORR", isValid: true },
  { certificateId: "CERT-019", trainId: "Train-19", trainName: "NARMADA", issueDate: "2024-02-11", expiryDate: "2026-02-10", braking: "Pass", signaling: "Fail", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: false },
  { certificateId: "CERT-020", trainId: "Train-20", trainName: "MAHE", issueDate: "2025-08-03", expiryDate: "2027-08-02", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "ORR", isValid: true },
  { certificateId: "CERT-KM-001", trainId: "Train-21", trainName: "MAARUT", issueDate: "2025-03-15", expiryDate: "2027-03-15", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: true },
  { certificateId: "CERT-KM-008", trainId: "Train-22", trainName: "SABARMATHI", issueDate: "2024-03-05", expiryDate: "2026-03-05", braking: "Fail", signaling: "Fail", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: false },
  { certificateId: "CERT-023", trainId: "Train-23", trainName: "GODHAVARI", issueDate: "2024-05-25", expiryDate: "2026-05-24", braking: "Fail", signaling: "Fail", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: false },
  { certificateId: "CERT-024", trainId: "Train-24", trainName: "GANGA", issueDate: "2025-01-07", expiryDate: "2027-01-15", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Rail Safety Board", isValid: true },
  { certificateId: "CERT-025", trainId: "Train-25", trainName: "PAVAN", issueDate: "2025-12-15", expiryDate: "2027-12-20", braking: "Pass", signaling: "Pass", structuralIntegrity: "Pass", certifyingAuthority: "Technical Review Panel", isValid: true }
];

// Initial Job Cards from new_job_card_status.csv
export const INITIAL_JOB_CARDS: JobCard[] = [
  { jobCardId: "JC-001", trainId: "Train-1", trainName: "KRISHNA", taskDescription: "Check air filter and coolant levels", dateCreated: "2026-10-15", status: "Pending", technicianAssigned: "Rajeev Menon (Team A)", partsUsed: "AIR-FLTR-02, COLD-01", timeToCompleteHours: 2, maintenanceType: "Minor", estimatedCompletion: "2 hrs" },
  { jobCardId: "JC-002", trainId: "Train-2", trainName: "TAPTI", taskDescription: "Inspect brake system and test alarms", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Arun Kumar (Team B)", partsUsed: "BRK001, SENSOR12", timeToCompleteHours: 3, maintenanceType: "Major", estimatedCompletion: "Completed" },
  { jobCardId: "JC-003", trainId: "Train-3", trainName: "NILA", taskDescription: "Calibrate door sensors and lubrication", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Meera Nair (Team A)", partsUsed: "DOORSENS-12", timeToCompleteHours: 1.5, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-004", trainId: "Train-4", trainName: "SARAYU", taskDescription: "Replace cabin air filter and seals", dateCreated: "2026-10-16", status: "Pending", technicianAssigned: "Anita Pillai (Team C)", partsUsed: "FILT-01, SEAL-09", timeToCompleteHours: 2.5, maintenanceType: "Cleaning", estimatedCompletion: "2.5 hrs" },
  { jobCardId: "JC-005", trainId: "Train-5", trainName: "ARUTH", taskDescription: "Inspect braking system and replace worn pads", dateCreated: "2026-10-12", status: "Completed", technicianAssigned: "Arjun Menon (Team B)", partsUsed: "BRK-01, PAD-22", timeToCompleteHours: 4, maintenanceType: "Major", estimatedCompletion: "Completed" },
  { jobCardId: "JC-006", trainId: "Train-6", trainName: "VAIGAI", taskDescription: "Realign track sensors and calibrate beacon", dateCreated: "2026-10-11", status: "Completed", technicianAssigned: "Anita Varma (Team A)", partsUsed: "SENS-21, BEAC-08", timeToCompleteHours: 3, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-007", trainId: "Train-7", trainName: "JHANAVI", taskDescription: "Inspect brake system and report anomalies", dateCreated: "2026-10-13", status: "Completed", technicianAssigned: "Arun Kumar (Team B)", partsUsed: "BRK-XL1, PAD-YG3", timeToCompleteHours: 2, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-008", trainId: "Train-8", trainName: "DHWANIL", taskDescription: "Calibrate traction control thresholds", dateCreated: "2026-10-17", status: "In Progress", technicianAssigned: "Sunita Pillai (Team A)", partsUsed: "CTRL-TR4", timeToCompleteHours: 4, maintenanceType: "Major", estimatedCompletion: "4 hrs" },
  { jobCardId: "JC-009", trainId: "Train-9", trainName: "BHAVANI", taskDescription: "Check brake alignment and torque bolts", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Ravi Kumar (Team C)", partsUsed: "BRK-01, TSK-02", timeToCompleteHours: 2, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-010", trainId: "Train-10", trainName: "PADMA", taskDescription: "Check emergency brakes and valve operation", dateCreated: "2026-10-15", status: "Completed", technicianAssigned: "Anu Thomas (Team B)", partsUsed: "BRK-03, VAL-02", timeToCompleteHours: 3.5, maintenanceType: "Major", estimatedCompletion: "Completed" },
  { jobCardId: "JC-011", trainId: "Train-11", trainName: "MANDAKINI", taskDescription: "Inspect brakes and replace worn pads", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Vivek Nambiar (Team A)", partsUsed: "BRKPAD-12, DISC-45", timeToCompleteHours: 2, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-012", trainId: "Train-12", trainName: "YAMUNA", taskDescription: "Inspect track alignment and brake system", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Rahul Menon (Team C)", partsUsed: "BRA-01, DISC-22", timeToCompleteHours: 3, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-013", trainId: "Train-13", trainName: "PERIYAR", taskDescription: "Replace faulty traction motor sensor", dateCreated: "2026-10-11", status: "Completed", technicianAssigned: "Kiran Pillai (Team B)", partsUsed: "SNR-TM5, IDX-SR1", timeToCompleteHours: 4.5, maintenanceType: "Major", estimatedCompletion: "Completed" },
  { jobCardId: "JC-014", trainId: "Train-14", trainName: "KABANI", taskDescription: "Calibrate wheel flange alignment system", dateCreated: "2026-10-17", status: "In Progress", technicianAssigned: "Suresh Nair (Team A)", partsUsed: "WHEEL-ALN-04, FLNG-SET-01", timeToCompleteHours: 5, maintenanceType: "Major", estimatedCompletion: "5 hrs" },
  { jobCardId: "JC-015", trainId: "Train-15", trainName: "VAAYU", taskDescription: "Inspect brake system for wear and calibration", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Arun Kumar (Team B)", partsUsed: "BRK-203, RES-101", timeToCompleteHours: 3, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-016", trainId: "Train-16", trainName: "KAVERI", taskDescription: "Inspect HVAC system for refrigerant leakage", dateCreated: "2026-10-17", status: "In Progress", technicianAssigned: "Sunita Varma (Team C)", partsUsed: "HVAC-LEK-SET", timeToCompleteHours: 4, maintenanceType: "Cleaning", estimatedCompletion: "4 hrs" },
  { jobCardId: "JC-017", trainId: "Train-17", trainName: "SHIRIYA", taskDescription: "Inspect brake system and replace worn pads", dateCreated: "2026-10-15", status: "Completed", technicianAssigned: "Aarav Menon (Team A)", partsUsed: "BRKPAD1, MINCLP", timeToCompleteHours: 3.5, maintenanceType: "Major", estimatedCompletion: "Completed" },
  { jobCardId: "JC-018", trainId: "Train-18", trainName: "PAMPA", taskDescription: "Verify signaling panel firmware version", dateCreated: "2026-10-18", status: "Pending", technicianAssigned: "Kiran Varma (Team B)", partsUsed: "FWUPD1", timeToCompleteHours: 1, maintenanceType: "Minor", estimatedCompletion: "1 hr" },
  { jobCardId: "JC-019", trainId: "Train-19", trainName: "NARMADA", taskDescription: "Inspect and tighten pantograph mounting", dateCreated: "2026-10-17", status: "In Progress", technicianAssigned: "Deepa Kurian (Team C)", partsUsed: "PANT-MNT, SCREW-04", timeToCompleteHours: 3, maintenanceType: "Major", estimatedCompletion: "3 hrs" },
  { jobCardId: "JC-020", trainId: "Train-20", trainName: "MAHE", taskDescription: "Inspect brake system and report issues", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Arun Kumar (Team A)", partsUsed: "BRK-01, DISC-09", timeToCompleteHours: 2, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-021", trainId: "Train-21", trainName: "MAARUT", taskDescription: "Inspect traction inverter cooling fans", dateCreated: "2026-10-17", status: "In Progress", technicianAssigned: "S. Varghese (Team B)", partsUsed: "FAN889", timeToCompleteHours: 3.5, maintenanceType: "Minor", estimatedCompletion: "3.5 hrs" },
  { jobCardId: "JC-022", trainId: "Train-22", trainName: "SABARMATHI", taskDescription: "Inspect brake system and adjust wear", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Arun Kumar (Team B)", partsUsed: "BRK-01, PAD-47", timeToCompleteHours: 2.5, maintenanceType: "Branding", estimatedCompletion: "Completed" },
  { jobCardId: "JC-023", trainId: "Train-23", trainName: "GODHAVARI", taskDescription: "Overhaul traction motor and inspect windings", dateCreated: "2026-10-18", status: "Pending", technicianAssigned: "Dhanya Raj (Team C)", partsUsed: "TRC-12, WIND-03", timeToCompleteHours: 6, maintenanceType: "Major", estimatedCompletion: "6 hrs" },
  { jobCardId: "JC-024", trainId: "Train-24", trainName: "GANGA", taskDescription: "Inspect brake system and replace worn pads", dateCreated: "2026-10-14", status: "Completed", technicianAssigned: "Ravi Kumar (Team A)", partsUsed: "BRK-AXL, PAD-ROD", timeToCompleteHours: 2, maintenanceType: "Minor", estimatedCompletion: "Completed" },
  { jobCardId: "JC-025", trainId: "Train-25", trainName: "PAVAN", taskDescription: "Replace worn brake pad assemblies", dateCreated: "2026-10-15", status: "Completed", technicianAssigned: "Lekhya Menon (Team C)", partsUsed: "BRK02, PAD05", timeToCompleteHours: 2.5, maintenanceType: "Branding", estimatedCompletion: "Completed" }
];

// Initial Mileage from new_mileage_balancing.csv
export const INITIAL_MILEAGE: MileageRecord[] = [
  { trainId: "Train-1", trainName: "KRISHNA", totalKilometers: 120450, kilometersSinceLastMaintenance: 980, averageDailyKilometers: 62.34, targetMileage: 55000 },
  { trainId: "Train-2", trainName: "TAPTI", totalKilometers: 264390, kilometersSinceLastMaintenance: 1680, averageDailyKilometers: 71.45, targetMileage: 64000 },
  { trainId: "Train-3", trainName: "NILA", totalKilometers: 128450, kilometersSinceLastMaintenance: 2370, averageDailyKilometers: 173.25, targetMileage: 52000 },
  { trainId: "Train-4", trainName: "SARAYU", totalKilometers: 254100, kilometersSinceLastMaintenance: 1025, averageDailyKilometers: 221.59, targetMileage: 76000 },
  { trainId: "Train-5", trainName: "ARUTH", totalKilometers: 312000, kilometersSinceLastMaintenance: 3890, averageDailyKilometers: 199.75, targetMileage: 84000 },
  { trainId: "Train-6", trainName: "VAIGAI", totalKilometers: 105600, kilometersSinceLastMaintenance: 640, averageDailyKilometers: 145.32, targetMileage: 41000 },
  { trainId: "Train-7", trainName: "JHANAVI", totalKilometers: 198320, kilometersSinceLastMaintenance: 1290, averageDailyKilometers: 188.1, targetMileage: 65000 },
  { trainId: "Train-8", trainName: "DHWANIL", totalKilometers: 420500, kilometersSinceLastMaintenance: 3120, averageDailyKilometers: 265.48, targetMileage: 98000 },
  { trainId: "Train-9", trainName: "BHAVANI", totalKilometers: 156800, kilometersSinceLastMaintenance: 980, averageDailyKilometers: 142.77, targetMileage: 48000 },
  { trainId: "Train-10", trainName: "PADMA", totalKilometers: 289750, kilometersSinceLastMaintenance: 2140, averageDailyKilometers: 210.63, targetMileage: 72000 },
  { trainId: "Train-11", trainName: "MANDAKINI", totalKilometers: 132400, kilometersSinceLastMaintenance: 510, averageDailyKilometers: 128.92, targetMileage: 36000 },
  { trainId: "Train-12", trainName: "YAMUNA", totalKilometers: 372100, kilometersSinceLastMaintenance: 3280, averageDailyKilometers: 230.15, targetMileage: 90000 },
  { trainId: "Train-13", trainName: "PERIYAR", totalKilometers: 210600, kilometersSinceLastMaintenance: 1450, averageDailyKilometers: 182.4, targetMileage: 59000 },
  { trainId: "Train-14", trainName: "KABANI", totalKilometers: 118900, kilometersSinceLastMaintenance: 720, averageDailyKilometers: 130.77, targetMileage: 42000 },
  { trainId: "Train-15", trainName: "VAAYU", totalKilometers: 299400, kilometersSinceLastMaintenance: 2600, averageDailyKilometers: 199.1, targetMileage: 78000 },
  { trainId: "Train-16", trainName: "KAVERI", totalKilometers: 241500, kilometersSinceLastMaintenance: 1980, averageDailyKilometers: 176.83, targetMileage: 61000 },
  { trainId: "Train-17", trainName: "SHIRIYA", totalKilometers: 364800, kilometersSinceLastMaintenance: 3120, averageDailyKilometers: 212.31, targetMileage: 86000 },
  { trainId: "Train-18", trainName: "PAMPA", totalKilometers: 98000, kilometersSinceLastMaintenance: 540, averageDailyKilometers: 110.65, targetMileage: 32000 },
  { trainId: "Train-19", trainName: "NARMADA", totalKilometers: 430700, kilometersSinceLastMaintenance: 2900, averageDailyKilometers: 238.12, targetMileage: 94000 },
  { trainId: "Train-20", trainName: "MAHE", totalKilometers: 149200, kilometersSinceLastMaintenance: 860, averageDailyKilometers: 151.48, targetMileage: 42000 },
  { trainId: "Train-21", trainName: "MAARUT", totalKilometers: 276500, kilometersSinceLastMaintenance: 2100, averageDailyKilometers: 199.66, targetMileage: 70000 },
  { trainId: "Train-22", trainName: "SABARMATHI", totalKilometers: 343900, kilometersSinceLastMaintenance: 2560, averageDailyKilometers: 223.44, targetMileage: 86000 },
  { trainId: "Train-23", trainName: "GODHAVARI", totalKilometers: 125430, kilometersSinceLastMaintenance: 3200, averageDailyKilometers: 123.45, targetMileage: 52000 },
  { trainId: "Train-24", trainName: "GANGA", totalKilometers: 214780, kilometersSinceLastMaintenance: 1450, averageDailyKilometers: 89.12, targetMileage: 41000 },
  { trainId: "Train-25", trainName: "PAVAN", totalKilometers: 389210, kilometersSinceLastMaintenance: 4100, averageDailyKilometers: 144.28, targetMileage: 76000 }
];

// Helper to construct complete Train objects
export function buildInitialTrains(): Train[] {
  const bays = ['Bay A1', 'Bay A2', 'Bay B1', 'Bay B2'];
  return TRAIN_NAMES.map((name, index) => {
    const id = `Train-${index + 1}`;
    const branding = INITIAL_BRANDING[index];
    const fitness = INITIAL_FITNESS[index];
    const jobCard = INITIAL_JOB_CARDS[index];
    const mileage = INITIAL_MILEAGE[index];

    let defaultStatus: 'SERVICE' | 'STANDBY' | 'MAINTENANCE' = 'SERVICE';
    if (!fitness?.isValid || jobCard?.status === 'In Progress' || (mileage?.kilometersSinceLastMaintenance ?? 0) > 3500) {
      defaultStatus = 'MAINTENANCE';
    } else if (index >= 16) {
      defaultStatus = 'STANDBY';
    }

    const bayLocation = bays[index % bays.length];
    const healthScore = fitness?.isValid
      ? Math.max(72, 98 - Math.round((mileage?.kilometersSinceLastMaintenance ?? 1000) / 150))
      : Math.max(25, 62 - Math.round((mileage?.kilometersSinceLastMaintenance ?? 2000) / 120));

    return {
      id,
      name,
      index,
      status: defaultStatus,
      fitnessValid: fitness?.isValid ?? false,
      jobCardStatus: (jobCard?.status === 'Completed' ? 'COMPLETED' : jobCard?.status === 'In Progress' ? 'INPROGRESS' : 'PENDING') as 'COMPLETED' | 'INPROGRESS' | 'PENDING',
      brandingPriority: branding?.priority ?? 0,
      currentMileage: mileage?.totalKilometers ?? 20000,
      totalMileage: mileage?.totalKilometers ?? 20000,
      kmSinceLastMaintenance: mileage?.kilometersSinceLastMaintenance ?? 1000,
      dailyAvgKm: mileage?.averageDailyKilometers ?? 150,
      targetMileage: mileage?.targetMileage ?? 60000,
      brandingAdvertiser: branding?.advertiser ?? 'KMRL Heritage',
      brandingRevenuePerDay: branding?.revenuePerDay ?? 5000,
      bayLocation,
      cleaningStatus: index % 4 === 3 ? 'Pending' : 'Completed',
      healthScore,
      lastServiceDate: jobCard?.dateCreated ?? '2026-10-14',
      energyConsumption: Number((3.1 + (index % 5) * 0.15).toFixed(1)),
      notes: 'Alstom Metropolis 3-car EMU configuration for Kochi Line 1.'
    };
  });
}

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: "ST-1042",
    name: "Rajeev Menon",
    role: "Senior Traction Engineer",
    department: "Maintenance",
    assignedTrain: "Train-1 (KRISHNA)",
    shift: "Night",
    contact: "+91 94470 12001",
    status: "Available",
    skills: ["Brake Systems", "HVAC", "Traction Inverters"],
    tasksCompleted: 14,
    pendingJobs: 1,
    utilization: 84
  },
  {
    id: "ST-2087",
    name: "Anita Pillai",
    role: "Depot Sanitization Lead",
    department: "Cleaning",
    assignedTrain: "Muttom Cleaning Bay",
    shift: "Day",
    contact: "+91 94470 12002",
    status: "Available",
    skills: ["Sanitization", "Bay Scheduling", "ISO Quality Audit"],
    tasksCompleted: 11,
    pendingJobs: 1,
    utilization: 76
  },
  {
    id: "ST-3056",
    name: "Suresh Nair",
    role: "CBTC Signalling Specialist",
    department: "Rolling Stock",
    assignedTrain: "Train-8 (DHWANIL)",
    shift: "Night",
    contact: "+91 94470 12003",
    status: "Busy",
    skills: ["CBTC Signalling", "Door Interlocks", "Telemetry"],
    tasksCompleted: 15,
    pendingJobs: 2,
    utilization: 91
  },
  {
    id: "ST-4091",
    name: "Lekhya Menon",
    role: "Commercial Livery Lead",
    department: "Branding",
    assignedTrain: "Train-25 (PAVAN)",
    shift: "Day",
    contact: "+91 94470 12004",
    status: "Available",
    skills: ["Vinyl Wrap QA", "Advertiser SLA", "Exterior Inspection"],
    tasksCompleted: 9,
    pendingJobs: 0,
    utilization: 68
  },
  {
    id: "ST-5012",
    name: "Arun Kumar",
    role: "Lead Bogie Technician",
    department: "Maintenance",
    assignedTrain: "Train-4 (SARAYU)",
    shift: "Night",
    contact: "+91 94470 12005",
    status: "Available",
    skills: ["Pneumatic Brakes", "Wheel Flange Alignment", "Bogie Overhaul"],
    tasksCompleted: 18,
    pendingJobs: 1,
    utilization: 88
  },
  {
    id: "ST-6034",
    name: "Sunita Varma",
    role: "Depot Inspection Supervisor",
    department: "Rolling Stock",
    assignedTrain: "Muttom Control Bay",
    shift: "Day",
    contact: "+91 94470 12006",
    status: "Available",
    skills: ["Safety Certification", "Pantograph Inspection", "Fleet Induction"],
    tasksCompleted: 19,
    pendingJobs: 1,
    utilization: 89
  }
];

export const INITIAL_ALERTS: AlertItem[] = [
  {
    id: "ALT-01",
    level: "critical",
    trainId: "Train-4",
    trainName: "SARAYU",
    message: "Fitness certificate expired and CBTC signalling check failed. Train blocked from revenue induction.",
    suggestedAction: "Schedule immediate signalling bench verification and certificate renewal.",
    category: "Safety",
    timestamp: "2026-10-18 06:15 IST",
    acknowledged: false
  },
  {
    id: "ALT-02",
    level: "critical",
    trainId: "Train-5",
    trainName: "ARUTH",
    message: "Pneumatic braking certification failed inspection by Technical Review Panel.",
    suggestedAction: "Replace worn brake pad assemblies in Bay B1 and request recertification.",
    category: "Safety",
    timestamp: "2026-10-18 06:30 IST",
    acknowledged: false
  },
  {
    id: "ALT-03",
    level: "warning",
    trainId: "Train-8",
    trainName: "DHWANIL",
    message: "Job card JC-008 (Calibrate traction control thresholds) remains In Progress past 06:00 dispatch window.",
    suggestedAction: "Hold Train-8 in Muttom Depot and induct standby unit Train-18 (PAMPA).",
    category: "Maintenance",
    timestamp: "2026-10-18 07:00 IST",
    acknowledged: false
  },
  {
    id: "ALT-04",
    level: "warning",
    trainId: "Train-25",
    trainName: "PAVAN",
    message: "Tier-1 Aurora Electronics branding contract (INR 24,500/day) requires minimum 14 daily service hours.",
    suggestedAction: "Prioritize Train-25 in Genetic Algorithm objective weights.",
    category: "Branding",
    timestamp: "2026-10-18 05:45 IST",
    acknowledged: false
  },
  {
    id: "ALT-05",
    level: "info",
    trainId: "Train-19",
    trainName: "NARMADA",
    message: "Cumulative mileage (430,700 km) exceeds class mean by 78%. Bogie overhaul threshold approaching.",
    suggestedAction: "Rotate peak-hour turns with low-mileage unit Train-6 (VAIGAI, 105,600 km).",
    category: "Mileage",
    timestamp: "2026-10-17 21:30 IST",
    acknowledged: false
  },
  {
    id: "ALT-06",
    level: "warning",
    trainId: "Train-22",
    trainName: "SABARMATHI",
    message: "Post-service interior sanitization pending in Muttom Cleaning Bay 3.",
    suggestedAction: "Complete cleaning sign-off prior to evening peak induction.",
    category: "Cleaning",
    timestamp: "2026-10-18 08:00 IST",
    acknowledged: false
  }
];
