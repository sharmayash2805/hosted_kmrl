import { Train, OptimizationResult, TimetableSlot, TrainAction } from '../types/kmrl';
import { TRAIN_NAMES } from '../data/initialData';

export interface GAConfig {
  populationSize?: number;
  generations?: number;
  minServiceTrains?: number;
  maxCleaningSlots?: number;
  crossoverRate?: number;
  mutationRate?: number;
}

export class GeneticAlgorithmOptimizer {
  private trains: Train[];
  private popSize: number;
  private generations: number;
  private minService: number;
  private maxCleaningSlots: number;
  private cxRate: number;
  private mutRate: number;

  constructor(trains: Train[], config?: GAConfig) {
    this.trains = trains;
    this.popSize = config?.populationSize ?? 150;
    this.generations = config?.generations ?? 60;
    this.minService = config?.minServiceTrains ?? 15;
    this.maxCleaningSlots = config?.maxCleaningSlots ?? 5;
    this.cxRate = config?.crossoverRate ?? 0.7;
    this.mutRate = config?.mutationRate ?? 0.2;
  }

  // Calculate variance of array
  private calculateVariance(arr: number[]): number {
    if (arr.length === 0) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
  }

  // Fitness evaluation
  private evaluate(individual: TrainAction[]): number {
    const serviceCount = individual.filter(a => a === 'SERVICE').length;
    const maintenanceCount = individual.filter(a => a === 'MAINTENANCE').length;
    let penalty = 0;
    let reward = 0;

    // Constraint 1: must meet minimum trains in service
    if (serviceCount < this.minService) {
      penalty += (this.minService - serviceCount) * 150;
    }

    // Constraint 2: fitness certificate check
    // Train CANNOT be in SERVICE if fitnessValid is false
    for (let i = 0; i < individual.length; i++) {
      const train = this.trains[i];
      if (individual[i] === 'SERVICE' && !train.fitnessValid) {
        penalty += 250; // Heavy safety constraint penalty
      }
    }

    // Constraint 3: job card status
    // Train CANNOT be in SERVICE if jobCardStatus is INPROGRESS or PENDING
    for (let i = 0; i < individual.length; i++) {
      const train = this.trains[i];
      if (individual[i] === 'SERVICE' && (train.jobCardStatus === 'INPROGRESS' || train.jobCardStatus === 'PENDING')) {
        penalty += 200;
      }
    }

    // Constraint 4: branding priority (Reward high priority trains in SERVICE)
    for (let i = 0; i < individual.length; i++) {
      const train = this.trains[i];
      if (individual[i] !== 'SERVICE') {
        // High priority trains penalized if benched
        penalty += (4 - train.brandingPriority) * 40;
      } else {
        reward += train.brandingPriority * 50;
      }
    }

    // Constraint 5: Mileage balancing
    const mileageAfter: number[] = [];
    for (let i = 0; i < individual.length; i++) {
      const train = this.trains[i];
      if (individual[i] === 'SERVICE') {
        mileageAfter.push(train.currentMileage + 540);
      } else {
        mileageAfter.push(train.currentMileage);
      }
    }
    const variance = this.calculateVariance(mileageAfter);
    penalty += Math.min(variance * 0.0005, 100);

    // Constraint 6: Depot cleaning and maintenance bays limit
    if (maintenanceCount > this.maxCleaningSlots) {
      penalty += (maintenanceCount - this.maxCleaningSlots) * 120;
    }

    // Maintenance reward: reward routing unfit trains to maintenance
    for (let i = 0; i < individual.length; i++) {
      const train = this.trains[i];
      if (individual[i] === 'MAINTENANCE' && (!train.fitnessValid || train.jobCardStatus === 'INPROGRESS')) {
        reward += 100;
      }
    }

    // Base score based on service capability
    return reward + (serviceCount * 120) - penalty;
  }

  // Mutate individual
  private mutate(individual: TrainAction[]): TrainAction[] {
    const actions: TrainAction[] = ['SERVICE', 'STANDBY', 'MAINTENANCE'];
    const mutated = [...individual];
    for (let i = 0; i < mutated.length; i++) {
      if (Math.random() < 0.12) {
        mutated[i] = actions[Math.floor(Math.random() * actions.length)];
      }
    }
    return mutated;
  }

