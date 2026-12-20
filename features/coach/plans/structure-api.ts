/**
 * Plan structure API — swagger only (no db/fake).
 *
 * Workout:
 *  POST /workout/phase/{planId}
 *  PUT|DELETE /workout/phase/{phaseId}
 *  POST /workout/plan/{planId}/day
 *  PUT|DELETE /workout/day/{dayId}
 *  POST /workout/day/{dayId}/exercise
 *  PUT|DELETE /workout/exercise/{itemId}
 *
 * Diet:
 *  POST /diet/plan/{planId}/phase
 *  PUT|DELETE /diet/phase/{phaseId}
 *  POST /diet/plan/{planId}/day
 *  PUT|DELETE /diet/day/{dayId}
 *  POST /diet/day/{dayId}/meal
 *  PUT|DELETE /diet/meal/{mealId}
 *  POST /diet/meal/{mealId}/item
 *  PUT|DELETE /diet/item/{itemId}
 *
 * Catalog:
 *  GET /catalog/exercise/selector
 *  GET /catalog/food/selector
 */

import { apiClient } from "@/lib/api/client";
import type { PlanKind } from "./types";
import type {
  CatalogExercise,
  CatalogFood,
  CreateDietDayInput,
  CreateDietMealInput,
  CreateDietMealItemInput,
  CreatePhaseInput,
  CreateWorkoutDayInput,
  CreateWorkoutExerciseInput,
  DietDay,
  DietMeal,
  DietMealItem,
  DietPhase,
  WorkoutDay,
  WorkoutDayExercise,
  WorkoutPhase,
} from "./structure-types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function asBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  return v === "true" || v === 1 || v === "1";
}

function cleanBody(input: Record<string, unknown>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && !v.trim()) continue;
    body[k] = v;
  }
  return body;
}

/** Unwrap nested Nest/gateway payloads: { data }, { phase }, … */
function unwrapEntity(raw: unknown): Record<string, unknown> | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    const id = raw.trim();
    return id ? { id } : null;
  }
  if (typeof raw !== "object") return null;
  if (Array.isArray(raw)) {
    return raw[0] != null ? unwrapEntity(raw[0]) : null;
  }
  const r = raw as Record<string, unknown>;
  if (
    typeof r.id === "string" ||
    typeof r._id === "string" ||
    typeof r.title === "string" ||
    typeof r.weekday === "number"
  ) {
    return r;
  }
  for (const key of [
    "data",
    "phase",
    "day",
    "workoutPhase",
    "dietPhase",
    "workoutDay",
    "dietDay",
    "exercise",
    "meal",
    "item",
    "result",
    "entity",
  ]) {
    if (r[key] != null) {
      const u = unwrapEntity(r[key]);
      if (u) return u;
    }
  }
  return r;
}

function deepId(raw: unknown): string | null {
  const u = unwrapEntity(raw);
  if (!u) return null;
  for (const k of ["id", "_id"]) {
    const v = u[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  return null;
}

/* ----------------------------- mappers ----------------------------- */

export function mapWorkoutExercise(raw: unknown): WorkoutDayExercise | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const exerciseId = asString(r.exerciseId);
  if (!id || !exerciseId) return null;
  const exercise =
    r.exercise && typeof r.exercise === "object"
      ? (r.exercise as Record<string, unknown>)
      : null;
  return {
    id,
    dayId: asString(r.dayId),
    exerciseId,
    order: num(r.order) ?? 0,
    sets: num(r.sets),
    reps: asString(r.reps),
    durationSec: num(r.durationSec),
    restSec: num(r.restSec),
    notes: asString(r.notes),
    exerciseTitle: exercise ? asString(exercise.title) : null,
  };
}

export function mapWorkoutDay(raw: unknown): WorkoutDay | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id) ?? asString(r._id);
  if (!id) return null;
  const exercisesRaw = r.exercises ?? r.workoutDayExercises ?? r.items;
  const exercises = Array.isArray(exercisesRaw)
    ? exercisesRaw
        .map(mapWorkoutExercise)
        .filter((x): x is WorkoutDayExercise => x !== null)
        .sort((a, b) => a.order - b.order)
    : [];
  // Swagger Create DTO: 0=Sat…6=Fri; some entities document 1–7 — accept both
  const weekday = num(r.weekday);
  if (weekday != null && weekday >= 1 && weekday <= 7 && !("weekday0" in r)) {
    // keep as-is; UI uses 0–6. If backend stores 1–7 (Mon-style), still display via map.
  }
  return {
    id,
    phaseId: asString(r.phaseId) ?? asString(r.workoutPhaseId),
    type: asString(r.type),
    weekday,
    title: asString(r.title),
    isRestDay: asBool(r.isRestDay),
    notes: asString(r.notes),
    exercises,
  };
}

