import React, { useState } from 'react';
import {
  Train,
  OptimizationResult,
  SimulationResult,
  FailureEvent,
  UserAccount,
} from '../types/kmrl';
import { GAConfig } from '../services/optimizationEngine';

interface OptimizerViewProps {
  trains: Train[];
  optimizationResult: OptimizationResult | null;
  simulationResult: SimulationResult | null;
  currentUser: UserAccount;
  isOptimizing: boolean;
  isSimulating: boolean;
  onRunOptimize: (config: GAConfig) => Promise<void>;
  onRunSimulate: (failures: FailureEvent[], criteria: 'mileage' | 'branding') => Promise<void>;
  onExportCSV: (filename: string, rows: Record<string, unknown>[]) => void;
}

export const OptimizerView: React.FC<OptimizerViewProps> = ({
  trains,
  optimizationResult,
  simulationResult,
  currentUser,
  isOptimizing,
  isSimulating,
  onRunOptimize,
  onRunSimulate,
  onExportCSV,
}) => {
  const [subView, setSubView] = useState<'plan' | 'timetable' | 'simulator'>('plan');

  // GA Hyperparameters
  const [popSize, setPopSize] = useState<number>(150);
  const [generations, setGenerations] = useState<number>(60);
  const [minService, setMinService] = useState<number>(15);
  const [maxCleaning, setMaxCleaning] = useState<number>(5);
  const [crossoverRate, setCrossoverRate] = useState<number>(0.7);
  const [mutationRate, setMutationRate] = useState<number>(0.2);

  // Simulator State
  const [failures, setFailures] = useState<FailureEvent[]>([
    { trainName: 'TAPTI', time: '09:00', reason: 'Door interlock sensor fault at Edappally station' },
    { trainName: 'VAIGAI', time: '14:00', reason: 'HVAC compressor thermal trip at Kaloor' },
  ]);
  const [newFailTrain, setNewFailTrain] = useState<string>('KRISHNA');
  const [newFailTime, setNewFailTime] = useState<string>('10:00');
  const [newFailReason, setNewFailReason] = useState<string>('Pantograph air pressure drop');
  const [simCriteria, setSimCriteria] = useState<'mileage' | 'branding'>('mileage');
  const [nlPrompt, setNlPrompt] = useState<string>('');

  const canOptimize = currentUser.role === 'ADMIN' || currentUser.role === 'OCC_CONTROLLER';
  const canSimulate =
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'OCC_CONTROLLER' ||
    currentUser.role === 'COMMERCIAL_MANAGER';

  const timeSlots = [
    '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
    '12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
    '18:00', '19:00', '20:00', '21:00', '22:00',
  ];

  const handleExecuteGA = async (e: React.FormEvent) => {
    e.preventDefault();
    await onRunOptimize({
      populationSize: popSize,
      generations,
      minServiceTrains: minService,
      maxCleaningSlots: maxCleaning,
      crossoverRate,
      mutationRate,
    });
  };

  const handleAddFailure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFailTrain || !newFailTime) return;
    setFailures(prev => [
      ...prev,
      {
        trainName: newFailTrain,
        time: newFailTime,
        reason: newFailReason.trim() || `Scheduled disruption test at ${newFailTime}`,
      },
    ]);
    setNewFailReason('');
  };

  const handleRemoveFailure = (idx: number) => {
    setFailures(prev => prev.filter((_, i) => i !== idx));
  };

  const handleParseNaturalLanguageScenario = async () => {
    const text = nlPrompt.trim();
    if (!text) return;
    const upper = text.toUpperCase();
    const detectedCriteria: 'mileage' | 'branding' =
      upper.includes('BRAND') || upper.includes('REVENUE') || upper.includes('SLA')
        ? 'branding'
        : 'mileage';
    setSimCriteria(detectedCriteria);

    const timeMatch = text.match(/\b([01]?\d|2[0-2]):00\b/);
    const slotTime = timeMatch ? timeMatch[0].padStart(5, '0') : '10:00';

    const matchedTrains = trains.filter(
      t => upper.includes(t.name.toUpperCase()) || upper.includes(t.id.toUpperCase())
    );

    const nextFailures: FailureEvent[] =
      matchedTrains.length > 0
        ? matchedTrains.map(t => ({
            trainName: t.name,
            time: slotTime,
            reason: `Operator scenario: ${text}`,
          }))
        : [
            {
              trainName: 'TAPTI',
              time: slotTime,
              reason: `Operator scenario: ${text}`,
            },
          ];

    setFailures(nextFailures);
    await onRunSimulate(nextFailures, detectedCriteria);
  };

  const handleExportSchedule = () => {
    if (!optimizationResult) return;
    const rows = optimizationResult.bestPlan.map(p => ({
      TrainID: p.trainId,
      TrainName: p.trainName,
      AssignedAction: p.action,
      FitnessValid: p.fitnessValid ? 'PASS' : 'FAIL',
      JobCardStatus: p.jobCardStatus,
      BrandingPriorityTier: p.brandingPriority,
      CurrentMileageKm: p.currentMileage,
    }));
    onExportCSV('kmrl_ga_optimized_schedule.csv', rows);
  };

  const activeTimetable =
    subView === 'simulator' && simulationResult
      ? simulationResult.updatedTimetable
      : optimizationResult?.timetable || [];

  return (
    <div className="space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-[#94A3B8] font-mono tabular-nums mb-1">
            MULTI-OBJECTIVE EVOLUTIONARY SOLVER · STANDBY RECOVERY ENGINE
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Schedule Optimizer & Disruption Simulator
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
            Genetic algorithm fleet allocation balancing safety certificates, open job cards, branding SLAs, and bogie mileage equalization.
          </p>
        </div>

        {/* Sub-view Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111827] border border-[#1E293B] rounded-sm shrink-0">
          <button
            type="button"
            onClick={() => setSubView('plan')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subView === 'plan'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            01. GA Induction Plan
          </button>
          <button
            type="button"
            onClick={() => setSubView('timetable')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subView === 'timetable'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            02. Hourly Timetable (06:00-22:00)
          </button>
          <button
            type="button"
            onClick={() => setSubView('simulator')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
              subView === 'simulator'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            03. What-If Disruption Simulator
          </button>
        </div>
      </div>

      {/* Constraint Compliance Summary Strip */}
      {optimizationResult && (
        <section aria-label="Optimization constraint verification" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#111827] border border-[#1E293B] divide-y sm:divide-y-0 sm:divide-x divide-[#1E293B]">
          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">Composite Fitness Score</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
              {optimizationResult.score}
            </div>
            <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
              Service: {optimizationResult.serviceCount} · Standby: {optimizationResult.standbyCount} · Maint: {optimizationResult.maintenanceCount}
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">Safety Certificate Interlock</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
              <span
                className={
                  optimizationResult.constraintsComplied.allFitnessValidInService
                    ? 'text-[#16A34A]'
                    : 'text-[#EF4444]'
                }
              >
                {optimizationResult.constraintsComplied.allFitnessValidInService
                  ? 'PASS · 100% CERTIFIED'
                  : 'VIOLATION DETECTED'}
              </span>
            </div>
            <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
              Zero unfit rakes in revenue service
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">Job Card & Depot Bay Cap</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
              <span
                className={
                  optimizationResult.constraintsComplied.allJobCardsCompletedInService &&
                  optimizationResult.constraintsComplied.cleaningSlotsWithinLimit
                    ? 'text-[#16A34A]'
                    : 'text-[#F59E0B]'
                }
              >
                {optimizationResult.constraintsComplied.allJobCardsCompletedInService
                  ? 'PASS · CLEAR FOR DISPATCH'
                  : 'PENDING WORK ORDERS'}
              </span>
            </div>
            <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
              Depot Cleaning Cap: {optimizationResult.maintenanceCount} / {maxCleaning} bays
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">Projected Commercial Revenue</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
              INR {Math.round(optimizationResult.constraintsComplied.totalDailyBrandingRevenue).toLocaleString('en-IN')}
            </div>
            <div className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
              Mileage Variance Index: {optimizationResult.constraintsComplied.mileageVarianceScore}
            </div>
          </div>
        </section>
      )}

      {/* SUB-VIEW 1: GA INDUCTION PLAN & HYPERPARAMETERS */}
      {subView === 'plan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 columns: GA Configuration Form */}
          <form
            onSubmit={handleExecuteGA}
            className="lg:col-span-4 bg-[#111827] border border-[#1E293B] p-5 space-y-4"
          >
            <div className="pb-3 border-b border-[#1E293B]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Genetic Algorithm Parameters
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Configure tournament selection, uniform crossover, and constraint penalty weights.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ga-pop-size" className="block text-xs text-[#94A3B8] mb-1">
                  Population Size
                </label>
                <input
                  id="ga-pop-size"
                  type="number"
                  min={20}
                  max={500}
                  value={popSize}
                  onChange={e => setPopSize(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="ga-generations" className="block text-xs text-[#94A3B8] mb-1">
                  Generations
                </label>
                <input
                  id="ga-generations"
                  type="number"
                  min={10}
                  max={250}
                  value={generations}
                  onChange={e => setGenerations(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="ga-min-service" className="block text-xs text-[#94A3B8] mb-1">
                  Min Service Rakes
                </label>
                <input
                  id="ga-min-service"
                  type="number"
                  min={8}
                  max={22}
                  value={minService}
                  onChange={e => setMinService(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="ga-max-cleaning" className="block text-xs text-[#94A3B8] mb-1">
                  Max Depot Maint Bays
                </label>
                <input
                  id="ga-max-cleaning"
                  type="number"
                  min={2}
                  max={10}
                  value={maxCleaning}
                  onChange={e => setMaxCleaning(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="ga-crossover" className="block text-xs text-[#94A3B8] mb-1">
                  Crossover Rate (0.1-0.95)
                </label>
                <input
                  id="ga-crossover"
                  type="number"
                  step="0.05"
                  min={0.1}
                  max={0.95}
                  value={crossoverRate}
                  onChange={e => setCrossoverRate(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>

              <div>
                <label htmlFor="ga-mutation" className="block text-xs text-[#94A3B8] mb-1">
                  Mutation Rate (0.01-0.8)
                </label>
                <input
                  id="ga-mutation"
                  type="number"
                  step="0.05"
                  min={0.01}
                  max={0.8}
                  value={mutationRate}
                  onChange={e => setMutationRate(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="submit"
                disabled={isOptimizing || !canOptimize}
                className={`w-full py-2 px-4 text-xs font-semibold rounded-sm transition-colors duration-150 ${
                  canOptimize
                    ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                    : 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
                }`}
              >
                {isOptimizing ? 'Running Evolutionary Solver...' : 'Execute Genetic Optimization'}
              </button>
              <button
                type="button"
                onClick={handleExportSchedule}
                className="w-full py-2 px-4 text-xs font-medium text-[#E2E8F0] bg-[#0B0F17] border border-[#334155] hover:bg-[#1E293B] rounded-sm transition-colors duration-150"
              >
                Download Optimized Plan CSV
              </button>
            </div>

            {/* Generation Convergence Table */}
            {optimizationResult && optimizationResult.fitnessProgression.length > 0 && (
              <div className="pt-4 border-t border-[#1E293B]">
                <div className="text-xs font-medium text-[#94A3B8] mb-2">
                  Evolutionary Convergence Log (Sampled Generations)
                </div>
                <div className="max-h-48 overflow-y-auto border border-[#1E293B] bg-[#0B0F17]">
                  <table className="w-full text-left text-xs font-mono tabular-nums">
                    <thead>
                      <tr className="border-b border-[#1E293B] text-[#64748B]">
                        <th className="py-1.5 px-3">Gen</th>
                        <th className="py-1.5 px-3 text-right">Best Score</th>
                        <th className="py-1.5 px-3 text-right">Pop Mean</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E293B]">
                      {optimizationResult.fitnessProgression
                        .filter((_, idx, arr) => idx % 5 === 0 || idx === arr.length - 1)
                        .map(row => (
                          <tr key={row.generation}>
                            <td className="py-1.5 px-3 text-[#94A3B8]">#{row.generation}</td>
                            <td className="py-1.5 px-3 text-right text-[#16A34A]">{row.bestScore}</td>
                            <td className="py-1.5 px-3 text-right text-[#CBD5E1]">{row.avgScore}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </form>

          {/* Right 8 columns: 25-Train Best Chromosome Assignment Table */}
          <div className="lg:col-span-8 bg-[#111827] border border-[#1E293B]">
            <div className="px-5 py-3.5 border-b border-[#1E293B] flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Optimal 25-Train Chromosome Allocation
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Each rake is assigned to SERVICE, STANDBY, or MAINTENANCE based on multi-constraint fitness evaluation.
                </p>
              </div>
              <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
                Executed at {optimizationResult?.executedAt ?? '06:00'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                    <th className="py-2.5 px-4">Train ID</th>
                    <th className="py-2.5 px-4">Rake Name</th>
                    <th className="py-2.5 px-4">GA Assignment</th>
                    <th className="py-2.5 px-4">Fitness Cert</th>
                    <th className="py-2.5 px-4">Job Card</th>
                    <th className="py-2.5 px-4 text-right">SLA Tier</th>
                    <th className="py-2.5 px-4 text-right">Current Mileage</th>
                    <th className="py-2.5 px-4">Decision Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B] text-xs">
                  {(optimizationResult?.bestPlan || []).map(item => {
                    let rationale = 'Optimal revenue deployment';
                    if (!item.fitnessValid) {
                      rationale = 'Safety hold: invalid fitness certificate';
                    } else if (item.jobCardStatus !== 'COMPLETED') {
                      rationale = `Depot hold: job card ${item.jobCardStatus}`;
                    } else if (item.action === 'STANDBY') {
                      rationale = 'Standby reserve for peak rotation & mileage balance';
                    } else if (item.brandingPriority >= 2) {
                      rationale = `High SLA priority (Tier ${item.brandingPriority}) revenue induction`;
                    }

                    return (
                      <tr key={item.trainId} className="hover:bg-[#161F30] transition-colors duration-150">
                        <td className="py-2.5 px-4 font-mono tabular-nums text-[#38BDF8]">
                          {item.trainId}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-[#F8FAFC]">{item.trainName}</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums font-semibold">
                          <span
                            className={
                              item.action === 'SERVICE'
                                ? 'text-[#16A34A]'
                                : item.action === 'STANDBY'
                                ? 'text-[#38BDF8]'
                                : 'text-[#F59E0B]'
                            }
                          >
                            {item.action}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          <span className={item.fitnessValid ? 'text-[#16A34A]' : 'text-[#EF4444]'}>
                            {item.fitnessValid ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-[#CBD5E1]">
                          {item.jobCardStatus}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                          Tier {item.brandingPriority}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#F8FAFC]">
                          {item.currentMileage.toLocaleString('en-IN')} km
                        </td>
                        <td className="py-2.5 px-4 text-[#94A3B8]">{rationale}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: HOURLY DISPATCH TIMETABLE (06:00 - 22:00) */}
      {subView === 'timetable' && (
        <section aria-label="Hourly dispatch timetable" className="bg-[#111827] border border-[#1E293B]">
          <div className="px-5 py-4 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Hourly Revenue & Standby Dispatch Matrix (06:00 to 22:00 IST)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Active rakes accumulate 45 km/hour. Every 4 hours, rakes exceeding 200 km daily run rotate with fresh standby rakes.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1E293B] bg-[#0B0F17] text-[11px] font-mono text-[#94A3B8] uppercase">
                  <th className="py-3 px-4 w-28">Time Slot</th>
                  <th className="py-3 px-4 w-28 text-right">Active Count</th>
                  <th className="py-3 px-4">Active Revenue Rakes (Aluva - Thrippunithura Line 1)</th>
                  <th className="py-3 px-4 w-72">Muttom Standby Pool</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B] text-xs font-mono tabular-nums">
                {activeTimetable.map(slot => (
                  <tr key={slot.time} className="hover:bg-[#161F30] transition-colors duration-150">
                    <td className="py-3 px-4 font-semibold text-[#38BDF8] whitespace-nowrap">
                      {slot.time} IST
                    </td>
                    <td className="py-3 px-4 text-right text-[#16A34A] font-semibold whitespace-nowrap">
                      {slot.activeTrains.length} Rakes
                    </td>
                    <td className="py-3 px-4 text-[#E2E8F0] leading-relaxed">
                      {slot.activeTrains.join(' · ')}
                    </td>
                    <td className="py-3 px-4 text-[#94A3B8] leading-relaxed">
                      {slot.standbyTrains.length > 0 ? slot.standbyTrains.join(' · ') : 'None Available'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SUB-VIEW 3: WHAT-IF DISRUPTION SIMULATOR */}
      {subView === 'simulator' && (
        <div className="space-y-6">
          {/* Natural Language Scenario Bar */}
          <div className="bg-[#111827] border border-[#1E293B] p-5">
            <label htmlFor="nl-scenario-input" className="block text-xs font-semibold text-[#F8FAFC] mb-1">
              Natural Language Disruption Command
            </label>
            <p className="text-xs text-[#94A3B8] mb-3">
              Enter a plain-English operational failure scenario (for example: &quot;Pull TAPTI and VAIGAI at 11:00 and replace using branding priority&quot;).
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="nl-scenario-input"
                type="text"
                value={nlPrompt}
                onChange={e => setNlPrompt(e.target.value)}
                placeholder="e.g., Hold KRISHNA at 10:00 due to brake fault and optimize standby for mileage..."
                className="flex-1 px-3.5 py-2 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] placeholder-[#64748B] rounded-sm"
              />
              <button
                type="button"
                disabled={!canSimulate || isSimulating}
                onClick={handleParseNaturalLanguageScenario}
                className={`px-4 py-2 text-xs font-semibold rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  canSimulate
                    ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                    : 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
                }`}
              >
                Parse & Simulate Scenario
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 columns: Structured Disruption Builder */}
            <div className="lg:col-span-5 bg-[#111827] border border-[#1E293B] p-5 space-y-5">
              <div className="pb-3 border-b border-[#1E293B]">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Disruption Event Queue & Policy
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Configure line failures and select the standby replacement objective.
                </p>
              </div>

              {/* Standby Replacement Criteria Selector */}
              <div>
                <div className="text-xs text-[#94A3B8] mb-2">Standby Selection Objective</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimCriteria('mileage')}
                    className={`p-3 text-left border rounded-sm transition-colors duration-150 ${
                      simCriteria === 'mileage'
                        ? 'bg-[#0B0F17] border-[#0284C7] text-[#F8FAFC]'
                        : 'bg-[#0B0F17] border-[#1E293B] text-[#94A3B8]'
                    }`}
                  >
                    <div className="text-xs font-semibold">Mileage Equalization</div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      Inducts standby train with lowest cumulative km
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimCriteria('branding')}
                    className={`p-3 text-left border rounded-sm transition-colors duration-150 ${
                      simCriteria === 'branding'
                        ? 'bg-[#0B0F17] border-[#0284C7] text-[#F8FAFC]'
                        : 'bg-[#0B0F17] border-[#1E293B] text-[#94A3B8]'
                    }`}
                  >
                    <div className="text-xs font-semibold">Commercial SLA Priority</div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      Inducts standby train with highest daily SLA revenue
                    </div>
                  </button>
                </div>
              </div>

              {/* Add Failure Form */}
              <form onSubmit={handleAddFailure} className="space-y-3 pt-2 border-t border-[#1E293B]">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sim-train-select" className="block text-xs text-[#94A3B8] mb-1">
                      Affected Rake
                    </label>
                    <select
                      id="sim-train-select"
                      value={newFailTrain}
                      onChange={e => setNewFailTrain(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                    >
                      {trains.map(t => (
                        <option key={t.id} value={t.name}>
                          {t.name} ({t.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="sim-time-select" className="block text-xs text-[#94A3B8] mb-1">
                      Failure Hour
                    </label>
                    <select
                      id="sim-time-select"
                      value={newFailTime}
                      onChange={e => setNewFailTime(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                    >
                      {timeSlots.map(slot => (
                        <option key={slot} value={slot}>
                          {slot} IST
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="sim-reason-input" className="block text-xs text-[#94A3B8] mb-1">
                    Failure Cause / Fault Code
                  </label>
                  <input
                    id="sim-reason-input"
                    type="text"
                    value={newFailReason}
                    onChange={e => setNewFailReason(e.target.value)}
                    placeholder="e.g., Traction inverter fault at M.G. Road"
                    className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-[#334155] text-[#F8FAFC] rounded-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-1.5 px-3 text-xs font-medium text-[#E2E8F0] bg-[#0B0F17] border border-[#334155] hover:bg-[#1E293B] rounded-sm transition-colors duration-150"
                >
                  Add Event to Queue
                </button>
              </form>

              {/* Queued Failures List */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#94A3B8]">
                  Queued Disruption Events ({failures.length})
                </div>
                {failures.length === 0 ? (
                  <div className="p-3 text-xs text-[#64748B] bg-[#0B0F17] border border-[#1E293B]">
                    No disruption events queued. Add a train failure above.
                  </div>
                ) : (
                  <div className="divide-y divide-[#1E293B] border border-[#1E293B] bg-[#0B0F17]">
                    {failures.map((f, idx) => (
                      <div key={`${f.trainName}-${f.time}-${idx}`} className="p-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-mono font-semibold text-[#F8FAFC]">
                            {f.trainName} · {f.time} IST
                          </div>
                          <div className="text-[#94A3B8]">{f.reason}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFailure(idx)}
                          className="px-2 py-1 text-xs text-[#EF4444] hover:underline shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={isSimulating || !canSimulate}
                onClick={() => onRunSimulate(failures, simCriteria)}
                className={`w-full py-2.5 px-4 text-xs font-semibold rounded-sm transition-colors duration-150 ${
                  canSimulate
                    ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                    : 'bg-[#1E293B] text-[#64748B] cursor-not-allowed'
                }`}
              >
                {isSimulating ? 'Simulating Standby Recovery...' : 'Run Standby Replacement Simulation'}
              </button>
            </div>

            {/* Right 7 columns: Simulation Replacement Log & Updated Timetable */}
            <div className="lg:col-span-7 bg-[#111827] border border-[#1E293B] p-5 space-y-5">
              <div className="pb-3 border-b border-[#1E293B] flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Automated Standby Induction Audit Log
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Shows step-by-step standby rake substitutions and headways preserved.
                  </p>
                </div>
                {simulationResult && (
                  <span className="text-xs font-mono text-[#16A34A] tabular-nums">
                    Active Fleet Preserved: {simulationResult.maintainedServiceCount} / {simulationResult.originalActiveCount}
                  </span>
                )}
              </div>

              {!simulationResult ? (
                <div className="p-8 text-center text-sm text-[#94A3B8] bg-[#0B0F17] border border-[#1E293B]">
                  Click &quot;Run Standby Replacement Simulation&quot; to evaluate how Muttom Depot standby rakes recover line disruptions.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="divide-y divide-[#1E293B] border border-[#1E293B] bg-[#0B0F17]">
                    {simulationResult.replacementLog.length === 0 ? (
                      <div className="p-4 text-xs text-[#94A3B8]">
                        None of the specified trains were in active revenue service at the target failure hours.
                      </div>
                    ) : (
                      simulationResult.replacementLog.map((item, i) => (
                        <div key={i} className="p-4 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                            <span className="text-[#F59E0B] font-semibold">
                              DISRUPTION AT {item.time} IST · FAILED: {item.failedTrain}
                            </span>
                            <span className="text-[#16A34A] font-semibold">
                              INDUCTED STANDBY: {item.replacementTrain}
                            </span>
                          </div>
                          <p className="text-xs text-[#CBD5E1]">{item.reason}</p>
                          <div className="text-[11px] font-mono text-[#64748B]">
                            Selection Policy: {item.criteriaUsed.toUpperCase()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#94A3B8] uppercase font-mono mb-2">
                      Post-Disruption Timetable Snapshot
                    </h3>
                    <div className="max-h-72 overflow-y-auto border border-[#1E293B] bg-[#0B0F17]">
                      <table className="w-full text-left text-xs font-mono tabular-nums">
                        <thead>
                          <tr className="border-b border-[#1E293B] text-[#64748B]">
                            <th className="py-2 px-3">Slot</th>
                            <th className="py-2 px-3">Active Rakes</th>
                            <th className="py-2 px-3">Remaining Standby</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1E293B]">
                          {simulationResult.updatedTimetable.map(row => (
                            <tr key={row.time}>
                              <td className="py-2 px-3 text-[#38BDF8] whitespace-nowrap">{row.time}</td>
                              <td className="py-2 px-3 text-[#E2E8F0]">{row.activeTrains.join(' · ')}</td>
                              <td className="py-2 px-3 text-[#94A3B8]">{row.standbyTrains.join(' · ') || 'Depleted'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
