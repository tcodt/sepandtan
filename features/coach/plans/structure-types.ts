import type { PlanKind } from "./types";

export type WorkoutPhase = {
  id: string;
  planId: string | null;
  title: string;
  startWeek: number;
  endWeek: number;
  order: number;
  days: WorkoutDay[];
};

export type WorkoutDay = {
  id: string;
  phaseId: string | null;
  type: string | null;
  weekday: number | null;
  title: string | null;
  isRestDay: boolean;
  notes: string | null;
  exercises: WorkoutDayExercise[];
};

export type WorkoutDayExercise = {
  id: string;
  dayId: string | null;
  exerciseId: string;
  order: number;
  sets: number | null;
  reps: string | null;
  durationSec: number | null;
  restSec: number | null;
  notes: string | null;
  exerciseTitle: string | null;
};

export type DietPhase = {
  id: string;
  title: string;
  startWeek: number;
  endWeek: number;
  order: number;
  targetCalories: number | null;
  targetProteinG: number | null;
  targetCarbsG: number | null;
  targetFatG: number | null;
  days: DietDay[];
};

export type DietDay = {
  id: string;
  phaseId: string | null;
  weekday: number | null;
  title: string | null;
  notes: string | null;
  meals: DietMeal[];
};

export type MealType = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";
export type MealPriority = "PRIMARY" | "SECONDARY" | "TERTIARY";

export type DietMeal = {
  id: string;
  type: MealType | string;
  priority: MealPriority | string;
  order: number;
  notes: string | null;
  items: DietMealItem[];
};

export type DietMealItem = {
  id: string;
  foodId: string;
  quantityGrams: number;
  notes: string | null;
  foodName: string | null;
};

export type CatalogExercise = {
  id: string;
  title: string;
  slug: string | null;
  level: string | null;
  coverImg: string | null;
  gif: string | null;
  video: string | null;
  categoryId: string | null;
};

export type CatalogFood = {
  id: string;
  name: string;
  caloriesPer100g: number | null;
  proteinPer100g: number | null;
  carbsPer100g: number | null;
  fatPer100g: number | null;
};

export type CreatePhaseInput = {
  title: string;
  startWeek: number;
  endWeek: number;
  order?: number;
};

export type CreateWorkoutDayInput = {
  workoutPhaseId: string;
  weekday: number;
  title?: string;
  isRestDay?: boolean;
  notes?: string;
};

export type CreateDietDayInput = {
  dietPhaseId: string;
  weekday: number;
  title?: string;
  notes?: string;
};

export type CreateWorkoutExerciseInput = {
  exerciseId: string;
  order: number;
  sets?: number;
  reps?: string;
  durationSec?: number;
  restSec?: number;
  notes?: string;
};

export type CreateDietMealInput = {
  type: MealType;
  order: number;
  priority?: MealPriority;
  notes?: string;
};

export type CreateDietMealItemInput = {
  foodId: string;
  quantityGrams: number;
  notes?: string;
};

export type PlanStructureKind = PlanKind;

/** Persian weekday labels — swagger: 0=شنبه … 6=جمعه */
export const WEEKDAY_FA: Record<number, string> = {
  0: "شنبه",
  1: "یکشنبه",
  2: "دوشنبه",
  3: "سه‌شنبه",
  4: "چهارشنبه",
  5: "پنجشنبه",
  6: "جمعه",
};

export type UpdateDietMealInput = {
  type?: MealType;
  priority?: MealPriority;
  order?: number;
  notes?: string | null;
};

export type UpdateDietMealItemInput = {
  foodId?: string;
  quantityGrams?: number;
  notes?: string | null;
};

export type CopyDietDayInput = {
  weekday: number;
  dietPhaseId?: string;
};
