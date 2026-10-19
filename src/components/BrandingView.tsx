import React, { useState } from 'react';
import { BrandingContract, Train, UserAccount } from '../types/kmrl';

interface BrandingViewProps {
  branding: BrandingContract[];
  trains: Train[];
  currentUser: UserAccount;
  onUpdateBranding: (contractId: string, updates: Partial<BrandingContract>) => Promise<void>;
  onExportCSV: (filename: string, rows: Record<string, unknown>[]) => void;
}

export const BrandingView: React.FC<BrandingViewProps> = ({
  branding,
  trains,
  currentUser,
  onUpdateBranding,
  onExportCSV,
}) => {
  const [tierFilter, setTierFilter] = useState<'ALL' | number>('ALL');
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [editAdvertiser, setEditAdvertiser] = useState<string>('');
  const [editRevenue, setEditRevenue] = useState<number>(0);
  const [editPriority, setEditPriority] = useState<number>(1);

  const canEditBranding =
    currentUser.role === 'ADMIN' || currentUser.role === 'COMMERCIAL_MANAGER';

  const totalContractedDailyRev = branding.reduce((sum, b) => sum + b.revenuePerDay, 0);
  const activeServiceRev = branding.reduce((sum, b) => {
    const tr = trains.find(t => t.id === b.trainId);
    return tr?.status === 'SERVICE' ? sum + b.revenuePerDay : sum;
  }, 0);
  const totalDailyImpressions = branding.reduce((sum, b) => sum + b.impressionsPerRun, 0);
  const tier3Count = branding.filter(b => b.priority === 3).length;

  const filteredContracts = branding.filter(b =>
    tierFilter === 'ALL' ? true : b.priority === tierFilter
  );

  const startEditing = (c: BrandingContract) => {
    setEditingContractId(c.contractId);
    setEditAdvertiser(c.advertiser);
    setEditRevenue(c.revenuePerDay);
    setEditPriority(c.priority);
  };

  const handleSaveEdit = async (contractId: string) => {
    await onUpdateBranding(contractId, {
      advertiser: editAdvertiser.trim(),
      revenuePerDay: editRevenue,
      priority: editPriority,
    });
    setEditingContractId(null);
  };

  return (
    <div className="space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-[#94A3B8] font-mono tabular-nums mb-1">
            NON-FARE BOX REVENUE · EXTERIOR LIVERY WRAPS · SLA EXPOSURE PRIORITY
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Commercial Branding & Advertiser SLAs
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
            Manage commercial wrap agreements across all 25 rakes. Higher SLA priority tiers increase Genetic Algorithm induction rewards.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono text-[#94A3B8]">
            {canEditBranding
              ? 'Authorized: Edit SLA priority and daily rates'
              : `Read-only for ${currentUser.role} (Requires COMMERCIAL_MANAGER or ADMIN)`}
          </span>
          <button
            type="button"
            onClick={() =>
              onExportCSV(
                'kmrl_commercial_branding_contracts.csv',
                branding.map(b => ({ ...b }))
              )
            }
            className="px-4 py-2 text-xs font-medium text-[#E2E8F0] bg-[#111827] border border-[#334155] hover:bg-[#1E293B] rounded-sm whitespace-nowrap shrink-0"
          >
            Export Commercial Ledger CSV
          </button>
        </div>
      </div>

      {/* 4-Column Commercial KPI Strip */}
      <section aria-label="Commercial revenue indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#111827] border border-[#1E293B] divide-y sm:divide-y-0 sm:divide-x divide-[#1E293B]">
        <div className="p-5">
          <div className="text-xs text-[#94A3B8]">Total Contracted Fleet Revenue</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
            INR {Math.round(totalContractedDailyRev).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
            25 Active Rake Livery Contracts
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[#94A3B8]">Realized Revenue (Rakes in Service)</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#16A34A] tabular-nums">
            INR {Math.round(activeServiceRev).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
            Capture Rate: {Math.round((activeServiceRev / (totalContractedDailyRev || 1)) * 100)}% of daily maximum
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[#94A3B8]">Estimated Corridor Impressions</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
            {totalDailyImpressions.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
            Passenger visual impressions per cycle
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[#94A3B8]">Tier-3 Maximum Priority Rakes</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#38BDF8] tabular-nums">
            {tier3Count} Rakes
          </div>
          <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
            +150 GA fitness reward when inducted
          </div>
        </div>
      </section>

      {/* Contracts Ledger */}
      <section aria-label="Commercial contracts table" className="bg-[#111827] border border-[#1E293B]">
        <div className="p-4 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B0F17] border border-[#1E293B] rounded-sm">
            {[
              { id: 'ALL', label: `All Contracts (${branding.length})` },
              { id: 3, label: 'Tier 3 Critical SLA' },
              { id: 2, label: 'Tier 2 High SLA' },
              { id: 1, label: 'Tier 1 Standard SLA' },
              { id: 0, label: 'Tier 0 Baseline' },
            ].map(tab => (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => setTierFilter(tab.id as 'ALL' | number)}
                className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  tierFilter === tab.id
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                <th className="py-3 px-4">Contract ID</th>
                <th className="py-3 px-4">Rake</th>
                <th className="py-3 px-4">Live Status</th>
                <th className="py-3 px-4">Advertiser Brand</th>
                <th className="py-3 px-4">Contract Term</th>
                <th className="py-3 px-4 text-right">Impressions/Run</th>
                <th className="py-3 px-4 text-right">Daily Rate (INR)</th>
                <th className="py-3 px-4 text-right">SLA Priority</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] text-xs font-mono tabular-nums">
              {filteredContracts.map(c => {
                const tr = trains.find(t => t.id === c.trainId);
                const isEditing = editingContractId === c.contractId;
                return (
                  <tr key={c.contractId} className="hover:bg-[#161F30] transition-colors duration-150">
                    <td className="py-2.5 px-4 text-[#38BDF8]">{c.contractId}</td>
                    <td className="py-2.5 px-4 font-sans font-semibold text-[#F8FAFC]">
                      {c.trainName} ({c.trainId})
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={
                          tr?.status === 'SERVICE'
                            ? 'text-[#16A34A] font-semibold'
                            : tr?.status === 'STANDBY'
                            ? 'text-[#38BDF8]'
                            : 'text-[#F59E0B]'
                        }
                      >
                        {tr?.status ?? 'STANDBY'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-sans text-[#E2E8F0]">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label="Advertiser brand name"
                          value={editAdvertiser}
                          onChange={e => setEditAdvertiser(e.target.value)}
                          className="px-2 py-1 text-xs bg-[#0B0F17] border border-[#0284C7] text-[#F8FAFC] rounded-sm w-44"
                        />
                      ) : (
                        c.advertiser
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[#94A3B8]">
                      {c.startDate} to {c.endDate}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#CBD5E1]">
                      {c.impressionsPerRun.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#F8FAFC]">
                      {isEditing ? (
                        <input
                          type="number"
                          aria-label="Daily revenue in INR"
                          min={0}
                          max={500000}
                          value={editRevenue}
                          onChange={e => setEditRevenue(Number(e.target.value))}
                          className="px-2 py-1 text-xs font-mono bg-[#0B0F17] border border-[#0284C7] text-[#F8FAFC] rounded-sm w-28 text-right"
                        />
                      ) : (
                        c.revenuePerDay.toLocaleString('en-IN')
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {isEditing ? (
                        <select
                          aria-label="SLA Priority Tier"
                          value={editPriority}
                          onChange={e => setEditPriority(Number(e.target.value))}
                          className="px-2 py-1 text-xs font-mono bg-[#0B0F17] border border-[#0284C7] text-[#F8FAFC] rounded-sm"
                        >
                          <option value={0}>Tier 0</option>
                          <option value={1}>Tier 1</option>
                          <option value={2}>Tier 2</option>
                          <option value={3}>Tier 3</option>
                        </select>
                      ) : (
                        <span
                          className={
                            c.priority === 3
                              ? 'text-[#38BDF8] font-semibold'
                              : c.priority >= 1
                              ? 'text-[#E2E8F0]'
                              : 'text-[#64748B]'
                          }
                        >
                          Tier {c.priority}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(c.contractId)}
                            className="px-2.5 py-1 text-xs font-sans font-semibold bg-[#0284C7] text-white rounded-sm"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingContractId(null)}
                            className="px-2 py-1 text-xs font-sans text-[#94A3B8] hover:text-[#F8FAFC]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canEditBranding}
                          onClick={() => startEditing(c)}
                          className={`px-2.5 py-1 text-xs font-sans font-medium border rounded-sm transition-colors duration-150 ${
                            canEditBranding
                              ? 'border-[#334155] bg-[#0B0F17] text-[#F8FAFC] hover:border-[#0284C7]'
                              : 'border-[#1E293B] text-[#475569] cursor-not-allowed'
                          }`}
                        >
                          Edit SLA
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
