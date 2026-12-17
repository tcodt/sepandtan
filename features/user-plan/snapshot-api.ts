/**
 * User-plan snapshot APIs — swagger only.
 * PUT /user-plan/coach/{id}/snapshot/workout
 * PUT /user-plan/coach/{id}/snapshot/diet
 *
 * Builders map GET /workout|diet/plan/my/{id} phases → snapshot DTO.
 */

import { apiClient } from "@/lib/api/client";
import { fetchMyTemplatePlanById } from "@/features/coach/plans/api";
import type { PlanKind } from "@/features/coach/plans/types";
import type {
  DietSnapshotInput,
  SnapshotDietDayInput,
  SnapshotDietPhaseInput,
  SnapshotExerciseInput,
  SnapshotMealInput,
  SnapshotMealItemInput,
  SnapshotWorkoutDayInput,
  SnapshotWorkoutPhaseInput,
  WorkoutSnapshotInput,
} from "./snapshot-types";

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
  return v === true || v === "true" || v === 1 || v === "1";
}

/* ----------------------------- builders ----------------------------- */

function mapWorkoutExercises(raw: unknown): SnapshotExerciseInput[] {
  if (!Array.isArray(raw)) return [];
  const out: SnapshotExerciseInput[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const r = item as Record<string, unknown>;
    const exerciseId = asString(r.exerciseId);
    if (!exerciseId) return;
    const row: SnapshotExerciseInput = {
      exerciseId,
      order: num(r.order) ?? idx + 1,
    };
    const sets = num(r.sets);
    if (sets != null) row.sets = sets;
    const reps = asString(r.reps);
    if (reps) row.reps = reps;
    const durationSec = num(r.durationSec);
    if (durationSec != null) row.durationSec = durationSec;
    const restSec = num(r.restSec);
    if (restSec != null) row.restSec = restSec;
    const notes = asString(r.notes);
    if (notes) row.notes = notes;
    // omit id on first snapshot from template (new snapshot ids)
    out.push(row);
  });
  return out;
}

function mapWorkoutDays(raw: unknown): SnapshotWorkoutDayInput[] {
  if (!Array.isArray(raw)) return [];
  const out: SnapshotWorkoutDayInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const weekday = num(r.weekday);
    if (weekday == null) continue;
    const day: SnapshotWorkoutDayInput = {
      weekday,
      exercises: mapWorkoutExercises(r.exercises),
    };
    const title = asString(r.title);
    if (title) day.title = title;
    if (asBool(r.isRestDay)) day.isRestDay = true;
    const notes = asString(r.notes);
    if (notes) day.notes = notes;
    out.push(day);
  }
  return out;
}

export function buildWorkoutSnapshotFromTemplateRaw(
  raw: unknown,
): WorkoutSnapshotInput {
  const root = (raw ?? {}) as Record<string, unknown>;
  const phasesRaw = Array.isArray(root.phases) ? root.phases : [];
  const phases: SnapshotWorkoutPhaseInput[] = [];
  for (const p of phasesRaw) {
    if (!p || typeof p !== "object") continue;
    const r = p as Record<string, unknown>;
    const title = asString(r.title);
    const startWeek = num(r.startWeek);
    const endWeek = num(r.endWeek);
    if (!title || startWeek == null || endWeek == null) continue;
    phases.push({
      title,
      startWeek,
      endWeek,
      days: mapWorkoutDays(r.days),
    });
  }
  return { phases };
}

function mapMealItems(raw: unknown): SnapshotMealItemInput[] {
  if (!Array.isArray(raw)) return [];
  const out: SnapshotMealItemInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const foodId = asString(r.foodId);
    const quantityGrams = num(r.quantityGrams);
    if (!foodId || quantityGrams == null) continue;
    const row: SnapshotMealItemInput = { foodId, quantityGrams };
    const notes = asString(r.notes);
    if (notes) row.notes = notes;
    out.push(row);
  }
  return out;
}

function mapMeals(raw: unknown): SnapshotMealInput[] {
  if (!Array.isArray(raw)) return [];
  const out: SnapshotMealInput[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const r = item as Record<string, unknown>;
    const type = asString(r.type) ?? "SNACK";
    const meal: SnapshotMealInput = {
      type,
      order: num(r.order) ?? idx + 1,
      items: mapMealItems(r.items),
    };
    const priority = asString(r.priority);
    if (priority) meal.priority = priority;
    const notes = asString(r.notes);
    if (notes) meal.notes = notes;
    out.push(meal);
  });
  return out;
}