export function mapWorkoutPhase(raw: unknown): WorkoutPhase | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id) ?? asString(r._id);
  const title = asString(r.title);
  if (!id || !title) return null;
  const days = Array.isArray(r.days)
    ? r.days
        .map(mapWorkoutDay)
        .filter((x): x is WorkoutDay => x !== null)
        .sort((a, b) => (a.weekday ?? 99) - (b.weekday ?? 99))
    : [];
  const startWeek = num(r.startWeek) ?? num(r.start_week) ?? 1;
  const endWeek = num(r.endWeek) ?? num(r.end_week) ?? Math.max(startWeek, 1);
  return {
    id,
    planId: asString(r.planId),
    title,
    startWeek,
    endWeek: Math.max(endWeek, startWeek),
    order: num(r.order) ?? startWeek,
    days,
  };
}

function mapDietMealItem(raw: unknown): DietMealItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const foodId = asString(r.foodId);
  if (!id || !foodId) return null;
  const food =
    r.food && typeof r.food === "object"
      ? (r.food as Record<string, unknown>)
      : null;
  return {
    id,
    foodId,
    quantityGrams: num(r.quantityGrams) ?? 0,
    notes: asString(r.notes),
    foodName: food
      ? (asString(food.name) ?? asString(food.title))
      : asString(r.foodName),
  };
}

function mapDietMeal(raw: unknown): DietMeal | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  const items = Array.isArray(r.items)
    ? r.items.map(mapDietMealItem).filter((x): x is DietMealItem => x !== null)
    : [];
  return {
    id,
    type: asString(r.type) ?? "SNACK",
    priority: asString(r.priority) ?? "PRIMARY",
    order: num(r.order) ?? 0,
    notes: asString(r.notes),
    items,
  };
}

export function mapDietDay(raw: unknown): DietDay | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id) ?? asString(r._id);
  if (!id) return null;
  const meals = Array.isArray(r.meals)
    ? r.meals
        .map(mapDietMeal)
        .filter((x): x is DietMeal => x !== null)
        .sort((a, b) => a.order - b.order)
    : [];
  return {
    id,
    phaseId: asString(r.phaseId) ?? asString(r.dietPhaseId),
    weekday: num(r.weekday),
    title: asString(r.title),
    notes: asString(r.notes),
    meals,
  };
}

export function mapDietPhase(raw: unknown): DietPhase | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id) ?? asString(r._id);
  const title = asString(r.title);
  if (!id || !title) return null;
  const days = Array.isArray(r.days)
    ? r.days
        .map(mapDietDay)
        .filter((x): x is DietDay => x !== null)
        .sort((a, b) => (a.weekday ?? 99) - (b.weekday ?? 99))
    : [];
  const startWeek = num(r.startWeek) ?? num(r.start_week) ?? 1;
  const endWeek = num(r.endWeek) ?? num(r.end_week) ?? Math.max(startWeek, 1);
  return {
    id,
    title,
    startWeek,
    endWeek: Math.max(endWeek, startWeek),
    order: num(r.order) ?? startWeek,
    targetCalories: num(r.targetCalories),
    targetProteinG: num(r.targetProteinG),
    targetCarbsG: num(r.targetCarbsG),
    targetFatG: num(r.targetFatG),
    days,
  };
}

