/** Snapshot payloads — swagger UpdateWorkoutSnapshotDto / UpdateDietSnapshotDto */

export type SnapshotExerciseInput = {
  id?: string;
  exerciseId: string;
  order: number;
  sets?: number;
  reps?: string;
  durationSec?: number;
  restSec?: number;
  notes?: string;
};

export type SnapshotWorkoutDayInput = {
  weekday: number;
  title?: string;
  isRestDay?: boolean;
  notes?: string;
  exercises: SnapshotExerciseInput[];
};

export type SnapshotWorkoutPhaseInput = {
  title: string;
  startWeek: number;
  endWeek: number;
  days: SnapshotWorkoutDayInput[];
};

export type WorkoutSnapshotInput = {
  phases: SnapshotWorkoutPhaseInput[];
};

export type SnapshotMealItemInput = {
  foodId: string;
  quantityGrams: number;
  notes?: string;
};

export type SnapshotMealInput = {
  id?: string;
  type: string;
  priority?: string;
  order: number;
  notes?: string;
  items: SnapshotMealItemInput[];
};

export type SnapshotDietDayInput = {
  weekday: number;
  title?: string;
  notes?: string;
  meals: SnapshotMealInput[];
};

export type SnapshotDietPhaseInput = {
  title: string;
  startWeek: number;
  endWeek: number;
  targetCalories?: number;
  targetProteinG?: number;
  targetCarbsG?: number;
  targetFatG?: number;
  days: SnapshotDietDayInput[];
};

export type DietSnapshotInput = {
  targetCalories?: number;
  targetProteinG?: number;
  targetCarbsG?: number;
  targetFatG?: number;
  phases: SnapshotDietPhaseInput[];
};
