export type TrainAction = 'SERVICE' | 'STANDBY' | 'MAINTENANCE';

export type UserRole =
  | 'ADMIN'
  | 'OCC_CONTROLLER'
  | 'MAINTENANCE_ENGINEER'
  | 'SAFETY_INSPECTOR'
  | 'COMMERCIAL_MANAGER';

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  department: string;
  depotLocation: string;
  status: 'Active' | 'Suspended';
  lastLogin: string;
  permissions: string[];
}

export interface SampleCredential {
  id: string;
  username: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  department: string;
  accessSummary: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole | 'ANONYMOUS';
  actorEmail: string;
  action: string;
  resource: string;
  outcome: 'ALLOWED' | 'DENIED' | 'FAILED_AUTH';
  ipAddress: string;
  details: string;
}

export interface Train {
  id: string; // e.g., "Train-1"
  name: string; // e.g., "KRISHNA"
  index: number; // 0 to 24
  status: TrainAction;
  fitnessValid: boolean;
  jobCardStatus: 'COMPLETED' | 'INPROGRESS' | 'PENDING';
  brandingPriority: number; // 0 to 3
  currentMileage: number; // km
  totalMileage: number; // km
  kmSinceLastMaintenance: number; // km
  dailyAvgKm: number; // km
  targetMileage: number; // km
  brandingAdvertiser: string;
  brandingRevenuePerDay: number;
  bayLocation: string;
  cleaningStatus: 'Completed' | 'In-Progress' | 'Pending';
  healthScore: number; // 0 to 100
  lastServiceDate: string;
  energyConsumption: number; // kWh/km
  notes: string;
}

export interface FitnessCertificate {
  certificateId: string;
  trainId: string;
  trainName: string;
  issueDate: string;
  expiryDate: string;
  braking: 'Pass' | 'Fail';
  signaling: 'Pass' | 'Fail';
  structuralIntegrity: 'Pass' | 'Fail';
  certifyingAuthority: 'Rail Safety Board' | 'Technical Review Panel' | 'ORR';
  isValid: boolean;
}

export interface JobCard {
  jobCardId: string;
  trainId: string;
  trainName: string;
  taskDescription: string;
  dateCreated: string;
  status: 'Completed' | 'In Progress' | 'Pending';
  technicianAssigned: string;
  partsUsed: string;
  timeToCompleteHours: number;
  maintenanceType?: 'Major' | 'Minor' | 'Cleaning' | 'Branding';
  estimatedCompletion?: string;
}

export interface BrandingContract {
  trainId: string;
  trainName: string;
  contractId: string;
  advertiser: string;
  startDate: string;
  endDate: string;
  revenuePerDay: number;
  impressionsPerRun: number;
  priority: number; // 0 to 3
}

export interface MileageRecord {
  trainId: string;
  trainName: string;
  totalKilometers: number;
  kilometersSinceLastMaintenance: number;
  averageDailyKilometers: number;
  targetMileage: number;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  department: 'Maintenance' | 'Cleaning' | 'Rolling Stock' | 'Branding';
  assignedTrain: string;
  shift: 'Night' | 'Day';
  contact: string;
  status: 'Available' | 'Busy' | 'On Leave';
  skills: string[];
  tasksCompleted: number;
  pendingJobs: number;
  utilization: number;
}

export interface AlertItem {
  id: string;
  level: 'critical' | 'warning' | 'info';
  trainId: string;
  trainName: string;
  message: string;
  suggestedAction: string;
  category: 'Safety' | 'Maintenance' | 'Branding' | 'Mileage' | 'Cleaning';
  timestamp: string;
  acknowledged: boolean;
}

export interface TimetableSlot {
  time: string;
  activeTrains: string[];
  standbyTrains: string[];
}

export interface OptimizationResult {
  bestPlan: {
    trainId: string;
    trainName: string;
    action: TrainAction;
    fitnessValid: boolean;
    jobCardStatus: string;
    brandingPriority: number;
    currentMileage: number;
  }[];
  score: number;
  serviceCount: number;
  standbyCount: number;
  maintenanceCount: number;
  constraintsComplied: {
    minServiceMet: boolean;
    allFitnessValidInService: boolean;
    allJobCardsCompletedInService: boolean;
    cleaningSlotsWithinLimit: boolean;
    mileageVarianceScore: number;
    totalDailyBrandingRevenue: number;
  };
  timetable: TimetableSlot[];
  fitnessProgression: { generation: number; bestScore: number; avgScore: number }[];
  executedAt: string;
}

export interface FailureEvent {
  trainName: string;
  time: string;
  reason?: string;
}

export interface ReplacementLogItem {
  time: string;
  failedTrain: string;
  replacementTrain: string;
  criteriaUsed: 'mileage' | 'branding';
  reason: string;
}

export interface SimulationResult {
  updatedTimetable: TimetableSlot[];
  replacementLog: ReplacementLogItem[];
  originalActiveCount: number;
  maintainedServiceCount: number;
  criteriaUsed: 'mileage' | 'branding';
  timestamp: string;
}

export interface KMRLStats {
  totalFleet: number;
  inServiceCount: number;
  inStandbyCount: number;
  inMaintenanceCount: number;
  fitnessCompliancePercent: number;
  jobCardsCompletedPercent: number;
  totalDailyRevenue: number;
  avgFleetMileage: number;
  activeAlertsCount: number;
}