function pickPhasesArray(rawPlan: unknown): unknown[] {
  if (!rawPlan || typeof rawPlan !== "object") return [];
  const root = rawPlan as Record<string, unknown>;
  for (const key of ["phases", "workoutPhases", "dietPhases", "data"]) {
    const v = root[key];
    if (Array.isArray(v)) return v;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const inner = v as Record<string, unknown>;
      for (const k2 of ["phases", "workoutPhases", "dietPhases"]) {
        if (Array.isArray(inner[k2])) return inner[k2] as unknown[];
      }
    }
  }
  return [];
}

export function extractWorkoutPhases(rawPlan: unknown): WorkoutPhase[] {
  return pickPhasesArray(rawPlan)
    .map(mapWorkoutPhase)
    .filter((x): x is WorkoutPhase => x !== null)
    .sort((a, b) => a.startWeek - b.startWeek || a.order - b.order);
}

export function extractDietPhases(rawPlan: unknown): DietPhase[] {
  return pickPhasesArray(rawPlan)
    .map(mapDietPhase)
    .filter((x): x is DietPhase => x !== null)
    .sort((a, b) => a.startWeek - b.startWeek || a.order - b.order);
}

/* ----------------------------- workout structure ----------------------------- */

export async function createWorkoutPhase(
  planId: string,
  input: CreatePhaseInput,
): Promise<WorkoutPhase> {
  const startWeek = Math.max(1, Math.floor(Number(input.startWeek) || 1));
  const endWeek = Math.max(
    startWeek,
    Math.floor(Number(input.endWeek) || startWeek),
  );
  const body = cleanBody({
    title: input.title.trim(),
    startWeek,
    endWeek,
    order: input.order ?? startWeek,
  });
  const { data } = await apiClient.post(
    `/workout/phase/${encodeURIComponent(planId)}`,
    body,
  );
  const mapped = mapWorkoutPhase(data);
  if (mapped) return mapped;
  const id = deepId(data);
  // HTTP succeeded — never fail the mutation (would skip query invalidate)
  return {
    id: id ?? `tmp_${Date.now()}`,
    planId,
    title: input.title.trim(),
    startWeek,
    endWeek,
    order: input.order ?? startWeek,
    days: [],
  };
}

export async function updateWorkoutPhase(
  phaseId: string,
  input: Partial<CreatePhaseInput>,
): Promise<WorkoutPhase> {
  const body = cleanBody({
    title: input.title?.trim(),
    startWeek: input.startWeek,
    endWeek: input.endWeek,
    order: input.order,
  });
  const { data } = await apiClient.put(
    `/workout/phase/${encodeURIComponent(phaseId)}`,
    body,
  );
  const mapped = mapWorkoutPhase(data);
  if (!mapped) throw new Error("پاسخ ویرایش فاز نامعتبر است");
  return mapped;
}

export async function deleteWorkoutPhase(phaseId: string): Promise<void> {
  await apiClient.delete(`/workout/phase/${encodeURIComponent(phaseId)}`);
}

export async function createWorkoutDay(
  planId: string,
  input: CreateWorkoutDayInput,
): Promise<WorkoutDay> {
  const body = cleanBody({
    workoutPhaseId: input.workoutPhaseId,
    weekday: input.weekday,
    title: input.title?.trim(),
    isRestDay: input.isRestDay ?? false,
    notes: input.notes?.trim(),
  });
  const { data } = await apiClient.post(
    `/workout/plan/${encodeURIComponent(planId)}/day`,
    body,
  );
  const mapped = mapWorkoutDay(data);
  if (mapped) return mapped;
  const id = deepId(data);
  return {
    id: id ?? `tmp_${Date.now()}`,
    phaseId: input.workoutPhaseId,
    type: "TEMPLATE",
    weekday: input.weekday,
    title: input.title?.trim() || null,
    isRestDay: input.isRestDay ?? false,
    notes: input.notes?.trim() || null,
    exercises: [],
  };
}

export async function updateWorkoutDay(
  dayId: string,
  input: Partial<CreateWorkoutDayInput> & { isRestDay?: boolean },
): Promise<WorkoutDay> {
  const body = cleanBody({
    workoutPhaseId: input.workoutPhaseId,
    weekday: input.weekday,
    title: input.title?.trim(),
    isRestDay: input.isRestDay,
    notes: input.notes?.trim(),
  });
  const { data } = await apiClient.put(
    `/workout/day/${encodeURIComponent(dayId)}`,
    body,
  );
  const mapped = mapWorkoutDay(data);
  if (!mapped) throw new Error("پاسخ ویرایش روز نامعتبر است");
  return mapped;
}

