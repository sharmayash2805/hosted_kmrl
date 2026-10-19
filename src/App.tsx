import React, { useState, useEffect, useCallback } from 'react';
import {
  Train,
  FitnessCertificate,
  JobCard,
  BrandingContract,
  MileageRecord,
  StaffMember,
  AlertItem,
  OptimizationResult,
  SimulationResult,
  FailureEvent,
  TrainAction,
  UserAccount,
  UserRole,
  AuditLogEntry,
} from './types/kmrl';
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
} from './data/initialData';
import { apiClient } from './services/apiClient';
import { GAConfig } from './services/optimizationEngine';
import { Navbar, WorkspaceTab } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { OptimizerView } from './components/OptimizerView';
import { MaintenanceView } from './components/MaintenanceView';
import { BrandingView } from './components/BrandingView';
import { StaffView } from './components/StaffView';

export function App() {
  const [currentTab, setCurrentTab] = useState<WorkspaceTab>('dashboard');
  const [currentUser, setCurrentUser] = useState<UserAccount>(INITIAL_USERS[0]);
  const [users, setUsers] = useState<UserAccount[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const [trains, setTrains] = useState<Train[]>(() => buildInitialTrains());
  const [fitnessCertificates, setFitnessCertificates] = useState<FitnessCertificate[]>(INITIAL_FITNESS);
  const [jobCards, setJobCards] = useState<JobCard[]>(INITIAL_JOB_CARDS);
  const [branding, setBranding] = useState<BrandingContract[]>(INITIAL_BRANDING);
  const [mileage, setMileage] = useState<MileageRecord[]>(INITIAL_MILEAGE);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [optimizationResult, setOptimizationResult] = useState<OptimizationResult | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);

  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [modalLoginId, setModalLoginId] = useState<string>(SAMPLE_CREDENTIALS[0].email);
  const [modalPassword, setModalPassword] = useState<string>(SAMPLE_CREDENTIALS[0].password);

  const [bannerNotice, setBannerNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setBannerNotice({ type, message });
  }, []);

  useEffect(() => {
    if (!bannerNotice) return;
    const timer = setTimeout(() => setBannerNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [bannerNotice]);

  const refreshAllData = useCallback(async () => {
    const [
      trData,
      fcData,
      jcData,
      brData,
      mlData,
      stData,
      alData,
      optData,
      usrData,
      audData,
    ] = await Promise.all([
      apiClient.getTrains(),
      apiClient.getFitnessCertificates(),
      apiClient.getJobCards(),
      apiClient.getBranding(),
      apiClient.getMileage(),
      apiClient.getStaff(),
      apiClient.getAlerts(),
      apiClient.getLatestOptimization(),
      apiClient.getUsers(),
      apiClient.getAuditLogs(),
    ]);

    setTrains(trData);
    setFitnessCertificates(fcData);
    setJobCards(jcData);
    setBranding(brData);
    setMileage(mlData);
    setStaff(stData);
    setAlerts(alData);
    setOptimizationResult(optData);
    setUsers(usrData);
    setAuditLogs(audData);
  }, []);

  // Boot: establish initial authenticated session with default ADMIN sample credentials
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const defaultAdmin = SAMPLE_CREDENTIALS[0];
        const { user } = await apiClient.login(defaultAdmin.email, defaultAdmin.password);
        if (mounted) {
          setCurrentUser(user);
        }
      } catch {
        // Fallback if offline
      }
      if (mounted) {
        await refreshAllData();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAllData]);

  const handleLogin = async (identifier: string, password: string) => {
    const { user } = await apiClient.login(identifier, password);
    setCurrentUser(user);
    await refreshAllData();
    notify(`Signed in as ${user.name} (${user.role}).`, 'success');
    setIsAuthModalOpen(false);
  };

  const handleUpdateTrainStatus = async (trainId: string, status: TrainAction) => {
    try {
      await apiClient.updateTrain(trainId, { status });
      await refreshAllData();
      notify(`Updated ${trainId} assignment to ${status}.`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Failed to update train status.', 'error');
    }
  };

  const handleRunOptimize = async (config?: GAConfig) => {
    setIsOptimizing(true);
    try {
      const res = await apiClient.runOptimization(config);
      setOptimizationResult(res);
      await refreshAllData();
      notify(
        `Genetic Algorithm completed: ${res.serviceCount} Service, ${res.standbyCount} Standby, ${res.maintenanceCount} Maintenance (Score ${res.score}).`,
        'success'
      );
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Optimization request denied.', 'error');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleRunSimulate = async (
    failures: FailureEvent[],
    criteria: 'mileage' | 'branding'
  ) => {
    setIsSimulating(true);
    try {
      const sim = await apiClient.runSimulation(failures, criteria);
      setSimulationResult(sim);
      await refreshAllData();
      notify(
        `Simulated ${failures.length} disruption(s) using ${criteria.toUpperCase()} standby recovery policy.`,
        'success'
      );
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Simulation request denied.', 'error');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleUpdateCertificate = async (
    id: string,
    updates: Partial<FitnessCertificate>
  ) => {
    try {
      await apiClient.updateCertificate(id, updates);
      await refreshAllData();
      notify(`Updated safety certificate ${id}.`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Certificate update denied.', 'error');
    }
  };

  const handleCreateJobCard = async (card: Partial<JobCard>) => {
    try {
      const created = await apiClient.createJobCard(card);
      await refreshAllData();
      notify(`Issued work order ${created.jobCardId} for ${created.trainName}.`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Job card creation denied.', 'error');
    }
  };

  const handleUpdateJobCard = async (id: string, updates: Partial<JobCard>) => {
    try {
      await apiClient.updateJobCard(id, updates);
      await refreshAllData();
      notify(`Updated job card ${id} to ${updates.status}.`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Job card update denied.', 'error');
    }
  };

  const handleUpdateBranding = async (
    contractId: string,
    updates: Partial<BrandingContract>
  ) => {
    try {
      await apiClient.updateBranding(contractId, updates);
      await refreshAllData();
      notify(`Updated commercial SLA contract ${contractId}.`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Branding contract update denied.', 'error');
    }
  };

  const handleAckAlert = async (id: string) => {
    try {
      await apiClient.ackAlert(id);
      await refreshAllData();
      notify(`Acknowledged operational alert ${id}.`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Alert acknowledgement denied.', 'error');
    }
  };

  const handleCreateUser = async (input: {
    name: string;
    username: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
    depotLocation: string;
  }) => {
    try {
      const created = await apiClient.createUser(input);
      await refreshAllData();
      notify(`Created operator account ${created.email} (${created.role}).`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'User creation denied.', 'error');
    }
  };

  const handleToggleUserStatus = async (id: string, status: 'Active' | 'Suspended') => {
    try {
      await apiClient.updateUserStatus(id, status);
      await refreshAllData();
      notify(`Account ${id} status changed to ${status}.`, 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'User status update denied.', 'error');
    }
  };

  const handleResetDatabase = async () => {
    try {
      await apiClient.resetData();
      setSimulationResult(null);
      await refreshAllData();
      notify('Reset 25-train KMRL fleet database to baseline.', 'success');
    } catch (err) {
      await refreshAllData();
      notify(err instanceof Error ? err.message : 'Database reset denied.', 'error');
    }
  };

  const handleExportCSV = (filename: string, rows: Record<string, unknown>[]) => {
    if (!rows || rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(','),
      ...rows.map(row =>
        headers
          .map(h => {
            const cell = row[h] == null ? '' : String(row[h]).replace(/"/g, '""');
            return `"${cell}"`;
          })
          .join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} records to ${filename}.`, 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-[#F1F5F9]">
      {/* Strict 3-Zone Top Bar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Mobile Navigation Bar (visible only on small screens) */}
      <div className="flex md:hidden overflow-x-auto border-b border-[#1E293B] bg-[#111827] px-4 py-2 gap-2">
        {(
          [
            { id: 'dashboard', label: 'Overview' },
            { id: 'optimizer', label: 'Schedule & Sim' },
            { id: 'engineering', label: 'Engineering' },
            { id: 'branding', label: 'Commercial' },
            { id: 'access', label: 'Access & RBAC' },
          ] as { id: WorkspaceTab; label: string }[]
        ).map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCurrentTab(item.id)}
            className={`px-3 py-1 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 ${
              currentTab === item.id
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Role & Security Feedback Banner */}
      {bannerNotice && (
        <div
          role="status"
          className={`px-6 py-2.5 text-xs font-mono border-b flex items-center justify-between ${
            bannerNotice.type === 'success'
              ? 'bg-[#0B0F17] border-[#16A34A]/50 text-[#16A34A]'
              : 'bg-[#0B0F17] border-[#EF4444]/60 text-[#EF4444]'
          }`}
        >
          <span>
            [{bannerNotice.type === 'success' ? 'OK' : 'ACCESS / VALIDATION ALERT'}] {bannerNotice.message}
          </span>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="text-[#94A3B8] hover:text-[#F8FAFC] ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 1440px Operational Viewport */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 py-8">
        {currentTab === 'dashboard' && (
          <DashboardView
            trains={trains}
            fitnessCertificates={fitnessCertificates}
            jobCards={jobCards}
            branding={branding}
            alerts={alerts}
            optimizationResult={optimizationResult}
            currentUser={currentUser}
            isOptimizing={isOptimizing}
            onRunOptimize={() => handleRunOptimize()}
            onUpdateTrainStatus={handleUpdateTrainStatus}
            onAckAlert={handleAckAlert}
            onNavigateTab={setCurrentTab}
            onExportCSV={handleExportCSV}
          />
        )}

        {currentTab === 'optimizer' && (
          <OptimizerView
            trains={trains}
            optimizationResult={optimizationResult}
            simulationResult={simulationResult}
            currentUser={currentUser}
            isOptimizing={isOptimizing}
            isSimulating={isSimulating}
            onRunOptimize={handleRunOptimize}
            onRunSimulate={handleRunSimulate}
            onExportCSV={handleExportCSV}
          />
        )}

        {currentTab === 'engineering' && (
          <MaintenanceView
            trains={trains}
            certificates={fitnessCertificates}
            jobCards={jobCards}
            mileage={mileage}
            staff={staff}
            currentUser={currentUser}
            onUpdateCertificate={handleUpdateCertificate}
            onCreateJobCard={handleCreateJobCard}
            onUpdateJobCard={handleUpdateJobCard}
            onExportCSV={handleExportCSV}
          />
        )}

        {currentTab === 'branding' && (
          <BrandingView
            branding={branding}
            trains={trains}
            currentUser={currentUser}
            onUpdateBranding={handleUpdateBranding}
            onExportCSV={handleExportCSV}
          />
        )}

        {currentTab === 'access' && (
          <StaffView
            currentUser={currentUser}
            users={users}
            sampleCredentials={SAMPLE_CREDENTIALS}
            auditLogs={auditLogs}
            onLogin={handleLogin}
            onCreateUser={handleCreateUser}
            onToggleUserStatus={handleToggleUserStatus}
            onResetDatabase={handleResetDatabase}
            onExportCSV={handleExportCSV}
          />
        )}
      </main>

      {/* Role Switcher & Sample Credentials Modal */}
      {isAuthModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-3xl bg-[#111827] border border-[#334155] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#1E293B]">
              <div>
                <div className="text-xs font-mono text-[#38BDF8]">
                  KMRL RISE · ROLE-BASED AUTHENTICATION & SAMPLE CREDENTIALS
                </div>
                <h2 id="auth-modal-title" className="font-display text-lg font-bold text-[#F8FAFC]">
                  Sign In or Switch User Category
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                className="px-3 py-1 text-xs text-[#94A3B8] hover:text-[#F8FAFC] border border-[#334155] rounded-sm"
              >
                Close
              </button>
            </div>

            {/* Sample Credentials Quick Table */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#94A3B8]">
                Sample Login IDs and Passwords (Click &quot;Use Account&quot; to sign in immediately)
              </div>
              <div className="overflow-x-auto border border-[#1E293B] bg-[#0B0F17]">
                <table className="w-full text-left text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-[#1E293B] text-[#64748B]">
                      <th className="py-2 px-3">Role Category</th>
                      <th className="py-2 px-3">Login ID (Email / Username)</th>
                      <th className="py-2 px-3">Password</th>
                      <th className="py-2 px-3 text-right">Select</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E293B]">
                    {SAMPLE_CREDENTIALS.map(cred => (
                      <tr key={cred.id} className="hover:bg-[#161F30]">
                        <td className="py-2 px-3">
                          <div className="font-semibold text-[#38BDF8]">{cred.role}</div>
                          <div className="font-sans text-[11px] text-[#94A3B8]">{cred.name}</div>
                        </td>
                        <td className="py-2 px-3 text-[#E2E8F0]">
                          {cred.email} <span className="text-[#64748B]">({cred.username})</span>
                        </td>
                        <td className="py-2 px-3 text-[#16A34A] font-semibold">{cred.password}</td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleLogin(cred.email, cred.password)}
                            className="px-2.5 py-1 text-xs font-sans font-medium bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-sm"
                          >
                            Use Account
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Manual Login Form */}
            <form
              onSubmit={async e => {
                e.preventDefault();
                try {
                  await handleLogin(modalLoginId, modalPassword);
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Login failed.', 'error');
                }
              }}
              className="pt-3 border-t border-[#1E293B] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
            >
              <div>
                <label htmlFor="modal-login-id" className="block text-xs text-[#94A3B8] mb-1">
                  Login ID (Email or Username)
                </label>
                <input
                  id="modal-login-id"
                  type="text"
                  required
                  value={modalLoginId}
                  onChange={e => setModalLoginId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="modal-login-pwd" className="block text-xs text-[#94A3B8] mb-1">
                  Password
                </label>
                <input
                  id="modal-login-pwd"
                  type="text"
                  required
                  value={modalPassword}
                  onChange={e => setModalPassword(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <button
                type="submit"
                className="py-1.5 px-4 text-xs font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-sm h-[30px]"
              >
                Sign In with Credentials
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Quiet Operational Footer (No Fake Telemetry Tickers) */}
      <footer className="border-t border-[#1E293B] bg-[#0B0F17] px-6 py-4 text-xs text-[#64748B]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            Kochi Metro Rail Limited (KMRL) · Rail Induction & Scheduling Engine (RISE) · Muttom Depot OCC
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setCurrentTab('access')}
              className="hover:text-[#F8FAFC] transition-colors duration-150"
            >
              Sample Credentials & RBAC
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab('access')}
              className="hover:text-[#F8FAFC] transition-colors duration-150"
            >
              Security Audit & DPDP Privacy Notice
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
