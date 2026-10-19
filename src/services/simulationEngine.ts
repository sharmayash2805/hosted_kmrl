import { Train, TimetableSlot, FailureEvent, ReplacementLogItem, SimulationResult } from '../types/kmrl';

export class WhatIfSimulationEngine {
  private trains: Train[];
  private timetable: TimetableSlot[];

  constructor(trains: Train[], timetable: TimetableSlot[]) {
    this.trains = trains;
    this.timetable = timetable;
  }

  public simulate(
    failures: FailureEvent[],
    criteria: 'mileage' | 'branding' = 'mileage'
  ): SimulationResult {
    const updatedTimetable: TimetableSlot[] = [];
    const replacementLog: ReplacementLogItem[] = [];

    let currentActive: string[] = [];
    let currentStandby: string[] = [];

    const originalActiveCount = this.timetable[0]?.activeTrains.length || 0;

    for (let slotIdx = 0; slotIdx < this.timetable.length; slotIdx++) {
      const row = this.timetable[slotIdx];
      const timeSlot = row.time;

      if (slotIdx === 0) {
        currentActive = [...row.activeTrains];
        currentStandby = [...row.standbyTrains];
      } else {
        currentActive = [...currentActive];
        currentStandby = [...currentStandby];
      }

      // Check all failures matching this slot
      for (const failure of failures) {
        const failTrain = failure.trainName;
        const failTime = failure.time;

        if (timeSlot === failTime && currentActive.includes(failTrain)) {
          // Remove failed train from active service
          currentActive = currentActive.filter(t => t !== failTrain);

          if (currentStandby.length > 0) {
            let replacementTrain = currentStandby[0];

            if (criteria === 'mileage') {
              // Pick standby train with LOWEST total mileage
              let minMileage = Infinity;
              for (const cand of currentStandby) {
                const tr = this.trains.find(t => t.name === cand);
                const km = tr ? tr.totalMileage : 999999;
                if (km < minMileage) {
                  minMileage = km;
                  replacementTrain = cand;
                }
              }
            } else if (criteria === 'branding') {
              // Pick standby train with HIGHEST branding priority / daily revenue
              let maxRevenue = -1;
              for (const cand of currentStandby) {
                const tr = this.trains.find(t => t.name === cand);
                const score = tr ? (tr.brandingPriority * 10000 + tr.brandingRevenuePerDay) : 0;
                if (score > maxRevenue) {
                  maxRevenue = score;
                  replacementTrain = cand;
                }
              }
            }

            // Remove replacement from standby and add to active
            currentStandby = currentStandby.filter(t => t !== replacementTrain);
            currentActive.push(replacementTrain);

            replacementLog.push({
              time: timeSlot,
              failedTrain: failTrain,
              replacementTrain,
              criteriaUsed: criteria,
              reason: failure.reason || `Disruption alert at ${failTime}; automated induction of standby unit ${replacementTrain} under ${criteria} optimization.`
            });
          } else {
            // No standby train available
            replacementLog.push({
              time: timeSlot,
              failedTrain: failTrain,
              replacementTrain: 'NONE (Depot Standby Depleted)',
              criteriaUsed: criteria,
              reason: `Critical fleet alert: Train ${failTrain} pulled from service at ${failTime} without replacement.`
            });
          }
        }
      }

      updatedTimetable.push({
        time: timeSlot,
        activeTrains: [...currentActive],
        standbyTrains: [...currentStandby],
      });
    }

    const maintainedServiceCount = updatedTimetable[updatedTimetable.length - 1]?.activeTrains.length || 0;

    return {
      updatedTimetable,
      replacementLog,
      originalActiveCount,
      maintainedServiceCount,
      criteriaUsed: criteria,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
  }
}
