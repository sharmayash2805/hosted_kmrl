import React, { useState } from 'react';
import { Train, OptimizationResult, SimulationResult, FailureEvent } from '../types/kmrl';
import { 
  AlertTriangle, 
  Play, 
  RotateCcw, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Gauge, 
  ShieldAlert, 
  ArrowRight,
  Zap,
  Info
} from 'lucide-react';

interface WhatIfSimulatorViewProps {
  trains: Train[];
  optimizationResult: OptimizationResult | null;
  onRunSimulation: (failures: FailureEvent[], criteria: 'mileage' | 'branding') => Promise<SimulationResult | null>;
}

export const WhatIfSimulatorView: React.FC<WhatIfSimulatorViewProps> = ({
  trains,
  optimizationResult,
  onRunSimulation,
}) => {
  const [selectedTrain, setSelectedTrain] = useState<string>('PADMA');
  const [selectedTime, setSelectedTime] = useState<string>('15:00');
  const [selectedReason, setSelectedReason] = useState<string>('Braking pressure drop on coach C2 (Code BRK-08)');
  const [criteria, setCriteria] = useState<'mileage' | 'branding'>('mileage');
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Available failure scenarios
  const commonReasons = [
    'Braking pressure drop on coach C2 (Code BRK-08)',
    'Signaling beacon transponder fault at Kalamassery Station',
    'Traction inverter thermal overload threshold reached',
    'Pantograph contact strip wear alert triggered',
    'Cabin HVAC primary refrigerant compressor stall',
    'Door interlocking limit switch failure on platform side',
  ];

  const handleSimulate = async () => {
    setIsSimulating(true);
    const failures: FailureEvent[] = [
      {
        trainName: selectedTrain,
        time: selectedTime,
        reason: selectedReason,
      }
    ];

    const result = await onRunSimulation(failures, criteria);
    if (result) {
      setSimulationResult(result);
    }
    setIsSimulating(false);
  };

  const handleReset = () => {
    setSimulationResult(null);
  };

  const activeCandidates = optimizationResult?.timetable[0]?.activeTrains || trains.map(t => t.name).slice(0, 16);
  const standbyCandidates = optimizationResult?.timetable[0]?.standbyTrains || trains.map(t => t.name).slice(16, 21);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
        <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4" />
          <span>Operational Resilience &amp; Disruption Sandbox</span>
        </div>
        <h1 className="text-2xl font-extrabold text-white">
          "What-If" Fleet Failure &amp; Standby Replacement Simulator
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-3xl">
          Simulate spontaneous mainline breakdown scenarios (door failure, traction fault, signaling beacon dropout) during live revenue operations. The engine evaluates standby units staged at Muttom Depot and dispatches the optimal replacement according to either{' '}
          <strong className="text-teal-400">Mileage Wear Balancing</strong> or{' '}
          <strong className="text-cyan-400">Branding Contract Revenue Maximization</strong>.
        </p>
      </div>

      {/* Simulator Inputs & Strategy Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Incident Configuration Form */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h2 className="font-bold text-white text-sm flex items-center gap-2 border-b border-slate-800 pb-3">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Step 1: Inject Mainline Failure Scenario</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Failed Train Selection */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">
                Target Active Train to Fail:
              </label>
              <select
                value={selectedTrain}
                onChange={e => setSelectedTrain(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-cyan-300 font-semibold rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-400 text-xs"
              >
                {activeCandidates.map(name => {
                  const tr = trains.find(t => t.name === name);
                  return (
                    <option key={name} value={name}>
                      🚆 {name} ({tr?.id || 'Train'} &bull; {(tr?.totalMileage ?? 0) / 1000}k km &bull; {tr?.brandingAdvertiser})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Failure Time Slot */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">
                Failure Time Slot:
              </label>
              <select
                value={selectedTime}
                onChange={e => setSelectedTime(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-amber-300 font-semibold rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-400 text-xs"
              >
                {[
                  "08:00", "09:00", "10:00", "11:00", "12:00", "13:00",
                  "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"
                ].map(t => (
                  <option key={t} value={t}>
                    ⏰ {t} IST (Revenue Peak / Mid-day)
                  </option>
                ))}
              </select>
            </div>

            {/* Incident Reason */}
            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5">
                Defect Diagnosis / Incident Reason:
              </label>
              <select
                value={selectedReason}
                onChange={e => setSelectedReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-400 text-xs mb-2"
              >
                {commonReasons.map((r, i) => (
                  <option key={i} value={r}>{r}</option>
                ))}
              </select>
              <input
                type="text"
                value={selectedReason}
                onChange={e => setSelectedReason(e.target.value)}
                placeholder="Or type custom maintenance anomaly..."
                className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Replacement Strategy Selection */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Step 2: Choose Automated Standby Dispatch Criteria
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option A: Mileage */}
              <div
                onClick={() => setCriteria('mileage')}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  criteria === 'mileage'
                    ? 'bg-teal-950/40 border-teal-500 shadow-md ring-1 ring-teal-500/50'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-teal-400" />
                    <span className="font-bold text-white text-xs">Mileage Equalization</span>
                  </div>
                  <input
                    type="radio"
                    name="criteria"
                    checked={criteria === 'mileage'}
                    onChange={() => setCriteria('mileage')}
                    className="accent-teal-400"
                  />
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Selects the standby train with the lowest total kilometers to prevent uneven component wear across the fleet.
                </p>
              </div>

              {/* Option B: Branding */}
              <div
                onClick={() => setCriteria('branding')}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  criteria === 'branding'
                    ? 'bg-cyan-950/40 border-cyan-500 shadow-md ring-1 ring-cyan-500/50'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-cyan-400" />
                    <span className="font-bold text-white text-xs">Branding Revenue Max</span>
                  </div>
                  <input
                    type="radio"
                    name="criteria"
                    checked={criteria === 'branding'}
                    onChange={() => setCriteria('branding')}
                    className="accent-cyan-400"
                  />
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Selects the standby train with the highest advertising contract value and impressions priority to protect revenue SLAs.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            {simulationResult && (
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Sandbox
              </button>
            )}

            <button
              onClick={handleSimulate}
              disabled={isSimulating}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold shadow-lg transition ${
                isSimulating
                  ? 'bg-amber-800 text-amber-200 cursor-not-allowed opacity-80'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/25 font-extrabold'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isSimulating ? 'Evaluating Standby Pool...' : 'Simulate Fleet Disruption'}</span>
            </button>
          </div>
        </div>

        {/* Right Col: Standby Pool Health & Readies */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <h3 className="font-bold text-white text-sm flex items-center justify-between border-b border-slate-800 pb-3">
            <span>Muttom Standby Staging Pool</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {standbyCandidates.length} Stabled
            </span>
          </h3>

          <p className="text-xs text-slate-400">
            Standby train sets kept energized at Muttom Depot tracks S-1 through S-8, ready for mainline line-insertion within 4 minutes.
          </p>

          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {standbyCandidates.map(name => {
              const tr = trains.find(t => t.name === name);
              return (
                <div
                  key={name}
                  className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1 hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">⏱️ {name}</span>
                    <span className="font-mono text-cyan-400 font-semibold text-[10px]">
                      {tr?.id || 'Train'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Cumulative Mileage:</span>
                    <span className="font-mono text-slate-200">
                      {tr ? (tr.totalMileage / 1000).toFixed(0) : 250}k km
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Branding SLA:</span>
                    <span className="text-cyan-300 font-medium">
                      ₹{tr?.brandingRevenuePerDay.toLocaleString() ?? '10,000'}/day (Priority {tr?.brandingPriority})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Simulation Results & Incident Dispatch Log */}
      {simulationResult && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-amber-500/40 shadow-2xl space-y-5 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Simulation Complete &bull; Mainline Continuity Preserved</span>
              </div>
              <h2 className="text-lg font-bold text-white">
                Incident Dispatch &amp; Replacement Audit Log
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-slate-400">Computed: {simulationResult.timestamp}</span>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-cyan-300 border border-slate-700 font-semibold">
                Strategy: {simulationResult.criteriaUsed.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Replacement Log Items */}
          <div className="space-y-3">
            {simulationResult.replacementLog.map((log, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {log.time} IST
                    </span>
                    <span className="font-bold text-rose-400 line-through">
                      🚆 {log.failedTrain} (Withdrawn)
                    </span>
                    <ArrowRight className="w-4 h-4 text-cyan-400" />
                    <span className="font-bold text-emerald-400">
                      🚆 {log.replacementTrain} (Inducted into Service)
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Criteria: {log.criteriaUsed === 'mileage' ? 'Lowest Mileage Unit' : 'Highest Commercial Yield'}
                  </span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed pt-1">
                  <strong>OCC Dispatch Action:</strong> {log.reason}
                </p>
              </div>
            ))}
          </div>

          {/* Timetable Comparison Preview */}
          <div className="pt-2">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              Post-Disruption Timetable State (Starting from {selectedTime} IST):
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Time Slot</th>
                    <th className="px-4 py-2.5 font-semibold">Active Fleet</th>
                    <th className="px-4 py-2.5 font-semibold">Mainline Active Trains</th>
                    <th className="px-4 py-2.5 font-semibold">Updated Standby Pool</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {simulationResult.updatedTimetable
                    .filter(s => s.time >= selectedTime)
                    .slice(0, 6)
                    .map((slot) => (
                      <tr key={slot.time} className="hover:bg-slate-800/30">
                        <td className="px-4 py-2.5 font-mono font-bold text-cyan-300 whitespace-nowrap">
                          {slot.time} IST
                        </td>
                        <td className="px-4 py-2.5 font-mono text-emerald-400 font-bold whitespace-nowrap">
                          {slot.activeTrains.length} Trains
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {slot.activeTrains.map(t => (
                              <span
                                key={t}
                                className={`px-1.5 py-0.5 rounded text-[10px] ${
                                  simulationResult.replacementLog.some(l => l.replacementTrain === t)
                                    ? 'bg-emerald-500 text-slate-950 font-bold animate-pulse'
                                    : 'bg-slate-800 text-slate-200'
                                }`}
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {slot.standbyTrains.map(t => (
                              <span key={t} className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 text-[10px] border border-amber-900/40">
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
