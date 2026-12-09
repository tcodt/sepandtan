import { apiClient } from "@/lib/api/client";
import type {
  CoachTemplatePlan,
  CoachTemplatePlansFilters,
  CreateDietPlanInput,
  CreateWorkoutPlanInput,
  PlanKind,
  UpdateDietPlanInput,
  UpdateWorkoutPlanInput,
} from "./types";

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
  if (v === "true" || v === 1 || v === "1") return true;
  return false;
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) {
    const s = asString(v);
    return s ? [s] : [];
  }
  return v
    .map((x) => {
      if (typeof x === "string") return x.trim();
      if (x && typeof x === "object") {
        return asString((x as Record<string, unknown>).url);
      }
      return null;
    })
    .filter((x): x is string => Boolean(x));
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "workoutPlans",
    "dietPlans",
    "plans",
    "data",
    "items",
    "results",
    "list",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return extractList(root.data);
  }
  return [];
}

export function mapTemplatePlan(
  raw: unknown,
  kind: PlanKind,
): CoachTemplatePlan | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title);
  if (!id || !title) return null;

  return {
    id,
    kind,
    title,
    description: asString(r.description),
    coverImage: asStringArray(r.coverImage),
    price: num(r.price) ?? 0,
    discountPrice: num(r.discountPrice),
    isPublished: asBool(r.isPublished),
    durationWeeks: num(r.durationWeeks),
    avgRating: num(r.avgRating),
    countRating: num(r.countRating),
    createdAt: asString(r.createdAt),
    updatedAt: asString(r.updatedAt),
  };
}

function cleanBody(input: Record<string, unknown>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && !v.trim()) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    body[k] = v;
  }
  return body;
}

/** GET /workout/plan/my */
export async function fetchMyWorkoutPlans(params?: {
  page?: number;
  limit?: number;
}): Promise<CoachTemplatePlan[]> {
  const { data } = await apiClient.get("/workout/plan/my", {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 50,
    },
  });
  return extractList(data)
    .map((x) => mapTemplatePlan(x, "workout"))
    .filter((x): x is CoachTemplatePlan => x !== null);
}

/** GET /diet/plan/my */
export async function fetchMyDietPlans(params?: {
  page?: number;
  limit?: number;
}): Promise<CoachTemplatePlan[]> {
  const { data } = await apiClient.get("/diet/plan/my", {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 50,
    },
  });
  return extractList(data)
    .map((x) => mapTemplatePlan(x, "diet"))
    .filter((x): x is CoachTemplatePlan => x !== null);
}

/** Unified list for coach plans screen */
export async function fetchMyTemplatePlans(
  filters: CoachTemplatePlansFilters = {},
): Promise<CoachTemplatePlan[]> {
  const kind = filters.kind ?? "all";
  const limit = filters.limit ?? 50;
  const page = filters.page ?? 1;

  const tasks: Promise<CoachTemplatePlan[]>[] = [];
  if (kind === "all" || kind === "workout") {
    tasks.push(fetchMyWorkoutPlans({ page, limit }));
  }
  if (kind === "all" || kind === "diet") {
    tasks.push(fetchMyDietPlans({ page, limit }));
  }

  const results = await Promise.allSettled(tasks);
  let items: CoachTemplatePlan[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") items = items.concat(r.value);
  }

  if (filters.published === "published") {
    items = items.filter((p) => p.isPublished);
  } else if (filters.published === "draft") {
    items = items.filter((p) => !p.isPublished);
  }

  items.sort((a, b) => {
    const ta = a.updatedAt || a.createdAt || "";
    const tb = b.updatedAt || b.createdAt || "";
    return tb.localeCompare(ta);
  });

  return items;
}

/** POST /workout/plan */
export async function createWorkoutPlan(
  input: CreateWorkoutPlanInput,
): Promise<CoachTemplatePlan> {
  const body = cleanBody({
    title: input.title.trim(),
    coverImage: input.coverImage,
    price: input.price,
    description: input.description?.trim(),
    discountPrice: input.discountPrice,
    minAge: input.minAge,
    maxAge: input.maxAge,
    note: input.note?.trim(),
    durationWeeks: input.durationWeeks,
    source: input.source ?? "COACH",
    trainingGoalId: input.trainingGoalId,
    activityLevel: input.activityLevel,
    experienceLevel: input.experienceLevel,
    gender: input.gender,
    trainingLocation: input.trainingLocation,
  });
  if (!body.title) throw new Error("عنوان الزامی است");
  if (!Array.isArray(body.coverImage) || body.coverImage.length === 0) {
    throw new Error("حداقل یک تصویر کاور الزامی است");
  }
  if (typeof body.price !== "number") throw new Error("قیمت الزامی است");

  const { data } = await apiClient.post("/workout/plan", body);
  const mapped = mapTemplatePlan(data, "workout");
  if (!mapped) throw new Error("پاسخ ساخت برنامه تمرینی نامعتبر است");
  return mapped;
}