  // Two-point Crossover
  private crossover(parentA: TrainAction[], parentB: TrainAction[]): [TrainAction[], TrainAction[]] {
    const pt1 = Math.floor(Math.random() * (parentA.length - 2)) + 1;
    const pt2 = Math.floor(Math.random() * (parentA.length - pt1)) + pt1;

    const childA = [
      ...parentA.slice(0, pt1),
      ...parentB.slice(pt1, pt2),
      ...parentA.slice(pt2)
    ];
    const childB = [
      ...parentB.slice(0, pt1),
      ...parentA.slice(pt1, pt2),
      ...parentB.slice(pt2)
    ];
    return [childA, childB];
  }

  // Tournament selection
  private selectTournament(population: TrainAction[][], scores: number[], k: number = 3): TrainAction[] {
    let bestIdx = Math.floor(Math.random() * population.length);
    for (let i = 1; i < k; i++) {
      const cand = Math.floor(Math.random() * population.length);
      if (scores[cand] > scores[bestIdx]) {
        bestIdx = cand;
      }
    }
    return [...population[bestIdx]];
  }

  // Main optimization execution
  public optimize(): OptimizationResult {
    const actions: TrainAction[] = ['SERVICE', 'STANDBY', 'MAINTENANCE'];
    const numTrains = this.trains.length;

    // 1. Initialize population
    let population: TrainAction[][] = [];
    for (let p = 0; p < this.popSize; p++) {
      const ind: TrainAction[] = [];
      for (let t = 0; t < numTrains; t++) {
        // Smart seed for first 20%
        if (p < this.popSize * 0.2) {
          const tr = this.trains[t];
          if (!tr.fitnessValid || tr.jobCardStatus === 'INPROGRESS') {
            ind.push('MAINTENANCE');
          } else if (tr.brandingPriority >= 2) {
            ind.push('SERVICE');
          } else {
            ind.push(Math.random() > 0.4 ? 'SERVICE' : 'STANDBY');
          }
        } else {
          ind.push(actions[Math.floor(Math.random() * actions.length)]);
        }
      }
      population.push(ind);
    }

    const fitnessProgression: { generation: number; bestScore: number; avgScore: number }[] = [];

    // 2. Evolution loop
    let bestIndividual = population[0];
    let bestScore = -Infinity;

    for (let gen = 0; gen < this.generations; gen++) {
      const scores = population.map(ind => this.evaluate(ind));

      // Track best
      for (let i = 0; i < population.length; i++) {
        if (scores[i] > bestScore) {
          bestScore = scores[i];
          bestIndividual = [...population[i]];
        }
      }
      if (gen % 5 === 0 || gen === this.generations - 1) {
        const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / (scores.length || 1));
        fitnessProgression.push({
          generation: gen + 1,
          bestScore: Math.round(bestScore),
          avgScore,
        });
      }

      // Next generation
      const nextPop: TrainAction[][] = [];

      // Elitism: carry forward top 4 individuals
      const sortedIndices = scores.map((s, idx) => ({ s, idx })).sort((a, b) => b.s - a.s);
      for (let e = 0; e < 4; e++) {
        nextPop.push([...population[sortedIndices[e].idx]]);
      }

      while (nextPop.length < this.popSize) {
        const parentA = this.selectTournament(population, scores);
        const parentB = this.selectTournament(population, scores);

        let [childA, childB] = Math.random() < this.cxRate
          ? this.crossover(parentA, parentB)
          : [[...parentA], [...parentB]];

        if (Math.random() < this.mutRate) childA = this.mutate(childA);
        if (Math.random() < this.mutRate) childB = this.mutate(childB);

        nextPop.push(childA);
        if (nextPop.length < this.popSize) nextPop.push(childB);
      }
      population = nextPop;
    }

    // Build best plan
    const bestPlan = this.trains.map((train, idx) => ({
      trainId: train.id,
      trainName: train.name,
      action: bestIndividual[idx],
      fitnessValid: train.fitnessValid,
      jobCardStatus: train.jobCardStatus,
      brandingPriority: train.brandingPriority,
      currentMileage: train.currentMileage,
    }));

