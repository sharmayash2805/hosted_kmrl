import React, { useState } from 'react';
import {
  Train,
  FitnessCertificate,
  JobCard,
  BrandingContract,
  AlertItem,
  OptimizationResult,
  TrainAction,
  UserAccount,
} from '../types/kmrl';
import { WorkspaceTab } from './Navbar';

interface DashboardViewProps {
  trains: Train[];
  fitnessCertificates: FitnessCertificate[];
  jobCards: JobCard[];
  branding: BrandingContract[];
  alerts: AlertItem[];
  optimizationResult: OptimizationResult | null;
  currentUser: UserAccount;
  isOptimizing: boolean;
  onRunOptimize: () => Promise<void>;
  onUpdateTrainStatus: (trainId: string, status: TrainAction) => Promise<void>;
  onAckAlert: (id: string) => Promise<void>;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onExportCSV: (filename: string, rows: Record<string, unknown>[]) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  trains,
  fitnessCertificates,
  jobCards,
  branding,
  alerts,
  optimizationResult,
  currentUser,
  isOptimizing,
  onRunOptimize,
  onUpdateTrainStatus,
  onAckAlert,
  onNavigateTab,
  onExportCSV,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | TrainAction | 'UNFIT'>('ALL');
  const [bayFilter, setBayFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTrainId, setSelectedTrainId] = useState<string | null>(null);
  const [showAcknowledgedAlerts, setShowAcknowledgedAlerts] = useState<boolean>(false);

  const canDispatch = currentUser.role === 'ADMIN' || currentUser.role === 'OCC_CONTROLLER';
  const canAckAlerts =
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'OCC_CONTROLLER' ||
    currentUser.role === 'SAFETY_INSPECTOR';

  const serviceCount = trains.filter(t => t.status === 'SERVICE').length;
  const standbyCount = trains.filter(t => t.status === 'STANDBY').length;
  const maintenanceCount = trains.filter(t => t.status === 'MAINTENANCE').length;
  const validFitnessCount = fitnessCertificates.filter(c => c.isValid).length;
  const completedJobCards = jobCards.filter(j => j.status === 'Completed').length;

  const activeServiceBrandingRevenue = trains
    .filter(t => t.status === 'SERVICE')
    .reduce((sum, t) => sum + t.brandingRevenuePerDay, 0);

  const avgMileage = Math.round(
    trains.reduce((sum, t) => sum + t.totalMileage, 0) / (trains.length || 1)
  );