export async function deleteWorkoutDay(dayId: string): Promise<void> {
  await apiClient.delete(`/workout/day/${encodeURIComponent(dayId)}`);
}

export async function addWorkoutExercise(
  dayId: string,
  input: CreateWorkoutExerciseInput,
): Promise<WorkoutDayExercise> {
  const body = cleanBody({
    exerciseId: input.exerciseId,
    order: input.order,
    sets: input.sets,
    reps: input.reps,
    durationSec: input.durationSec,
    restSec: input.restSec,
    notes: input.notes?.trim(),
  });
  const { data } = await apiClient.post(
    `/workout/day/${encodeURIComponent(dayId)}/exercise`,
    body,
  );
  const mapped = mapWorkoutExercise(data);
  if (!mapped) throw new Error("پاسخ افزودن حرکت نامعتبر است");
  return mapped;
}

export async function updateWorkoutExercise(
  itemId: string,
  input: Partial<CreateWorkoutExerciseInput>,
): Promise<WorkoutDayExercise> {
  const body = cleanBody({ ...input } as Record<string, unknown>);
  const { data } = await apiClient.put(
    `/workout/exercise/${encodeURIComponent(itemId)}`,
    body,
  );
  const mapped = mapWorkoutExercise(data);
  if (!mapped) throw new Error("پاسخ ویرایش حرکت نامعتبر است");
  return mapped;
}

export async function deleteWorkoutExercise(itemId: string): Promise<void> {
  await apiClient.delete(`/workout/exercise/${encodeURIComponent(itemId)}`);
}

/* ----------------------------- diet structure ----------------------------- */

export async function createDietPhase(
  planId: string,
  input: CreatePhaseInput & {
    targetCalories?: number;
    targetProteinG?: number;
    targetCarbsG?: number;
    targetFatG?: number;
  },
): Promise<DietPhase> {
  const startWeek = Math.max(1, Math.floor(Number(input.startWeek) || 1));
  const endWeek = Math.max(
    startWeek,
    Math.floor(Number(input.endWeek) || startWeek),
  );
  const body = cleanBody({
    title: input.title.trim(),
    startWeek,
    endWeek,
    order: input.order ?? startWeek,
    targetCalories: input.targetCalories,
    targetProteinG: input.targetProteinG,
    targetCarbsG: input.targetCarbsG,
    targetFatG: input.targetFatG,
  });
  const { data } = await apiClient.post(
    `/diet/plan/${encodeURIComponent(planId)}/phase`,
    body,
  );
  const mapped = mapDietPhase(data);
  if (!mapped) throw new Error("پاسخ ساخت فاز غذایی نامعتبر است");
  return mapped;
}

export async function updateDietPhase(
  phaseId: string,
  input: Partial<CreatePhaseInput>,
): Promise<DietPhase> {
  const body = cleanBody({
    title: input.title?.trim(),
    startWeek: input.startWeek,
    endWeek: input.endWeek,
    order: input.order,
  });
  const { data } = await apiClient.put(
    `/diet/phase/${encodeURIComponent(phaseId)}`,
    body,
  );
  const mapped = mapDietPhase(data);
  if (!mapped) throw new Error("پاسخ ویرایش فاز غذایی نامعتبر است");
  return mapped;
}

export async function deleteDietPhase(phaseId: string): Promise<void> {
  await apiClient.delete(`/diet/phase/${encodeURIComponent(phaseId)}`);
}

export async function createDietDay(
  planId: string,
  input: CreateDietDayInput,
): Promise<DietDay> {
  const body = cleanBody({
    dietPhaseId: input.dietPhaseId,
    weekday: input.weekday,
    title: input.title?.trim(),
    notes: input.notes?.trim(),
  });
  const { data } = await apiClient.post(
    `/diet/plan/${encodeURIComponent(planId)}/day`,
    body,
  );
  const mapped = mapDietDay(data);
  if (!mapped) throw new Error("پاسخ ساخت روز غذایی نامعتبر است");
  return mapped;
}

