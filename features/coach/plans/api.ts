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
  if (v && typeof v === "object" && "value" in (v as object)) {
    return asString((v as { value: unknown }).value);
  }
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
        const o = x as Record<string, unknown>;
        return asString(o.url) ?? asString(o.path) ?? asString(o.src);
      }
      return null;
    })
    .filter((x): x is string => Boolean(x));
}

/**
 * Nest / gateway often wraps: { data }, { plan }, { workoutPlan }, …
 * or returns a bare WorkoutPlanEntity.
 */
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
    asString(r.id) ||
    asString(r._id) ||
    asString(r.planId) ||
    asString(r.title)
  ) {
    return r;
  }
  for (const key of [
    "data",
    "plan",
    "workoutPlan",
    "dietPlan",
    "result",
    "item",
    "entity",
    "payload",
    "body",
  ]) {
    if (r[key] != null) {
      const u = unwrapEntity(r[key]);
      if (u) return u;
    }
  }
  return r;
}

function deepFindId(raw: unknown, depth = 0): string | null {
  if (depth > 5 || raw == null) return null;
  if (typeof raw === "string" && raw.length >= 8) return raw;
  if (typeof raw !== "object") return null;
  if (Array.isArray(raw)) {
    for (const x of raw) {
      const id = deepFindId(x, depth + 1);
      if (id) return id;
    }
    return null;
  }
  const r = raw as Record<string, unknown>;
  for (const key of ["id", "_id", "planId", "workoutPlanId", "dietPlanId"]) {
    const s = asString(r[key]);
    if (s) return s;
  }
  for (const v of Object.values(r)) {
    if (v && typeof v === "object") {
      const id = deepFindId(v, depth + 1);
      if (id) return id;
    }
  }
  return null;
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  // Swagger: PaginatedWorkoutPlanSummaryEntity.workoutPlans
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
  fallback?: {
    title?: string;
    price?: number;
    coverImage?: string[];
  },
): CoachTemplatePlan | null {
  const r = unwrapEntity(raw);
  if (!r) return null;

  const id =
    asString(r.id) ?? asString(r._id) ?? asString(r.planId) ?? deepFindId(raw);
  const title =
    asString(r.title) ??
    (fallback?.title?.trim() ? fallback.title.trim() : null);
  if (!id || !title) return null;

  const covers = asStringArray(r.coverImage);
  return {
    id,
    kind,
    title,
    description: asString(r.description),
    coverImage: covers.length > 0 ? covers : (fallback?.coverImage ?? []),
    price: num(r.price) ?? fallback?.price ?? 0,
    discountPrice: num(r.discountPrice),
    isPublished: asBool(r.isPublished),
    durationWeeks: num(r.durationWeeks),
    avgRating: num(r.avgRating),
    countRating: num(r.countRating),
    dietPlanId: asString(r.dietPlanId),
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

function fallbackPlan(
  kind: PlanKind,
  id: string,
  input: {
    title: string;
    price: number;
    coverImage: string[];
    description?: string;
    discountPrice?: number;
    durationWeeks?: number;
  },
): CoachTemplatePlan {
  return {
    id,
    kind,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    coverImage: input.coverImage,
    price: input.price,
    discountPrice: input.discountPrice ?? null,
    isPublished: false,
    durationWeeks: input.durationWeeks ?? null,
    avgRating: null,
    countRating: null,
    dietPlanId: null,
    createdAt: null,
    updatedAt: null,
  };
}

/** GET /workout/plan/my → PaginatedWorkoutPlanSummaryEntity.workoutPlans */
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

/**
 * After create, if body is empty/partial but HTTP 2xx,
 * recover by listing /my and matching title (newest first).
 */
async function recoverCreatedPlan(
  kind: PlanKind,
  title: string,
): Promise<CoachTemplatePlan | null> {
  try {
    const list =
      kind === "workout"
        ? await fetchMyWorkoutPlans({ page: 1, limit: 20 })
        : await fetchMyDietPlans({ page: 1, limit: 20 });
    const exact = list.find((p) => p.title === title.trim());
    if (exact) return exact;
    return list[0] ?? null;
  } catch {
    return null;
  }
}

/** POST /workout/plan — CreateWorkoutPlanDto (title, coverImage, price required) */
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
    dietPlanId: input.dietPlanId || undefined,
  });
  if (!body.title) throw new Error("عنوان الزامی است");
  if (!Array.isArray(body.coverImage) || body.coverImage.length === 0) {
    throw new Error("حداقل یک تصویر کاور الزامی است");
  }
  if (typeof body.price !== "number" || Number.isNaN(body.price)) {
    throw new Error("قیمت الزامی است");
  }

  const { data, status } = await apiClient.post("/workout/plan", body);

  const fb = {
    title: input.title,
    price: input.price,
    coverImage: input.coverImage,
    description: input.description,
    discountPrice: input.discountPrice,
    durationWeeks: input.durationWeeks,
  };

  const mapped = mapTemplatePlan(data, "workout", fb);
  if (mapped) return mapped;

  const idOnly = deepFindId(data);
  if (idOnly) return fallbackPlan("workout", idOnly, fb);

  if (status >= 200 && status < 300) {
    const recovered = await recoverCreatedPlan("workout", input.title);
    if (recovered) return recovered;
  }

  throw new Error("پاسخ ساخت برنامه تمرینی نامعتبر است");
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
  if (typeof body.price !== "number" || Number.isNaN(body.price)) {
    throw new Error("قیمت الزامی است");
  }

  const { data, status } = await apiClient.post("/diet/plan", body);

  const fb = {
    title: input.title,
    price: input.price,
    coverImage: input.coverImage,
    description: input.description,
    discountPrice: input.discountPrice,
    durationWeeks: input.durationWeeks,
  };

  const mapped = mapTemplatePlan(data, "diet", fb);
  if (mapped) return mapped;

  const idOnly = deepFindId(data);
  if (idOnly) return fallbackPlan("diet", idOnly, fb);

  if (status >= 200 && status < 300) {
    const recovered = await recoverCreatedPlan("diet", input.title);
    if (recovered) return recovered;
  }

  throw new Error("پاسخ ساخت برنامه غذایی نامعتبر است");
}

