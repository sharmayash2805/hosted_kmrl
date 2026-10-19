import React from 'react';
import { Train, FitnessCertificate, JobCard, BrandingContract, MileageRecord } from '../types/kmrl';
import { 
  X, 
  CheckCircle2, 
  XCircle, 
  Wrench, 
  IndianRupee, 
  Gauge, 
  ShieldCheck, 
  MapPin, 
  Info,
  Calendar,
  Layers
} from 'lucide-react';

interface TrainDetailModalProps {
  train: Train | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: 'SERVICE' | 'STANDBY' | 'MAINTENANCE') => void;
  fitnessCertificates: FitnessCertificate[];
  jobCards: JobCard[];
  branding: BrandingContract[];
  mileage: MileageRecord[];
}

export const TrainDetailModal: React.FC<TrainDetailModalProps> = ({
  train,
  onClose,
  onUpdateStatus,
  fitnessCertificates,
  jobCards,
  branding,
  mileage,
}) => {
  if (!train) return null;

  const cert = fitnessCertificates.find(c => c.trainId === train.id);
  const card = jobCards.find(j => j.trainId === train.id);
  const brand = branding.find(b => b.trainId === train.id);
  const mile = mileage.find(m => m.trainId === train.id);

  const isService = train.status === 'SERVICE';
  const isStandby = train.status === 'STANDBY';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-cyan-400 text-xs font-bold">{train.id}</span>
              <span className="text-slate-500">&bull;</span>
              <span className="text-xs text-slate-400">Alstom Metropolis 3-Car EMU Rake</span>
            </div>
            <h2 className="text-2xl font-black text-white tracking-wide mt-0.5">
              🚆 {train.name}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className={`px-2.5 py-1 rounded text-xs font-extrabold border uppercase tracking-wider ${
              isService
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : isStandby
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            }`}>
              {train.status}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Action State Switcher */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-slate-300">Set Operational State:</span>
          <div className="flex gap-2">
            <button
              onClick={() => onUpdateStatus(train.id, 'SERVICE')}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                train.status === 'SERVICE'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'bg-slate-800 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              Revenue Service
            </button>
            <button
              onClick={() => onUpdateStatus(train.id, 'STANDBY')}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                train.status === 'STANDBY'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-800 text-amber-400 hover:bg-amber-500/20'
              }`}
            >
              Muttom Standby
            </button>
            <button
              onClick={() => onUpdateStatus(train.id, 'MAINTENANCE')}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                train.status === 'MAINTENANCE'
                  ? 'bg-rose-500 text-slate-950 shadow-md'
                  : 'bg-slate-800 text-rose-400 hover:bg-rose-500/20'
              }`}
            >
              Depot Maintenance
            </button>
          </div>
        </div>

        {/* 4 Quadrants: Safety, Maintenance, Branding, Mileage */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {/* Quadrant 1: Safety Fitness */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
            <h4 className="font-bold text-white flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                Safety Clearance
              </span>
              {train.fitnessValid ? (
                <span className="text-emerald-400 text-[10px] font-bold">100% Valid</span>
              ) : (
                <span className="text-rose-400 text-[10px] font-bold">Defect Logged</span>
              )}
            </h4>

            <div className="space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span>Certificate:</span>
                <span className="font-mono text-cyan-300">{cert?.certificateId || 'CERT-N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span>Braking System:</span>
                <span className={cert?.braking === 'Pass' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  {cert?.braking || 'Pass'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Signaling ATP:</span>
                <span className={cert?.signaling === 'Pass' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  {cert?.signaling || 'Pass'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Structural Integrity:</span>
                <span className={cert?.structuralIntegrity === 'Pass' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  {cert?.structuralIntegrity || 'Pass'}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                <span>Authority:</span>
                <span>{cert?.certifyingAuthority || 'Rail Safety Board'}</span>
              </div>
            </div>
          </div>

          {/* Quadrant 2: Work Order / Job Card */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
            <h4 className="font-bold text-white flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-amber-400" />
                Maintenance Work Order
              </span>
              <span className={card?.status === 'Completed' ? 'text-emerald-400 font-bold text-[10px]' : 'text-amber-400 font-bold text-[10px]'}>
                {card?.status || 'Completed'}
              </span>
            </h4>

            <div className="space-y-1.5 text-slate-300">
              <div>
                <span className="text-slate-400 block text-[10px]">Latest Task:</span>
                <span className="font-medium text-slate-200 block text-[11px] leading-tight">
                  {card?.taskDescription || 'Routine Depot Check'}
                </span>
              </div>
              <div className="flex justify-between pt-1">
                <span>Technician Assigned:</span>
                <span className="text-cyan-300 font-medium">{card?.technicianAssigned || 'Arun Kumar'}</span>
              </div>
              <div className="flex justify-between">
                <span>Parts Used:</span>
                <span className="font-mono text-[10px] text-slate-400">{card?.partsUsed || 'None'}</span>
              </div>
              <div className="flex justify-between">
                <span>Work Order ID:</span>
                <span className="font-mono text-slate-400">{card?.jobCardId || 'JC-000'}</span>
              </div>
            </div>
          </div>

          {/* Quadrant 3: Commercial Wrap & Advertising */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
            <h4 className="font-bold text-white flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-cyan-400" />
                Branding Contract
              </span>
              <span className="text-amber-400 text-[10px] font-bold">
                Tier {brand?.priority ?? 1} Priority
              </span>
            </h4>

            <div className="space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span>Advertiser:</span>
                <span className="font-bold text-white">{brand?.advertiser || train.brandingAdvertiser}</span>
              </div>
              <div className="flex justify-between">
                <span>Daily Revenue:</span>
                <span className="font-mono font-bold text-cyan-300">
                  ₹{(brand?.revenuePerDay ?? train.brandingRevenuePerDay).toLocaleString()}/day
                </span>
              </div>
              <div className="flex justify-between">
                <span>Impressions / Run:</span>
                <span className="font-mono text-slate-200">
                  {(brand?.impressionsPerRun ?? 45000).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 pt-1">
                <span>Contract Term:</span>
                <span>{brand?.startDate} to {brand?.endDate}</span>
              </div>
            </div>
          </div>

          {/* Quadrant 4: Mileage & Wear */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
            <h4 className="font-bold text-white flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-teal-400" />
                Mileage &amp; Wear
              </span>
              <span className="font-mono text-white font-bold text-[10px]">
                {train.totalMileage.toLocaleString()} km
              </span>
            </h4>

            <div className="space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span>Since Overhaul:</span>
                <span className={`font-mono font-bold ${
                  train.kmSinceLastMaintenance > 3000 ? 'text-rose-400' : 'text-slate-200'
                }`}>
                  {train.kmSinceLastMaintenance.toLocaleString()} km
                </span>
              </div>
              <div className="flex justify-between">
                <span>Daily Avg Running:</span>
                <span className="font-mono text-slate-300">{train.dailyAvgKm} km/day</span>
              </div>
              <div className="flex justify-between">
                <span>Target Period Quota:</span>
                <span className="font-mono text-slate-300">{train.targetMileage.toLocaleString()} km</span>
              </div>
              <div className="flex justify-between pt-1">
                <span>Stabling Location:</span>
                <span className="text-cyan-300 font-medium">{train.bayLocation}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Notes */}
        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
          <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            Telemetry and train state synchronized with Muttom Central Yard SCADA &amp; ATP Signaling Servers.
          </span>
        </div>
      </div>
    </div>
  );
};