    const serviceCount = bestPlan.filter(p => p.action === 'SERVICE').length;
    const standbyCount = bestPlan.filter(p => p.action === 'STANDBY').length;
    const maintenanceCount = bestPlan.filter(p => p.action === 'MAINTENANCE').length;

    // Timetable generation: 06:00 to 22:30 (every 1 hour)
    const timetable = this.generateTimetable(bestPlan);

    // Compute constraints compliance
    const serviceTrains = bestPlan.filter(p => p.action === 'SERVICE');
    const allFitnessValidInService = serviceTrains.every(p => p.fitnessValid);
    const allJobCardsCompletedInService = serviceTrains.every(p => p.jobCardStatus === 'COMPLETED');
    const minServiceMet = serviceCount >= this.minService;
    const cleaningSlotsWithinLimit = maintenanceCount <= this.maxCleaningSlots;
    const totalDailyBrandingRevenue = serviceTrains.reduce((sum, p) => {
      const found = this.trains.find(t => t.id === p.trainId);
      return sum + (found?.brandingRevenuePerDay ?? 0);
    }, 0);

    const mileageAfter = bestPlan.map(p => {
      const found = this.trains.find(t => t.id === p.trainId);
      return p.action === 'SERVICE' ? (found?.currentMileage ?? 0) + 540 : (found?.currentMileage ?? 0);
    });
    const mileageVarianceScore = Math.round(this.calculateVariance(mileageAfter) / 1000);

    return {
      bestPlan,
      score: Math.round(bestScore),
      serviceCount,
      standbyCount,
      maintenanceCount,
      constraintsComplied: {
        minServiceMet,
        allFitnessValidInService,
        allJobCardsCompletedInService,
        cleaningSlotsWithinLimit,
        mileageVarianceScore,
        totalDailyBrandingRevenue,
      },
      timetable,
      fitnessProgression,
      executedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }

  // Generate hourly induction timetable with rotation
  private generateTimetable(bestPlan: { trainId: string; trainName: string; action: TrainAction }[]): TimetableSlot[] {
    const timeSlots = [
      "06:00", "07:00", "08:00", "09:00", "10:00", "11:00",
      "12:00", "13:00", "14:00", "15:00", "16:00", "17:00",
      "18:00", "19:00", "20:00", "21:00", "22:00"
    ];

    let active = bestPlan.filter(p => p.action === 'SERVICE').map(p => p.trainName);
    let standby = bestPlan.filter(p => p.action === 'STANDBY').map(p => p.trainName);

    // If active pool is empty or low, fallback with valid trains
    if (active.length === 0) {
      active = TRAIN_NAMES.slice(0, 15);
      standby = TRAIN_NAMES.slice(15, 20);
    }

    const timetable: TimetableSlot[] = [];

    // Track running daily km per train
    const dailyKm: Record<string, number> = {};
    active.forEach(t => { dailyKm[t] = 0; });
    standby.forEach(t => { dailyKm[t] = 0; });

    for (let i = 0; i < timeSlots.length; i++) {
      const time = timeSlots[i];

      // Add 45 km per hour for active revenue service
      active.forEach(t => {
        dailyKm[t] = (dailyKm[t] || 0) + 45;
      });

      // Rotation check: if a train hits > 450 km today and standby has fresh trains, rotate 1 train
      if (i > 0 && i % 4 === 0 && standby.length > 0) {
        // Find train with highest daily km
        let highestTrain = active[0];
        let maxKm = dailyKm[highestTrain] || 0;
        for (const t of active) {
          if ((dailyKm[t] || 0) > maxKm) {
            maxKm = dailyKm[t] || 0;
            highestTrain = t;
          }
        }
        if (maxKm >= 200) {
          const freshReplacement = standby.shift()!;
          const replacedIdx = active.indexOf(highestTrain);
          if (replacedIdx !== -1) {
            active[replacedIdx] = freshReplacement;
            standby.push(highestTrain);
          }
        }
      }

      timetable.push({
        time,
        activeTrains: [...active],
        standbyTrains: [...standby],
      });
    }

    return timetable;
  }
}
