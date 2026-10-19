import React, { useState } from 'react';
import {
  UserAccount,
  UserRole,
  SampleCredential,
  AuditLogEntry,
} from '../types/kmrl';

interface AccessSecurityViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  sampleCredentials: SampleCredential[];
  auditLogs: AuditLogEntry[];
  onLogin: (identifier: string, password: string) => Promise<void>;
  onCreateUser: (input: {
    name: string;
    username: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
    depotLocation: string;
  }) => Promise<void>;
  onToggleUserStatus: (id: string, status: 'Active' | 'Suspended') => Promise<void>;
  onResetDatabase: () => Promise<void>;
  onExportCSV: (filename: string, rows: Record<string, unknown>[]) => void;
}

export const StaffView: React.FC<AccessSecurityViewProps> = ({
  currentUser,
  users,
  sampleCredentials,
  auditLogs,
  onLogin,
  onCreateUser,
  onToggleUserStatus,
  onResetDatabase,
  onExportCSV,
}) => {
  const [subTab, setSubTab] = useState<'credentials' | 'users' | 'audit' | 'governance'>('credentials');

  // Login Form State
  const [loginId, setLoginId] = useState<string>(sampleCredentials[0]?.email || 'admin@kmrl.co.in');
  const [loginPwd, setLoginPwd] = useState<string>(sampleCredentials[0]?.password || 'Admin@KMRL2026!');
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [loginFeedback, setLoginFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create User Form State (Admin only)
  const [newName, setNewName] = useState<string>('');
  const [newUsername, setNewUsername] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('Kmrl@Staff2026!');
  const [newRole, setNewRole] = useState<UserRole>('OCC_CONTROLLER');
  const [newDept, setNewDept] = useState<string>('Operations Control Center');
  const [newDepot, setNewDepot] = useState<string>('Muttom Depot OCC');
  const [isCreatingUser, setIsCreatingUser] = useState<boolean>(false);

  const isAdmin = currentUser.role === 'ADMIN';

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginFeedback(null);
    try {
      await onLogin(loginId, loginPwd);
      setLoginFeedback({
        type: 'ok',
        text: `Authenticated session active for ${loginId}. Server issued signed HS256 token.`,
      });
    } catch (err) {
      setLoginFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Sign-in failed.',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleQuickSwitch = async (cred: SampleCredential) => {
    setLoginId(cred.email);
    setLoginPwd(cred.password);
    setIsLoggingIn(true);
    setLoginFeedback(null);
    try {
      await onLogin(cred.email, cred.password);
      setLoginFeedback({
        type: 'ok',
        text: `Switched active session to ${cred.name} (${cred.role}).`,
      });
    } catch (err) {
      setLoginFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Role switch failed.',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUsername.trim() || !newEmail.trim()) return;
    setIsCreatingUser(true);
    try {
      await onCreateUser({
        name: newName.trim(),
        username: newUsername.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
        department: newDept.trim(),
        depotLocation: newDepot.trim(),
      });
      setNewName('');
      setNewUsername('');
      setNewEmail('');
    } finally {
      setIsCreatingUser(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-[#94A3B8] font-mono tabular-nums mb-1">
            ROLE-BASED ACCESS CONTROL (RBAC) · SAMPLE CREDENTIALS · SECURITY AUDIT TRAIL
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Access Control, User Categories & Security Posture
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
            Authenticate with five distinct KMRL operational user roles, provision staff accounts, and inspect server-enforced authorization logs.
          </p>
        </div>

        {/* Sub-view Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111827] border border-[#1E293B] rounded-sm shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('credentials')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subTab === 'credentials'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            01. Sample Login IDs & Sign In
          </button>
          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subTab === 'users'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            02. User Directory & Provisioning ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('audit')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subTab === 'audit'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            03. Security Audit Log ({auditLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('governance')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subTab === 'governance'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            04. Security & DPDP Notice
          </button>
        </div>
      </div>

      {/* Active Session Banner */}
      <div className="p-4 bg-[#111827] border border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-xs font-mono text-[#38BDF8] tabular-nums">
            ACTIVE AUTHENTICATED PRINCIPAL · {currentUser.id}
          </div>
          <div className="text-sm font-semibold text-[#F8FAFC]">
            {currentUser.name} ({currentUser.email}) · Role: <span className="font-mono text-[#16A34A]">{currentUser.role}</span> ({currentUser.roleLabel})
          </div>
          <div className="text-xs text-[#94A3B8] font-mono">
            Granted Scopes: {currentUser.permissions.join(' · ')}
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onResetDatabase}
            className="px-3.5 py-1.5 text-xs font-medium text-[#EF4444] bg-[#0B0F17] border border-[#EF4444]/40 hover:bg-[#1E293B] rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Reset Fleet Database (Admin)
          </button>
        )}
      </div>

      {/* SUB-TAB 1: SAMPLE CREDENTIALS & INTERACTIVE SIGN-IN */}
      {subTab === 'credentials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 columns: Manual Sign-In Form */}
          <form
            onSubmit={handleManualLogin}
            className="lg:col-span-4 bg-[#111827] border border-[#1E293B] p-5 space-y-4"
          >
            <div className="pb-3 border-b border-[#1E293B]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Operator Authentication
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Sign in using any sample Login ID (username or email) and password to test server-enforced RBAC.
              </p>
            </div>

            {loginFeedback && (
              <div
                className={`p-3 text-xs border font-mono ${
                  loginFeedback.type === 'ok'
                    ? 'bg-[#0B0F17] border-[#16A34A]/50 text-[#16A34A]'
                    : 'bg-[#0B0F17] border-[#EF4444]/50 text-[#EF4444]'
                }`}
              >
                {loginFeedback.text}
              </div>
            )}

            <div>
              <label htmlFor="auth-login-id" className="block text-xs text-[#94A3B8] mb-1">
                Login ID (Email or Username)
              </label>
              <input
                id="auth-login-id"
                type="text"
                required
                value={loginId}
                onChange={e => setLoginId(e.target.value)}
                placeholder="admin@kmrl.co.in or kmrl_admin"
                className="w-full px-3 py-2 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <div>
              <label htmlFor="auth-login-pwd" className="block text-xs text-[#94A3B8] mb-1">
                Password
              </label>
              <input
                id="auth-login-pwd"
                type="text"
                required
                value={loginPwd}
                onChange={e => setLoginPwd(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2 px-4 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-sm transition-colors duration-150"
            >
              {isLoggingIn ? 'Verifying Credentials...' : 'Authenticate & Issue Session Token'}
            </button>
          </form>

          {/* Right 8 columns: 5 Sample User Categories & Credentials Table */}
          <div className="lg:col-span-8 bg-[#111827] border border-[#1E293B]">
            <div className="px-5 py-3.5 border-b border-[#1E293B] flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Sample Login IDs & Passwords Across 5 KMRL User Categories
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Click &quot;Sign In as Role&quot; on any row to immediately switch your active session and test role permissions.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                    <th className="py-3 px-4">Role Category</th>
                    <th className="py-3 px-4">Operator Name</th>
                    <th className="py-3 px-4">Login ID (Username / Email)</th>
                    <th className="py-3 px-4">Sample Password</th>
                    <th className="py-3 px-4">Access Scope</th>
                    <th className="py-3 px-4 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B] text-xs">
                  {sampleCredentials.map(cred => {
                    const isCurrent = currentUser.email === cred.email;
                    return (
                      <tr
                        key={cred.id}
                        className={`hover:bg-[#161F30] transition-colors duration-150 ${
                          isCurrent ? 'bg-[#161F30]' : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-[#38BDF8]">{cred.role}</div>
                          <div className="text-[11px] text-[#94A3B8] font-sans">{cred.roleLabel}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#F8FAFC] whitespace-nowrap">
                          {cred.name}
                          <div className="text-[11px] font-normal text-[#64748B]">{cred.department}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#E2E8F0] whitespace-nowrap">
                          <div>{cred.email}</div>
                          <div className="text-[#94A3B8]">ID: {cred.username}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#16A34A] font-semibold whitespace-nowrap">
                          {cred.password}
                        </td>
                        <td className="py-3 px-4 text-[#94A3B8] max-w-xs leading-relaxed">
                          {cred.accessSummary}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {isCurrent ? (
                            <span className="text-xs font-mono text-[#16A34A] font-semibold">
                              ACTIVE SESSION
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleQuickSwitch(cred)}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-sm transition-colors duration-150"
                            >
                              Sign In as Role
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: USER DIRECTORY & ADMIN PROVISIONING */}
      {subTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 columns: Create User Form (Admin Only) */}
          <form
            onSubmit={handleAddUser}
            className="lg:col-span-4 bg-[#111827] border border-[#1E293B] p-5 space-y-4"
          >
            <div className="pb-3 border-b border-[#1E293B]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Provision New KMRL Account
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {isAdmin
                  ? 'Create a new role-scoped operator account with scrypt password hashing.'
                  : `Restricted: Only ADMIN can provision new accounts (Current: ${currentUser.role}).`}
              </p>
            </div>

            <div>
              <label htmlFor="usr-name" className="block text-xs text-[#94A3B8] mb-1">
                Full Name
              </label>
              <input
                id="usr-name"
                type="text"
                required
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="e.g., Priya Nair"
                className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="usr-username" className="block text-xs text-[#94A3B8] mb-1">
                  Username ID
                </label>
                <input
                  id="usr-username"
                  type="text"
                  required
                  value={newUsername}
                  onChange={e => setNewUsername(e.target.value)}
                  placeholder="priya_occ"
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="usr-role" className="block text-xs text-[#94A3B8] mb-1">
                  Role Category
                </label>
                <select
                  id="usr-role"
                  value={newRole}
                  onChange={e => setNewRole(e.target.value as UserRole)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="OCC_CONTROLLER">OCC_CONTROLLER</option>
                  <option value="MAINTENANCE_ENGINEER">MAINTENANCE_ENGINEER</option>
                  <option value="SAFETY_INSPECTOR">SAFETY_INSPECTOR</option>
                  <option value="COMMERCIAL_MANAGER">COMMERCIAL_MANAGER</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="usr-email" className="block text-xs text-[#94A3B8] mb-1">
                Official KMRL Email
              </label>
              <input
                id="usr-email"
                type="email"
                required
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                placeholder="priya.nair@kmrl.co.in"
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <div>
              <label htmlFor="usr-pwd" className="block text-xs text-[#94A3B8] mb-1">
                Initial Password (min 8 chars)
              </label>
              <input
                id="usr-pwd"
                type="text"
                required
                minLength={8}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="usr-dept" className="block text-xs text-[#94A3B8] mb-1">
                  Department
                </label>
                <input
                  id="usr-dept"
                  type="text"
                  value={newDept}
                  onChange={e => setNewDept(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="usr-depot" className="block text-xs text-[#94A3B8] mb-1">
                  Base Facility
                </label>
                <input
                  id="usr-depot"
                  type="text"
                  value={newDepot}
                  onChange={e => setNewDepot(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!isAdmin || isCreatingUser}
              className={`w-full py-2 px-4 text-xs font-semibold rounded-sm transition-colors duration-150 ${
                isAdmin
                  ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                  : 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
              }`}
            >
              {isCreatingUser ? 'Provisioning Account...' : 'Create User Account'}
            </button>
          </form>

          {/* Right 8 columns: Active Registered Users Directory */}
          <div className="lg:col-span-8 bg-[#111827] border border-[#1E293B]">
            <div className="px-5 py-3.5 border-b border-[#1E293B] flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Registered KMRL Operator Directory ({users.length})
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Passwords are stored exclusively as 64-byte salted scrypt hashes in server memory.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                    <th className="py-2.5 px-4">User ID</th>
                    <th className="py-2.5 px-4">Name & Email</th>
                    <th className="py-2.5 px-4">Role Category</th>
                    <th className="py-2.5 px-4">Department & Facility</th>
                    <th className="py-2.5 px-4">Last Authenticated</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Admin Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B] text-xs font-mono tabular-nums">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-[#161F30] transition-colors duration-150">
                      <td className="py-2.5 px-4 text-[#38BDF8]">{u.id}</td>
                      <td className="py-2.5 px-4 font-sans">
                        <div className="font-semibold text-[#F8FAFC]">{u.name}</div>
                        <div className="font-mono text-[#94A3B8]">{u.email} ({u.username})</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-[#E2E8F0] font-semibold">{u.role}</div>
                        <div className="font-sans text-[#64748B]">{u.roleLabel}</div>
                      </td>
                      <td className="py-2.5 px-4 font-sans text-[#CBD5E1]">
                        {u.department} · {u.depotLocation}
                      </td>
                      <td className="py-2.5 px-4 text-[#94A3B8]">{u.lastLogin}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={
                            u.status === 'Active' ? 'text-[#16A34A]' : 'text-[#EF4444] font-semibold'
                          }
                        >
                          {u.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          disabled={!isAdmin || u.id === currentUser.id}
                          onClick={() =>
                            onToggleUserStatus(
                              u.id,
                              u.status === 'Active' ? 'Suspended' : 'Active'
                            )
                          }
                          className={`px-2.5 py-1 text-xs font-sans font-medium border rounded-sm ${
                            isAdmin && u.id !== currentUser.id
                              ? 'border-[#334155] bg-[#0B0F17] text-[#F8FAFC] hover:border-[#0284C7]'
                              : 'border-[#1E293B] text-[#475569] cursor-not-allowed'
                          }`}
                        >
                          {u.status === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SECURITY AUDIT LOG */}
      {subTab === 'audit' && (
        <section aria-label="Security and access audit trail" className="bg-[#111827] border border-[#1E293B]">
          <div className="p-4 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Immutable Security & Authorization Audit Log ({auditLogs.length})
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Every login, role enforcement check, and state-changing mutation is recorded with sanitized inputs (CWE-117 protected).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onExportCSV(
                  'kmrl_security_audit_logs.csv',
                  auditLogs.map(l => ({ ...l }))
                )
              }
              className="px-3 py-1.5 text-xs font-medium text-[#E2E8F0] bg-[#0B0F17] border border-[#334155] hover:bg-[#1E293B] rounded-sm"
            >
              Export Audit Trail CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                  <th className="py-2.5 px-4">Audit ID</th>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Principal & Role</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Endpoint Resource</th>
                  <th className="py-2.5 px-4">Decision</th>
                  <th className="py-2.5 px-4">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B] text-xs font-mono tabular-nums">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-[#161F30] transition-colors duration-150">
                    <td className="py-2.5 px-4 text-[#38BDF8] whitespace-nowrap">{log.id}</td>
                    <td className="py-2.5 px-4 text-[#94A3B8] whitespace-nowrap">{log.timestamp}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="font-sans font-semibold text-[#F8FAFC]">{log.actorName}</span>{' '}
                      <span className="text-[#64748B]">({log.actorRole})</span>
                    </td>
                    <td className="py-2.5 px-4 text-[#E2E8F0] whitespace-nowrap">{log.action}</td>
                    <td className="py-2.5 px-4 text-[#94A3B8] whitespace-nowrap">{log.resource}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={
                          log.outcome === 'ALLOWED'
                            ? 'text-[#16A34A] font-semibold'
                            : 'text-[#EF4444] font-semibold'
                        }
                      >
                        {log.outcome}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-sans text-[#CBD5E1]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SUB-TAB 4: SECURITY ARCHITECTURE & DPDP ACT PRIVACY GOVERNANCE */}
      {subTab === 'governance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-[#111827] border border-[#1E293B] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              OWASP Top 10:2025 & Hardening Controls Implemented
            </h2>
            <div className="space-y-3 text-xs text-[#CBD5E1] leading-relaxed">
              <div className="p-3 bg-[#0B0F17] border border-[#1E293B]">
                <div className="font-semibold text-[#F8FAFC]">
                  01. Server-Enforced Role-Based Access Control (OWASP A01)
                </div>
                <p className="text-[#94A3B8] mt-1">
                  Every state-changing endpoint in server.ts validates the signed Bearer JWT and derives the user identity and role strictly from the cryptographic token payload, preventing client-side role spoofing or mass assignment.
                </p>
              </div>

              <div className="p-3 bg-[#0B0F17] border border-[#1E293B]">
                <div className="font-semibold text-[#F8FAFC]">
                  02. Salted Scrypt Hashing & Constant-Time Verification (OWASP A04/A07)
                </div>
                <p className="text-[#94A3B8] mt-1">
                  Operator passwords are salted with 16-byte random nonces and hashed via Node crypto.scryptSync. Credential checks use crypto.timingSafeEqual to prevent timing side-channel enumeration, paired with sliding-window rate limiting.
                </p>
              </div>

              <div className="p-3 bg-[#0B0F17] border border-[#1E293B]">
                <div className="font-semibold text-[#F8FAFC]">
                  03. Business Logic Invariants & Input Sanitization (OWASP A05/A06)
                </div>
                <p className="text-[#94A3B8] mt-1">
                  Negative maintenance hours, out-of-range branding rates, and control characters (CR/LF log injection traps) are rejected on the server. Rakes with invalid safety certificates are hardware-locked from entering revenue service.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-[#111827] border border-[#1E293B] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Terms of Operational Use & DPDP Act Privacy Notice
            </h2>
            <div className="space-y-3 text-xs text-[#CBD5E1] leading-relaxed">
              <p>
                <strong>Data Collected & Purpose:</strong> KMRL RISE processes operator name, official KMRL email address, role assignment, and timestamped dispatch actions strictly for rail safety accountability and Muttom Depot operational scheduling.
              </p>
              <p>
                <strong>Storage & Retention:</strong> Session tokens are held in volatile client memory (never written to persistent browser localStorage) and expire automatically after 8 hours. Audit logs are retained for statutory railway safety review.
              </p>
              <p>
                <strong>Digital Personal Data Protection (DPDP) Rights:</strong> Under the India DPDP Act and Rules, operators may inspect their recorded profile, export their activity ledger in CSV format, or request account suspension/erasure through the System Administrator (`admin@kmrl.co.in`).
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