export async function updateDietDay(
  dayId: string,
  input: Partial<CreateDietDayInput>,
): Promise<DietDay> {
  const body = cleanBody({
    dietPhaseId: input.dietPhaseId,
    weekday: input.weekday,
    title: input.title?.trim(),
    notes: input.notes?.trim(),
  });
  const { data } = await apiClient.put(
    `/diet/day/${encodeURIComponent(dayId)}`,
    body,
  );
  const mapped = mapDietDay(data);
  if (!mapped) throw new Error("پاسخ ویرایش روز غذایی نامعتبر است");
  return mapped;
}

export async function deleteDietDay(dayId: string): Promise<void> {
  await apiClient.delete(`/diet/day/${encodeURIComponent(dayId)}`);
}

export async function addDietMeal(
  dayId: string,
  input: CreateDietMealInput,
): Promise<DietMeal> {
  const body = cleanBody({
    type: input.type,
    order: input.order,
    priority: input.priority ?? "PRIMARY",
    notes: input.notes?.trim(),
  });
  const { data } = await apiClient.post(
    `/diet/day/${encodeURIComponent(dayId)}/meal`,
    body,
  );
  const mapped = mapDietMeal(data);
  if (!mapped) throw new Error("پاسخ افزودن وعده نامعتبر است");
  return mapped;
}

export async function deleteDietMeal(mealId: string): Promise<void> {
  await apiClient.delete(`/diet/meal/${encodeURIComponent(mealId)}`);
}

export async function addDietMealItem(
  mealId: string,
  input: CreateDietMealItemInput,
): Promise<DietMealItem> {
  const body = cleanBody({
    foodId: input.foodId,
    quantityGrams: input.quantityGrams,
    notes: input.notes?.trim(),
  });
  const { data } = await apiClient.post(
    `/diet/meal/${encodeURIComponent(mealId)}/item`,
    body,
  );
  const mapped = mapDietMealItem(data);
  if (!mapped) throw new Error("پاسخ افزودن آیتم وعده نامعتبر است");
  return mapped;
}

export async function deleteDietMealItem(itemId: string): Promise<void> {
  await apiClient.delete(`/diet/item/${encodeURIComponent(itemId)}`);
}

/* ----------------------------- catalog ----------------------------- */

export async function searchCatalogExercises(
  title?: string,
): Promise<CatalogExercise[]> {
  const { data } = await apiClient.get("/catalog/exercise/selector", {
    params: title?.trim() ? { title: title.trim() } : undefined,
  });
  const list = Array.isArray(data)
    ? data
    : Array.isArray((data as { data?: unknown })?.data)
      ? (data as { data: unknown[] }).data
      : [];
  return list
    .map((x) => {
      if (!x || typeof x !== "object") return null;
      const r = x as Record<string, unknown>;
      const id = asString(r.id);
      const t = asString(r.title);
      if (!id || !t) return null;
      return {
        id,
        title: t,
        slug: asString(r.slug),
        level: asString(r.level),
        coverImg: asString(r.coverImg),
      } satisfies CatalogExercise;
    })
    .filter((x): x is CatalogExercise => x !== null);
}

export async function searchCatalogFoods(
  name?: string,
): Promise<CatalogFood[]> {
  const { data } = await apiClient.get("/catalog/food/selector", {
    params: name?.trim() ? { name: name.trim() } : undefined,
  });
  const list = Array.isArray(data)
    ? data
    : Array.isArray((data as { data?: unknown })?.data)
      ? (data as { data: unknown[] }).data
      : [];
  return list
    .map((x) => {
      if (!x || typeof x !== "object") return null;
      const r = x as Record<string, unknown>;
      const id = asString(r.id);
      const n = asString(r.name) ?? asString(r.title);
      if (!id || !n) return null;
      return { id, name: n } satisfies CatalogFood;
    })
    .filter((x): x is CatalogFood => x !== null);
}

/** Invalidate helper key namespace */
export function structureQueryKey(kind: PlanKind, planId: string) {
  return ["coach", "plan-structure", kind, planId] as const;
}