function mapDietDays(raw: unknown): SnapshotDietDayInput[] {
  if (!Array.isArray(raw)) return [];
  const out: SnapshotDietDayInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const weekday = num(r.weekday);
    if (weekday == null) continue;
    const day: SnapshotDietDayInput = {
      weekday,
      meals: mapMeals(r.meals),
    };
    const title = asString(r.title);
    if (title) day.title = title;
    const notes = asString(r.notes);
    if (notes) day.notes = notes;
    out.push(day);
  }
  return out;
}

export function buildDietSnapshotFromTemplateRaw(
  raw: unknown,
): DietSnapshotInput {
  const root = (raw ?? {}) as Record<string, unknown>;
  const phasesRaw = Array.isArray(root.phases) ? root.phases : [];
  const phases: SnapshotDietPhaseInput[] = [];
  for (const p of phasesRaw) {
    if (!p || typeof p !== "object") continue;
    const r = p as Record<string, unknown>;
    const title = asString(r.title);
    const startWeek = num(r.startWeek);
    const endWeek = num(r.endWeek);
    if (!title || startWeek == null || endWeek == null) continue;
    const phase: SnapshotDietPhaseInput = {
      title,
      startWeek,
      endWeek,
      days: mapDietDays(r.days),
    };
    const tc = num(r.targetCalories);
    if (tc != null) phase.targetCalories = tc;
    const tp = num(r.targetProteinG);
    if (tp != null) phase.targetProteinG = tp;
    const tcarb = num(r.targetCarbsG);
    if (tcarb != null) phase.targetCarbsG = tcarb;
    const tf = num(r.targetFatG);
    if (tf != null) phase.targetFatG = tf;
    phases.push(phase);
  }

  const diet: DietSnapshotInput = { phases };
  const tc = num(root.targetCalories);
  if (tc != null) diet.targetCalories = tc;
  const tp = num(root.targetProteinG);
  if (tp != null) diet.targetProteinG = tp;
  const tcarb = num(root.targetCarbsG);
  if (tcarb != null) diet.targetCarbsG = tcarb;
  const tf = num(root.targetFatG);
  if (tf != null) diet.targetFatG = tf;
  return diet;
}

/* ----------------------------- HTTP ----------------------------- */

/** PUT /user-plan/coach/{id}/snapshot/workout */
export async function putUserPlanWorkoutSnapshot(
  userPlanId: string,
  workout: WorkoutSnapshotInput,
): Promise<unknown> {
  if (!userPlanId.trim()) throw new Error("شناسه برنامه کاربر نامعتبر است");
  if (!workout.phases?.length) {
    throw new Error("قالب ورزشی فاز ندارد؛ ابتدا فاز و روز بسازید");
  }
  const { data } = await apiClient.put(
    `/user-plan/coach/${encodeURIComponent(userPlanId)}/snapshot/workout`,
    { workout },
  );
  return data;
}

/** PUT /user-plan/coach/{id}/snapshot/diet */
export async function putUserPlanDietSnapshot(
  userPlanId: string,
  diet: DietSnapshotInput,
): Promise<unknown> {
  if (!userPlanId.trim()) throw new Error("شناسه برنامه کاربر نامعتبر است");
  if (!diet.phases?.length) {
    throw new Error("قالب غذایی فاز ندارد؛ ابتدا فاز و روز بسازید");
  }
  const { data } = await apiClient.put(
    `/user-plan/coach/${encodeURIComponent(userPlanId)}/snapshot/diet`,
    { diet },
  );
  return data;
}

/**
 * Load published/draft template by id+kind, map phases, PUT snapshot.
 */
export async function applyTemplateSnapshotToUserPlan(params: {
  userPlanId: string;
  templateId: string;
  kind: PlanKind;
}): Promise<{ kind: PlanKind; phaseCount: number }> {
  const detail = await fetchMyTemplatePlanById(params.templateId, params.kind);
  if (params.kind === "workout") {
    const workout = buildWorkoutSnapshotFromTemplateRaw(detail.raw);
    if (!workout.phases.length) {
      throw new Error("این قالب ورزشی فازی ندارد");
    }
    await putUserPlanWorkoutSnapshot(params.userPlanId, workout);
    return { kind: "workout", phaseCount: workout.phases.length };
  }
  const diet = buildDietSnapshotFromTemplateRaw(detail.raw);
  if (!diet.phases.length) {
    throw new Error("این قالب غذایی فازی ندارد");
  }
  await putUserPlanDietSnapshot(params.userPlanId, diet);
  return { kind: "diet", phaseCount: diet.phases.length };
}
