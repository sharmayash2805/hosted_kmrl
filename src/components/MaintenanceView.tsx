import React, { useState } from 'react';
import {
  Train,
  FitnessCertificate,
  JobCard,
  MileageRecord,
  StaffMember,
  UserAccount,
} from '../types/kmrl';

interface EngineeringSafetyViewProps {
  trains: Train[];
  certificates: FitnessCertificate[];
  jobCards: JobCard[];
  mileage: MileageRecord[];
  staff: StaffMember[];
  currentUser: UserAccount;
  onUpdateCertificate: (id: string, updates: Partial<FitnessCertificate>) => Promise<void>;
  onCreateJobCard: (card: Partial<JobCard>) => Promise<void>;
  onUpdateJobCard: (id: string, updates: Partial<JobCard>) => Promise<void>;
  onExportCSV: (filename: string, rows: Record<string, unknown>[]) => void;
}

export const MaintenanceView: React.FC<EngineeringSafetyViewProps> = ({
  trains,
  certificates,
  jobCards,
  mileage,
  staff,
  currentUser,
  onUpdateCertificate,
  onCreateJobCard,
  onUpdateJobCard,
  onExportCSV,
}) => {
  const [subTab, setSubTab] = useState<'certificates' | 'jobcards' | 'mileage'>('certificates');
  const [certFilter, setCertFilter] = useState<'ALL' | 'VALID' | 'REVOKED'>('ALL');
  const [jobFilter, setJobFilter] = useState<'ALL' | 'Pending' | 'In Progress' | 'Completed'>('ALL');

  // New Job Card Form State
  const [newTrainId, setNewTrainId] = useState<string>('Train-1');
  const [newTask, setNewTask] = useState<string>('');
  const [newTech, setNewTech] = useState<string>('Arun Kumar (Team B)');
  const [newParts, setNewParts] = useState<string>('BRK-PAD-04');
  const [newHours, setNewHours] = useState<number>(2.5);
  const [newType, setNewType] = useState<'Minor' | 'Major' | 'Cleaning' | 'Branding'>('Minor');
  const [isSubmittingJob, setIsSubmittingJob] = useState<boolean>(false);

  const canEditCertificates =
    currentUser.role === 'ADMIN' || currentUser.role === 'SAFETY_INSPECTOR';
  const canEditJobCards =
    currentUser.role === 'ADMIN' || currentUser.role === 'MAINTENANCE_ENGINEER';

  const validCerts = certificates.filter(c => c.isValid).length;
  const revokedCerts = certificates.length - validCerts;
  const openJobCards = jobCards.filter(j => j.status !== 'Completed').length;

  const filteredCertificates = certificates.filter(c => {
    if (certFilter === 'VALID') return c.isValid;
    if (certFilter === 'REVOKED') return !c.isValid;
    return true;
  });

  const filteredJobCards = jobCards.filter(j => {
    if (jobFilter === 'ALL') return true;
    return j.status === jobFilter;
  });

  const handleToggleSubSystem = async (
    cert: FitnessCertificate,
    field: 'braking' | 'signaling' | 'structuralIntegrity'
  ) => {
    const nextVal = cert[field] === 'Pass' ? 'Fail' : 'Pass';
    const nextBraking = field === 'braking' ? nextVal : cert.braking;
    const nextSignaling = field === 'signaling' ? nextVal : cert.signaling;
    const nextStructural = field === 'structuralIntegrity' ? nextVal : cert.structuralIntegrity;
    const nextIsValid =
      nextBraking === 'Pass' && nextSignaling === 'Pass' && nextStructural === 'Pass';

    await onUpdateCertificate(cert.certificateId, {
      braking: nextBraking,
      signaling: nextSignaling,
      structuralIntegrity: nextStructural,
      isValid: nextIsValid,
      expiryDate: nextIsValid ? '2027-12-31' : cert.expiryDate,
    });
  };

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim() || newHours <= 0) return;
    setIsSubmittingJob(true);
    try {
      await onCreateJobCard({
        trainId: newTrainId,
        taskDescription: newTask.trim(),
        technicianAssigned: newTech,
        partsUsed: newParts.trim() || 'STANDARD-KIT',
        timeToCompleteHours: newHours,
        maintenanceType: newType,
      });
      setNewTask('');
    } finally {
      setIsSubmittingJob(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-[#94A3B8] font-mono tabular-nums mb-1">
            ROLLING STOCK SAFETY · MUTTOM DEPOT WORK ORDERS · BOGIE MILEAGE
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Engineering, Safety & Maintenance
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
            Manage safety certificates (SAFETY_INSPECTOR), depot maintenance job cards (MAINTENANCE_ENGINEER), and bogie wear thresholds.
          </p>
        </div>

        {/* Sub-view Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111827] border border-[#1E293B] rounded-sm shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('certificates')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subTab === 'certificates'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            01. Fitness Certificates ({validCerts}/{certificates.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('jobcards')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subTab === 'jobcards'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            02. Maintenance Job Cards ({openJobCards} Open)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mileage')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subTab === 'mileage'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            03. Mileage & Technician Roster
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: FITNESS CERTIFICATES */}
      {subTab === 'certificates' && (
        <section aria-label="Safety Fitness Certificates Ledger" className="bg-[#111827] border border-[#1E293B]">
          <div className="p-5 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-[#1E293B] rounded-sm">
              {[
                { id: 'ALL', label: `All Certificates (${certificates.length})` },
                { id: 'VALID', label: `Certified Valid (${validCerts})` },
                { id: 'REVOKED', label: `Safety Hold / Failed (${revokedCerts})` },
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCertFilter(f.id as typeof certFilter)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    certFilter === f.id
                      ? 'bg-[#0284C7] text-white'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#94A3B8]">
                {canEditCertificates
                  ? 'Authorized: Click subsystem status to pass or revoke certification'
                  : `Read-only for ${currentUser.role} (Requires SAFETY_INSPECTOR or ADMIN)`}
              </span>
              <button
                type="button"
                onClick={() =>
                  onExportCSV(
                    'kmrl_fitness_certificates.csv',
                    certificates.map(c => ({ ...c }))
                  )
                }
                className="px-3 py-1.5 text-xs font-medium text-[#E2E8F0] bg-[#0B0F17] border border-[#334155] hover:bg-[#1E293B] rounded-sm whitespace-nowrap shrink-0"
              >
                Export Certificates CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                  <th className="py-3 px-4">Cert ID</th>
                  <th className="py-3 px-4">Train Rake</th>
                  <th className="py-3 px-4">Certifying Authority</th>
                  <th className="py-3 px-4">Issue / Expiry Window</th>
                  <th className="py-3 px-4">Braking Check</th>
                  <th className="py-3 px-4">CBTC Signalling</th>
                  <th className="py-3 px-4">Structural Check</th>
                  <th className="py-3 px-4">Overall Validity</th>
                  <th className="py-3 px-4 text-right">Inspector Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B] text-xs font-mono tabular-nums">
                {filteredCertificates.map(cert => (
                  <tr key={cert.certificateId} className="hover:bg-[#161F30] transition-colors duration-150">
                    <td className="py-2.5 px-4 text-[#38BDF8]">{cert.certificateId}</td>
                    <td className="py-2.5 px-4 font-sans font-semibold text-[#F8FAFC]">
                      {cert.trainName} ({cert.trainId})
                    </td>
                    <td className="py-2.5 px-4 font-sans text-[#CBD5E1]">
                      {cert.certifyingAuthority}
                    </td>
                    <td className="py-2.5 px-4 text-[#94A3B8]">
                      {cert.issueDate} to {cert.expiryDate}
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        disabled={!canEditCertificates}
                        onClick={() => handleToggleSubSystem(cert, 'braking')}
                        className={`px-2 py-0.5 border rounded-sm ${
                          cert.braking === 'Pass'
                            ? 'border-[#16A34A]/40 text-[#16A34A]'
                            : 'border-[#EF4444]/40 text-[#EF4444] font-semibold'
                        } ${!canEditCertificates ? 'cursor-not-allowed opacity-70' : 'hover:bg-[#0B0F17]'}`}
                      >
                        {cert.braking.toUpperCase()}
                      </button>
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        disabled={!canEditCertificates}
                        onClick={() => handleToggleSubSystem(cert, 'signaling')}
                        className={`px-2 py-0.5 border rounded-sm ${
                          cert.signaling === 'Pass'
                            ? 'border-[#16A34A]/40 text-[#16A34A]'
                            : 'border-[#EF4444]/40 text-[#EF4444] font-semibold'
                        } ${!canEditCertificates ? 'cursor-not-allowed opacity-70' : 'hover:bg-[#0B0F17]'}`}
                      >
                        {cert.signaling.toUpperCase()}
                      </button>
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        disabled={!canEditCertificates}
                        onClick={() => handleToggleSubSystem(cert, 'structuralIntegrity')}
                        className={`px-2 py-0.5 border rounded-sm ${
                          cert.structuralIntegrity === 'Pass'
                            ? 'border-[#16A34A]/40 text-[#16A34A]'
                            : 'border-[#EF4444]/40 text-[#EF4444] font-semibold'
                        } ${!canEditCertificates ? 'cursor-not-allowed opacity-70' : 'hover:bg-[#0B0F17]'}`}
                      >
                        {cert.structuralIntegrity.toUpperCase()}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 font-semibold">
                      <span className={cert.isValid ? 'text-[#16A34A]' : 'text-[#EF4444]'}>
                        {cert.isValid ? 'CERTIFIED' : 'REVOKED'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={!canEditCertificates}
                        onClick={() =>
                          onUpdateCertificate(cert.certificateId, {
                            braking: cert.isValid ? 'Fail' : 'Pass',
                            signaling: 'Pass',
                            structuralIntegrity: 'Pass',
                            isValid: !cert.isValid,
                            expiryDate: !cert.isValid ? '2027-12-31' : cert.expiryDate,
                          })
                        }
                        className={`px-2.5 py-1 text-xs font-sans font-medium rounded-sm border transition-colors duration-150 ${
                          canEditCertificates
                            ? 'border-[#334155] bg-[#0B0F17] text-[#F8FAFC] hover:border-[#0284C7]'
                            : 'border-[#1E293B] text-[#475569] cursor-not-allowed'
                        }`}
                      >
                        {cert.isValid ? 'Revoke Hold' : 'Recertify Pass'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SUB-TAB 2: MAINTENANCE JOB CARDS */}
      {subTab === 'jobcards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 cols: Create Work Order Form */}
          <form
            onSubmit={handleCreateWorkOrder}
            className="lg:col-span-4 bg-[#111827] border border-[#1E293B] p-5 space-y-4"
          >
            <div className="pb-3 border-b border-[#1E293B]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Create Depot Work Order
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {canEditJobCards
                  ? 'Log a new maintenance job card at Muttom Depot.'
                  : `Requires MAINTENANCE_ENGINEER or ADMIN role (Current: ${currentUser.role}).`}
              </p>
            </div>

            <div>
              <label htmlFor="jc-train" className="block text-xs text-[#94A3B8] mb-1">
                Target Train Rake
              </label>
              <select
                id="jc-train"
                value={newTrainId}
                onChange={e => setNewTrainId(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              >
                {trains.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.id} ({t.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="jc-desc" className="block text-xs text-[#94A3B8] mb-1">
                Task Description
              </label>
              <input
                id="jc-desc"
                type="text"
                required
                maxLength={180}
                value={newTask}
                onChange={e => setNewTask(e.target.value)}
                placeholder="e.g., Replace bogie primary suspension damper"
                className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="jc-type" className="block text-xs text-[#94A3B8] mb-1">
                  Maintenance Category
                </label>
                <select
                  id="jc-type"
                  value={newType}
                  onChange={e => setNewType(e.target.value as typeof newType)}
                  className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                >
                  <option value="Minor">Minor Inspection</option>
                  <option value="Major">Major Overhaul</option>
                  <option value="Cleaning">Bay Sanitization</option>
                  <option value="Branding">Livery Wrap</option>
                </select>
              </div>

              <div>
                <label htmlFor="jc-hours" className="block text-xs text-[#94A3B8] mb-1">
                  Est. Hours (0.5 - 240)
                </label>
                <input
                  id="jc-hours"
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={240}
                  value={newHours}
                  onChange={e => setNewHours(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="jc-tech" className="block text-xs text-[#94A3B8] mb-1">
                Assigned Technician / Team
              </label>
              <input
                id="jc-tech"
                type="text"
                required
                value={newTech}
                onChange={e => setNewTech(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <div>
              <label htmlFor="jc-parts" className="block text-xs text-[#94A3B8] mb-1">
                Spare Parts Kit Code
              </label>
              <input
                id="jc-parts"
                type="text"
                value={newParts}
                onChange={e => setNewParts(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <button
              type="submit"
              disabled={!canEditJobCards || isSubmittingJob}
              className={`w-full py-2 px-4 text-xs font-semibold rounded-sm transition-colors duration-150 ${
                canEditJobCards
                  ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                  : 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
              }`}
            >
              {isSubmittingJob ? 'Creating Work Order...' : 'Issue Job Card'}
            </button>
          </form>

          {/* Right 8 cols: Job Cards Table */}
          <div className="lg:col-span-8 bg-[#111827] border border-[#1E293B]">
            <div className="p-4 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B0F17] border border-[#1E293B] rounded-sm">
                {(['ALL', 'Pending', 'In Progress', 'Completed'] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setJobFilter(st)}
                    className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      jobFilter === st
                        ? 'bg-[#0284C7] text-white'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  onExportCSV(
                    'kmrl_maintenance_job_cards.csv',
                    jobCards.map(j => ({ ...j }))
                  )
                }
                className="px-3 py-1.5 text-xs font-medium text-[#E2E8F0] bg-[#0B0F17] border border-[#334155] hover:bg-[#1E293B] rounded-sm"
              >
                Export Job Cards CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                    <th className="py-2.5 px-4">Job ID</th>
                    <th className="py-2.5 px-4">Rake</th>
                    <th className="py-2.5 px-4">Work Description</th>
                    <th className="py-2.5 px-4">Technician & Parts</th>
                    <th className="py-2.5 px-4 text-right">Est. Hrs</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B] text-xs">
                  {filteredJobCards.map(jc => (
                    <tr key={jc.jobCardId} className="hover:bg-[#161F30] transition-colors duration-150">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#38BDF8] whitespace-nowrap">
                        {jc.jobCardId}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#F8FAFC] whitespace-nowrap">
                        {jc.trainName} ({jc.trainId})
                      </td>
                      <td className="py-2.5 px-4 text-[#E2E8F0]">{jc.taskDescription}</td>
                      <td className="py-2.5 px-4 text-[#94A3B8] font-mono tabular-nums">
                        {jc.technicianAssigned} · {jc.partsUsed}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                        {jc.timeToCompleteHours}h
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={
                            jc.status === 'Completed'
                              ? 'text-[#16A34A]'
                              : jc.status === 'In Progress'
                              ? 'text-[#38BDF8]'
                              : 'text-[#F59E0B]'
                          }
                        >
                          {jc.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <label htmlFor={`jc-status-${jc.jobCardId}`} className="sr-only">
                          Update status for {jc.jobCardId}
                        </label>
                        <select
                          id={`jc-status-${jc.jobCardId}`}
                          value={jc.status}
                          disabled={!canEditJobCards}
                          onChange={e =>
                            onUpdateJobCard(jc.jobCardId, {
                              status: e.target.value as JobCard['status'],
                            })
                          }
                          className={`px-2 py-1 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm ${
                            !canEditJobCards ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: MILEAGE & TECHNICIAN ROSTER */}
      {subTab === 'mileage' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-[#111827] border border-[#1E293B]">
            <div className="px-5 py-3.5 border-b border-[#1E293B] flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  25-Rake Cumulative Mileage & Overhaul Ledger
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Rakes exceeding 3,000 km since last inspection are prioritized for depot bogie maintenance.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                    <th className="py-2.5 px-4">Train ID</th>
                    <th className="py-2.5 px-4">Rake Name</th>
                    <th className="py-2.5 px-4 text-right">Cumulative Km</th>
                    <th className="py-2.5 px-4 text-right">Since Last Maint</th>
                    <th className="py-2.5 px-4 text-right">Daily Mean Km</th>
                    <th className="py-2.5 px-4">Bogie Wear State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B] text-xs font-mono tabular-nums">
                  {mileage.map(m => {
                    const wearState =
                      m.kilometersSinceLastMaintenance > 3000
                        ? 'OVERDUE INSPECT'
                        : m.kilometersSinceLastMaintenance > 2000
                        ? 'DUE SOON'
                        : 'NOMINAL';
                    return (
                      <tr key={m.trainId} className="hover:bg-[#161F30] transition-colors duration-150">
                        <td className="py-2.5 px-4 text-[#38BDF8]">{m.trainId}</td>
                        <td className="py-2.5 px-4 font-sans font-semibold text-[#F8FAFC]">
                          {m.trainName}
                        </td>
                        <td className="py-2.5 px-4 text-right text-[#F8FAFC]">
                          {m.totalKilometers.toLocaleString('en-IN')} km
                        </td>
                        <td className="py-2.5 px-4 text-right text-[#CBD5E1]">
                          {m.kilometersSinceLastMaintenance.toLocaleString('en-IN')} km
                        </td>
                        <td className="py-2.5 px-4 text-right text-[#94A3B8]">
                          {m.averageDailyKilometers.toFixed(1)} km/day
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={
                              wearState === 'OVERDUE INSPECT'
                                ? 'text-[#EF4444] font-semibold'
                                : wearState === 'DUE SOON'
                                ? 'text-[#F59E0B]'
                                : 'text-[#16A34A]'
                            }
                          >
                            {wearState}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#111827] border border-[#1E293B]">
            <div className="px-5 py-3.5 border-b border-[#1E293B]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Muttom Depot Duty Roster ({staff.length})
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Active engineering, signalling, and sanitization leads on shift.
              </p>
            </div>
            <div className="divide-y divide-[#1E293B]">
              {staff.map(member => (
                <div key={member.id} className="p-4 space-y-1 text-xs">
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="font-sans font-semibold text-[#F8FAFC]">{member.name}</span>
                    <span
                      className={
                        member.status === 'Available' ? 'text-[#16A34A]' : 'text-[#F59E0B]'
                      }
                    >
                      {member.status.toUpperCase()} · {member.shift} Shift
                    </span>
                  </div>
                  <div className="text-[#94A3B8]">
                    {member.role} · {member.department} · {member.assignedTrain}
                  </div>
                  <div className="text-[#64748B] font-mono tabular-nums">
                    {member.skills.join(' / ')} · Utilization: {member.utilization}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
