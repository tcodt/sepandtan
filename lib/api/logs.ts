import type { WorkoutLog, NutritionLog, WeightLog } from "@/lib/types/plan";
import { db } from "./db";
import { createId, delay } from "./client";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function asNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && !Number.isNaN(Number(v))) {
    return Number(v);
  }
  return null;
}

function mapWorkoutExercise(
  raw: unknown,
): WorkoutLog["exercises"][number] | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  const exerciseId = asString(e.exerciseId);
  if (!exerciseId) return null;
  return {
    exerciseId,
    completed: e.completed === true,
    completedSets: asNumber(e.completedSets) ?? 0,
    notes: asString(e.notes) ?? undefined,
  };
}

function mapWorkoutLog(raw: unknown): WorkoutLog | null {
  if (!raw || typeof raw !== "object") return null;
  const l = raw as Record<string, unknown>;
  const id = asString(l.id);
  const userId = asString(l.userId);
  const planId = asString(l.planId);
  const date = asString(l.date);
  const dayNumber = asNumber(l.dayNumber);
  if (!id || !userId || !planId || !date || dayNumber === null) return null;
  const exercisesRaw = Array.isArray(l.exercises) ? l.exercises : [];
  return {
    id,
    userId,
    planId,
    dayNumber,
    date,
    exercises: exercisesRaw
      .map(mapWorkoutExercise)
      .filter((x): x is WorkoutLog["exercises"][number] => x !== null),
    durationMinutes: asNumber(l.durationMinutes) ?? undefined,
    completedAt: asString(l.completedAt) ?? undefined,
  };
}

function mapNutritionMeal(raw: unknown): NutritionLog["meals"][number] | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  const mealId = asString(m.mealId);
  if (!mealId) return null;
  const statusRaw = asString(m.status) ?? "pending";
  const status =
    statusRaw === "eaten" ||
    statusRaw === "skipped" ||
    statusRaw === "replaced" ||
    statusRaw === "pending"
      ? statusRaw
      : "pending";
  return {
    mealId,
    status,
    replacedWith: asString(m.replacedWith) ?? undefined,
  };
}

function mapNutritionLog(raw: unknown): NutritionLog | null {
  if (!raw || typeof raw !== "object") return null;
  const l = raw as Record<string, unknown>;
  const id = asString(l.id);
  const userId = asString(l.userId);
  const planId = asString(l.planId);
  const date = asString(l.date);
  if (!id || !userId || !planId || !date) return null;
  const mealsRaw = Array.isArray(l.meals) ? l.meals : [];
  return {
    id,
    userId,
    planId,
    date,
    meals: mealsRaw
      .map(mapNutritionMeal)
      .filter((x): x is NutritionLog["meals"][number] => x !== null),
  };
}

function mapWeightLog(raw: unknown): WeightLog | null {
  if (!raw || typeof raw !== "object") return null;
  const l = raw as Record<string, unknown>;
  const id = asString(l.id);
  const userId = asString(l.userId);
  const weight = asNumber(l.weight);
  const date = asString(l.date);
  if (!id || !userId || weight === null || !date) return null;
  return {
    id,
    userId,
    weight,
    date,
    note: asString(l.note) ?? undefined,
  };
}

// ─── Workout Logs ───────────────────────────────────────

export async function getWorkoutLogs(userId: string): Promise<WorkoutLog[]> {
  await delay();
  return db.workoutLogs
    .map(mapWorkoutLog)
    .filter((x): x is WorkoutLog => x !== null && x.userId === userId);
}

export async function getWorkoutLogByDate(
  userId: string,
  date: string,
): Promise<WorkoutLog | null> {
  const logs = await getWorkoutLogs(userId);
  const sameDay = logs.filter((x) => x.date === date);
  if (!sameDay.length) return null;
  return sameDay[sameDay.length - 1] ?? null;
}

export async function saveWorkoutLog(
  log: Omit<WorkoutLog, "id">,
): Promise<WorkoutLog> {
  await delay();
  const saved: WorkoutLog = {
    ...log,
    id: createId("wl"),
    exercises: log.exercises.map((e) => ({ ...e })),
  };
  db.workoutLogs.push(saved as unknown as Record<string, unknown>);
  return structuredClone(saved);
}

export async function updateWorkoutLog(
  id: string,
  data: Partial<WorkoutLog>,
): Promise<WorkoutLog> {
  await delay();
  const index = db.workoutLogs.findIndex((l) => asString(l.id) === id);
  if (index === -1) throw new Error(`لاگ تمرین پیدا نشد: ${id}`);

  const current = mapWorkoutLog(db.workoutLogs[index]);
  if (!current) throw new Error(`لاگ تمرین نامعتبر: ${id}`);

  const updated: WorkoutLog = {
    ...current,
    ...data,
    id,
    exercises: (data.exercises ?? current.exercises).map((e) => ({ ...e })),
  };
  db.workoutLogs[index] = updated as unknown as Record<string, unknown>;
  return structuredClone(updated);
}

// ─── Nutrition Logs ─────────────────────────────────────

export async function getNutritionLogs(
  userId: string,
): Promise<NutritionLog[]> {
  await delay();
  return db.nutritionLogs
    .map(mapNutritionLog)
    .filter((x): x is NutritionLog => x !== null && x.userId === userId);
}

export async function getNutritionLogByDate(
  userId: string,
  date: string,
): Promise<NutritionLog | null> {
  const logs = await getNutritionLogs(userId);
  const sameDay = logs.filter((x) => x.date === date);
  if (!sameDay.length) return null;
  return sameDay[sameDay.length - 1] ?? null;
}

export async function saveNutritionLog(
  log: Omit<NutritionLog, "id">,
): Promise<NutritionLog> {
  await delay();
  const saved: NutritionLog = {
    ...log,
    id: createId("nl"),
    meals: log.meals.map((m) => ({ ...m })),
  };
  db.nutritionLogs.push(saved as unknown as Record<string, unknown>);
  return structuredClone(saved);
}

export async function updateNutritionLog(
  id: string,
  data: Partial<NutritionLog>,
): Promise<NutritionLog> {
  await delay();
  const index = db.nutritionLogs.findIndex((l) => asString(l.id) === id);
  if (index === -1) throw new Error(`لاگ تغذیه پیدا نشد: ${id}`);

  const current = mapNutritionLog(db.nutritionLogs[index]);
  if (!current) throw new Error(`لاگ تغذیه نامعتبر: ${id}`);

  const updated: NutritionLog = {
    ...current,
    ...data,
    id,
    meals: (data.meals ?? current.meals).map((m) => ({ ...m })),
  };
  db.nutritionLogs[index] = updated as unknown as Record<string, unknown>;
  return structuredClone(updated);
}

// ─── Weight Logs ────────────────────────────────────────

export async function getWeightLogs(userId: string): Promise<WeightLog[]> {
  await delay();
  return db.weightLogs
    .map(mapWeightLog)
    .filter((x): x is WeightLog => x !== null && x.userId === userId)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function addWeightLog(
  log: Omit<WeightLog, "id">,
): Promise<WeightLog> {
  await delay();
  const saved: WeightLog = {
    id: createId("w"),
    userId: log.userId,
    weight: Number(log.weight),
    date: log.date,
    note: log.note,
  };
  db.weightLogs.push(saved as unknown as Record<string, unknown>);
  return { ...saved };
}