/** POST /diet/plan */
export async function createDietPlan(
  input: CreateDietPlanInput,
): Promise<CoachTemplatePlan> {
  const body = cleanBody({
    title: input.title.trim(),
    coverImage: input.coverImage,
    price: input.price,
    description: input.description?.trim(),
    discountPrice: input.discountPrice,
    discountExpired: input.discountExpired,
    trainingGoalId: input.trainingGoalId,
    targetCalories: input.targetCalories,
    targetProteinG: input.targetProteinG,
    targetCarbsG: input.targetCarbsG,
    targetFatG: input.targetFatG,
    minAge: input.minAge,
    maxAge: input.maxAge,
    note: input.note?.trim(),
    durationWeeks: input.durationWeeks,
    source: input.source ?? "COACH",
    gender: input.gender,
  });
  if (!body.title) throw new Error("عنوان الزامی است");
  if (!Array.isArray(body.coverImage) || body.coverImage.length === 0) {
    throw new Error("حداقل یک تصویر کاور الزامی است");
  }
  if (typeof body.price !== "number") throw new Error("قیمت الزامی است");

  const { data } = await apiClient.post("/diet/plan", body);
  const mapped = mapTemplatePlan(data, "diet");
  if (!mapped) throw new Error("پاسخ ساخت برنامه غذایی نامعتبر است");
  return mapped;
}

/** PUT /workout/plan/{id} */
export async function updateWorkoutPlan(
  id: string,
  input: UpdateWorkoutPlanInput,
): Promise<CoachTemplatePlan> {
  const body = cleanBody({ ...input } as Record<string, unknown>);
  const { data } = await apiClient.put(
    `/workout/plan/${encodeURIComponent(id)}`,
    body,
  );
  const mapped = mapTemplatePlan(data, "workout");
  if (!mapped) throw new Error("پاسخ ویرایش برنامه تمرینی نامعتبر است");
  return mapped;
}

/** PUT /diet/plan/{id} */
export async function updateDietPlan(
  id: string,
  input: UpdateDietPlanInput,
): Promise<CoachTemplatePlan> {
  const body = cleanBody({ ...input } as Record<string, unknown>);
  const { data } = await apiClient.put(
    `/diet/plan/${encodeURIComponent(id)}`,
    body,
  );
  const mapped = mapTemplatePlan(data, "diet");
  if (!mapped) throw new Error("پاسخ ویرایش برنامه غذایی نامعتبر است");
  return mapped;
}

/** DELETE /workout/plan/{id} or /diet/plan/{id} */
export async function deleteTemplatePlan(
  id: string,
  kind: PlanKind,
): Promise<void> {
  const base = kind === "workout" ? "/workout/plan" : "/diet/plan";
  await apiClient.delete(`${base}/${encodeURIComponent(id)}`);
}

/** PATCH .../publish — toggle */
export async function togglePublishTemplatePlan(
  id: string,
  kind: PlanKind,
): Promise<CoachTemplatePlan | null> {
  const base = kind === "workout" ? "/workout/plan" : "/diet/plan";
  const { data } = await apiClient.patch(
    `${base}/${encodeURIComponent(id)}/publish`,
  );
  return mapTemplatePlan(data, kind);
}

/** GET /workout/plan/my/{id} or /diet/plan/my/{id} */
export async function fetchMyTemplatePlanById(
  id: string,
  kind: PlanKind,
): Promise<CoachTemplatePlan & { raw: Record<string, unknown> }> {
  const path =
    kind === "workout"
      ? `/workout/plan/my/${encodeURIComponent(id)}`
      : `/diet/plan/my/${encodeURIComponent(id)}`;
  const { data } = await apiClient.get(path);
  const mapped = mapTemplatePlan(data, kind);
  if (!mapped) throw new Error("برنامه پیدا نشد");
  return {
    ...mapped,
    raw: (data ?? {}) as Record<string, unknown>,
  };
}