  const filteredTrains = trains.filter(train => {
    if (statusFilter === 'UNFIT' && train.fitnessValid) return false;
    if (statusFilter !== 'ALL' && statusFilter !== 'UNFIT' && train.status !== statusFilter) {
      return false;
    }
    if (bayFilter !== 'ALL' && train.bayLocation !== bayFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        train.id.toLowerCase().includes(q) ||
        train.name.toLowerCase().includes(q) ||
        train.brandingAdvertiser.toLowerCase().includes(q) ||
        train.bayLocation.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const visibleAlerts = alerts.filter(a => (showAcknowledgedAlerts ? true : !a.acknowledged));
  const selectedTrain = selectedTrainId ? trains.find(t => t.id === selectedTrainId) || null : null;
  const selectedCert = selectedTrain
    ? fitnessCertificates.find(c => c.trainId === selectedTrain.id)
    : null;
  const selectedJobCard = selectedTrain
    ? jobCards.find(j => j.trainId === selectedTrain.id)
    : null;
  const selectedBranding = selectedTrain
    ? branding.find(b => b.trainId === selectedTrain.id)
    : null;

  const handleExportFleet = () => {
    const rows = filteredTrains.map(t => ({
      TrainID: t.id,
      TrainName: t.name,
      Status: t.status,
      FitnessValid: t.fitnessValid ? 'PASS' : 'FAIL',
      JobCardStatus: t.jobCardStatus,
      BayLocation: t.bayLocation,
      TotalMileageKm: t.totalMileage,
      Advertiser: t.brandingAdvertiser,
      DailyRevenueINR: t.brandingRevenuePerDay,
      HealthScore: t.healthScore,
    }));
    onExportCSV('kmrl_fleet_induction_plan.csv', rows);
  };

  return (
    <div className="space-y-8">
      {/* Workspace Header & Focal Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-[#94A3B8] font-mono tabular-nums mb-1">
            KOCHI METRO LINE 1 · ALUVA TO THRIPPUNITHURA · MUTTOM DEPOT OCC
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Fleet Induction & Operational Command
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
            Real-time 25-train Alstom Metropolis induction ledger, safety interlock verification, and multi-objective dispatch status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportFleet}
            className="px-4 py-2 text-xs font-medium text-[#E2E8F0] bg-[#111827] border border-[#334155] hover:bg-[#1E293B] rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Download Fleet CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('optimizer')}
            className="px-4 py-2 text-xs font-medium text-[#E2E8F0] bg-[#111827] border border-[#334155] hover:bg-[#1E293B] rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Open Timetable & Simulator
          </button>
          <button
            type="button"
            onClick={onRunOptimize}
            disabled={isOptimizing || !canDispatch}
            title={
              canDispatch
                ? 'Execute Genetic Algorithm fleet induction'
                : 'Requires ADMIN or OCC_CONTROLLER role'
            }
            className={`px-4 py-2 text-xs font-semibold rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              canDispatch
                ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                : 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
            }`}
          >
            {isOptimizing ? 'Optimizing Induction Plan...' : 'Run Genetic Optimizer'}
          </button>
        </div>
      </div>

      {/* 4-Column Quantitative KPI Strip (Single Elevation, Hairline Dividers) */}
      <section aria-label="Fleet key performance indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#111827] border border-[#1E293B] divide-y sm:divide-y-0 sm:divide-x divide-[#1E293B]">
        <div className="p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Revenue Service Fleet</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
              {serviceCount} / {trains.length}
            </span>
            <span className="text-xs font-mono tabular-nums text-[#16A34A]">
              Target &ge; 15 units
            </span>
          </div>
          <div className="mt-2 text-xs text-[#64748B] font-mono tabular-nums">
            GA Score: {optimizationResult?.score ?? 1420} · Last run {optimizationResult?.executedAt ?? '06:00'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Standby & Depot Allocation</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
              {standbyCount} Standby · {maintenanceCount} Maint
            </span>
          </div>
          <div className="mt-2 text-xs text-[#64748B] font-mono tabular-nums">
            Muttom Cleaning Bays: {Math.min(maintenanceCount, 5)} / 5 occupied
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Safety & Job Card Readiness</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
              {validFitnessCount} Certified
            </span>
            <span className="text-xs font-mono tabular-nums text-[#D97706]">
              {trains.length - validFitnessCount} Safety Hold
            </span>
          </div>
          <div className="mt-2 text-xs text-[#64748B] font-mono tabular-nums">
            Job Cards Completed: {completedJobCards} / {jobCards.length} ({Math.round((completedJobCards / (jobCards.length || 1)) * 100)}%)
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Active Commercial SLA Revenue</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
              INR {Math.round(activeServiceBrandingRevenue).toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-mono tabular-nums text-[#94A3B8]">/ day</span>
          </div>
          <div className="mt-2 text-xs text-[#64748B] font-mono tabular-nums">
            Mean Fleet Mileage: {avgMileage.toLocaleString('en-IN')} km
          </div>
        </div>
      </section>

      {/* Active Safety & Operational Exceptions Ledger */}
      <section aria-label="Operational exceptions and safety holds" className="bg-[#111827] border border-[#1E293B]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-[#1E293B]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Operational Exceptions & Safety Interlocks ({visibleAlerts.length})
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Unfit trains are hardware-locked from entering Revenue Service until Safety Inspector certification.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAcknowledgedAlerts(prev => !prev)}
              className="px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] bg-[#0B0F17] border border-[#1E293B] rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {showAcknowledgedAlerts ? 'Hide Acknowledged' : 'Show All Alerts'}
            </button>
          </div>
        </div>

        {visibleAlerts.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#94A3B8]">
            All operational alerts have been acknowledged for the current dispatch cycle.
          </div>
        ) : (
          <div className="divide-y divide-[#1E293B]">
            {visibleAlerts.map(alert => (
              <div
                key={alert.id}
                className="px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#161F30] transition-colors duration-150"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                    <span
                      className={`font-semibold ${
                        alert.level === 'critical'
                          ? 'text-[#EF4444]'
                          : alert.level === 'warning'
                          ? 'text-[#F59E0B]'
                          : 'text-[#38BDF8]'
                      }`}
                    >
                      [{alert.level.toUpperCase()}]
                    </span>
                    <span className="text-[#F8FAFC] font-semibold">
                      {alert.trainId} ({alert.trainName})
                    </span>
                    <span aria-hidden="true" className="text-[#475569]">·</span>
                    <span className="text-[#94A3B8]">{alert.category}</span>
                    <span aria-hidden="true" className="text-[#475569]">·</span>
                    <span className="text-[#64748B]">{alert.timestamp}</span>
                  </div>
                  <p className="text-sm text-[#E2E8F0]">{alert.message}</p>
                  <p className="text-xs text-[#94A3B8]">
                    Recommended Action: <span className="text-[#CBD5E1]">{alert.suggestedAction}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {alert.acknowledged ? (
                    <span className="text-xs font-mono text-[#64748B] tabular-nums">
                      Acknowledged
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAckAlert(alert.id)}
                      disabled={!canAckAlerts}
                      title={
                        canAckAlerts
                          ? 'Acknowledge operational alert'
                          : 'Requires ADMIN, OCC_CONTROLLER, or SAFETY_INSPECTOR role'
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors duration-150 whitespace-nowrap shrink-0 ${
                        canAckAlerts
                          ? 'border-[#334155] bg-[#0B0F17] text-[#F8FAFC] hover:border-[#0284C7]'
                          : 'border-[#1E293B] bg-[#0B0F17] text-[#475569] cursor-not-allowed'
                      }`}
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 25-Train Fleet Induction Ledger */}
      <section aria-label="25-Train Fleet Induction Ledger" className="bg-[#111827] border border-[#1E293B]">
        <div className="p-5 border-b border-[#1E293B] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Interactive Segmented Filter Controls */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B0F17] border border-[#1E293B] rounded-sm">
            {[
              { id: 'ALL', label: `All Units (${trains.length})` },
              { id: 'SERVICE', label: `Service (${serviceCount})` },
              { id: 'STANDBY', label: `Standby (${standbyCount})` },
              { id: 'MAINTENANCE', label: `Maintenance (${maintenanceCount})` },
              { id: 'UNFIT', label: `Safety Hold (${trains.length - validFitnessCount})` },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Bay Filter Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="fleet-bay-filter" className="text-xs text-[#94A3B8] whitespace-nowrap">
                Depot Bay:
              </label>
              <select
                id="fleet-bay-filter"
                value={bayFilter}
                onChange={e => setBayFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm font-mono"
              >
                <option value="ALL">All Bays</option>
                <option value="Bay A1">Bay A1</option>
                <option value="Bay A2">Bay A2</option>
                <option value="Bay B1">Bay B1</option>
                <option value="Bay B2">Bay B2</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="fleet-search-input" className="sr-only">
                Search train ID, name, or advertiser
              </label>
              <input
                id="fleet-search-input"
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Filter by train ID, name, or advertiser..."
                className="w-64 px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] placeholder-[#64748B] rounded-sm"
              />
            </div>
          </div>
        </div>

        {/* Selected Train Technical Telemetry Drawer */}
        {selectedTrain && (
          <div className="p-5 bg-[#0B0F17] border-b border-[#1E293B]">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="text-xs font-mono text-[#38BDF8] tabular-nums">
                  TECHNICAL TELEMETRY & AUDIT · {selectedTrain.id}
                </div>
                <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                  {selectedTrain.name} · {selectedTrain.notes}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrainId(null)}
                className="px-3 py-1 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] border border-[#334155] rounded-sm"
              >
                Close Inspector
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono tabular-nums">
              <div className="p-3.5 bg-[#111827] border border-[#1E293B]">
                <div className="text-[#94A3B8] mb-1">SAFETY CERTIFICATION</div>
                <div className="text-sm font-semibold text-[#F8FAFC]">
                  {selectedCert?.certificateId ?? 'N/A'} · {selectedTrain.fitnessValid ? 'PASS' : 'HOLD'}
                </div>
                <div className="mt-1.5 text-[#94A3B8]">
                  Braking: {selectedCert?.braking} · Signalling: {selectedCert?.signaling} · Structural: {selectedCert?.structuralIntegrity}
                </div>
                <div className="mt-1 text-[#64748B]">
                  Expires: {selectedCert?.expiryDate} ({selectedCert?.certifyingAuthority})
                </div>
              </div>

              <div className="p-3.5 bg-[#111827] border border-[#1E293B]">
                <div className="text-[#94A3B8] mb-1">ACTIVE JOB CARD</div>
                <div className="text-sm font-semibold text-[#F8FAFC]">
                  {selectedJobCard?.jobCardId ?? 'NONE'} · {selectedJobCard?.status ?? 'Completed'}
                </div>
                <div className="mt-1.5 text-[#94A3B8] font-sans">
                  {selectedJobCard?.taskDescription}
                </div>
                <div className="mt-1 text-[#64748B]">
                  Tech: {selectedJobCard?.technicianAssigned} · Parts: {selectedJobCard?.partsUsed}
                </div>
              </div>

              <div className="p-3.5 bg-[#111827] border border-[#1E293B]">
                <div className="text-[#94A3B8] mb-1">COMMERCIAL SLA CONTRACT</div>
                <div className="text-sm font-semibold text-[#F8FAFC]">
                  {selectedBranding?.advertiser ?? selectedTrain.brandingAdvertiser}
                </div>
                <div className="mt-1.5 text-[#94A3B8]">
                  Daily Revenue: INR {selectedTrain.brandingRevenuePerDay.toLocaleString('en-IN')} · Priority Tier {selectedTrain.brandingPriority}
                </div>
                <div className="mt-1 text-[#64748B]">
                  Impressions/Run: {selectedBranding?.impressionsPerRun.toLocaleString('en-IN') ?? '45,000'}
                </div>
              </div>

              <div className="p-3.5 bg-[#111827] border border-[#1E293B]">
                <div className="text-[#94A3B8] mb-1">PROPULSION & BOGIE TELEMETRY</div>
                <div className="text-sm font-semibold text-[#F8FAFC]">
                  {selectedTrain.totalMileage.toLocaleString('en-IN')} km total
                </div>
                <div className="mt-1.5 text-[#94A3B8]">
                  Since Maint: {selectedTrain.kmSinceLastMaintenance.toLocaleString('en-IN')} km · Traction: {selectedTrain.energyConsumption} kWh/km
                </div>
                <div className="mt-1 text-[#64748B]">
                  Depot Stabling: {selectedTrain.bayLocation} · Cleaning: {selectedTrain.cleaningStatus}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* High-Density Fleet Data Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                <th className="py-3 px-4">Train ID</th>
                <th className="py-3 px-4">Rake Name</th>
                <th className="py-3 px-4">Induction Status</th>
                <th className="py-3 px-4">Fitness Cert</th>
                <th className="py-3 px-4">Job Card</th>
                <th className="py-3 px-4">Depot Bay & Cleaning</th>
                <th className="py-3 px-4">Advertiser SLA</th>
                <th className="py-3 px-4 text-right">Daily Rev (INR)</th>
                <th className="py-3 px-4 text-right">Total Mileage</th>
                <th className="py-3 px-4 text-right">Dispatch Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] text-xs">
              {filteredTrains.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-[#94A3B8]">
                    No train rakes match the active filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTrains.map(train => (
                  <tr
                    key={train.id}
                    className={`hover:bg-[#161F30] transition-colors duration-150 ${
                      selectedTrainId === train.id ? 'bg-[#161F30]' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-[#38BDF8]">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedTrainId(prev => (prev === train.id ? null : train.id))
                        }
                        className="hover:underline text-left whitespace-nowrap"
                      >
                        {train.id}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#F8FAFC] whitespace-nowrap">
                      {train.name}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          train.status === 'SERVICE'
                            ? 'text-[#16A34A] font-semibold'
                            : train.status === 'STANDBY'
                            ? 'text-[#38BDF8] font-semibold'
                            : 'text-[#F59E0B] font-semibold'
                        }
                      >
                        {train.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          train.fitnessValid ? 'text-[#16A34A]' : 'text-[#EF4444] font-semibold'
                        }
                      >
                        {train.fitnessValid ? 'PASS · VALID' : 'FAIL · HOLD'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          train.jobCardStatus === 'COMPLETED'
                            ? 'text-[#94A3B8]'
                            : 'text-[#F59E0B]'
                        }
                      >
                        {train.jobCardStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#94A3B8] font-mono tabular-nums whitespace-nowrap">
                      {train.bayLocation} · {train.cleaningStatus}
                    </td>
                    <td className="py-2.5 px-4 text-[#E2E8F0] whitespace-nowrap">
                      {train.brandingAdvertiser} · Tier {train.brandingPriority}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#F8FAFC] whitespace-nowrap">
                      {train.brandingRevenuePerDay.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#CBD5E1] whitespace-nowrap">
                      {train.totalMileage.toLocaleString('en-IN')} km
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <label htmlFor={`status-select-${train.id}`} className="sr-only">
                          Change induction status for {train.name}
                        </label>
                        <select
                          id={`status-select-${train.id}`}
                          value={train.status}
                          disabled={!canDispatch}
                          onChange={e =>
                            onUpdateTrainStatus(train.id, e.target.value as TrainAction)
                          }
                          className={`px-2 py-1 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm ${
                            !canDispatch ? 'opacity-50 cursor-not-allowed' : 'hover:border-[#0284C7]'
                          }`}
                        >
                          <option value="SERVICE" disabled={!train.fitnessValid}>
                            SERVICE {!train.fitnessValid ? '(UNFIT)' : ''}
                          </option>
                          <option value="STANDBY">STANDBY</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTrainId(prev => (prev === train.id ? null : train.id))
                          }
                          className="px-2 py-1 text-xs text-[#94A3B8] hover:text-[#F8FAFC] border border-[#1E293B] hover:border-[#334155] rounded-sm"
                        >
                          {selectedTrainId === train.id ? 'Hide' : 'Inspect'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