/** PUT /workout/plan/{id} */
export async function updateWorkoutPlan(
  id: string,
  input: UpdateWorkoutPlanInput,
): Promise<CoachTemplatePlan> {
  const { dietPlanId, ...rest } = input;
  const body = cleanBody({ ...rest } as Record<string, unknown>);
  // Explicit null clears the linked diet plan (swagger dietPlanId)
  if (dietPlanId === null) {
    body.dietPlanId = null;
  } else if (typeof dietPlanId === "string" && dietPlanId.trim()) {
    body.dietPlanId = dietPlanId.trim();
  }
  const { data } = await apiClient.put(
    `/workout/plan/${encodeURIComponent(id)}`,
    body,
  );
  const mapped = mapTemplatePlan(data, "workout", {
    title: input.title,
    price: input.price,
    coverImage: input.coverImage,
  });
  if (!mapped) {
    return fallbackPlan("workout", id, {
      title: input.title ?? "برنامه",
      price: input.price ?? 0,
      coverImage: input.coverImage ?? [],
      description: input.description,
      discountPrice: input.discountPrice,
      durationWeeks: input.durationWeeks,
    });
  }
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
  const mapped = mapTemplatePlan(data, "diet", {
    title: input.title,
    price: input.price,
    coverImage: input.coverImage,
  });
  if (!mapped) {
    return fallbackPlan("diet", id, {
      title: input.title ?? "برنامه",
      price: input.price ?? 0,
      coverImage: input.coverImage ?? [],
      description: input.description,
      discountPrice: input.discountPrice,
      durationWeeks: input.durationWeeks,
    });
  }
  return mapped;
}

export async function deleteTemplatePlan(
  id: string,
  kind: PlanKind,
): Promise<void> {
  const base = kind === "workout" ? "/workout/plan" : "/diet/plan";
  await apiClient.delete(`${base}/${encodeURIComponent(id)}`);
}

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
  const raw = unwrapEntity(data) ?? ((data ?? {}) as Record<string, unknown>);
  return { ...mapped, raw };
}
