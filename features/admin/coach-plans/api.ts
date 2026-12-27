import { apiClient } from "@/lib/api/client";
import type {
  AdminCoachPlanSummary,
  AdminCoachPlansFilters,
  AdminCoachPlansResponse,
} from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (v === true || v === "true" || v === 1 || v === "1") return true;
  return false;
}

function firstImage(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (Array.isArray(v) && v.length > 0) return asString(v[0]);
  return null;
}

function extractList(data: unknown, keys: string[]): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of keys) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  for (const key of ["data", "items", "results", "plans"]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return extractList(root.data, keys);
  }
  return [];
}

function paginate(
  root: Record<string, unknown>,
  itemsLen: number,
  page: number,
  limit: number,
) {
  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total, itemsLen);
  const totalPages =
    num(pag.totalPages, 0) ||
    Math.max(1, Math.ceil(total / Math.max(limit, 1)));
  const currentPage = num(pag.page, page) || page;
  return {
    page: currentPage,
    limit,
    total,
    totalPages,
    nextPage: currentPage < totalPages ? currentPage + 1 : null,
    prevPage: currentPage > 1 ? currentPage - 1 : null,
  };
}

function mapPlan(
  raw: unknown,
  kind: "workout" | "diet",
): AdminCoachPlanSummary | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id =
    asString(r.id) || asString(r.planId) || asString(r._id) || asString(r.uuid);
  const title = asString(r.title) || asString(r.name);
  if (!id || !title) return null;

  const coach = (r.coach ?? {}) as Record<string, unknown>;
  const coachUser = (coach.user ?? r.user ?? {}) as Record<string, unknown>;

  return {
    id,
    title,
    coverImage: firstImage(r.coverImage) || firstImage(r.image),
    price: num(r.price, 0),
    discountPrice:
      r.discountPrice === null || r.discountPrice === undefined
        ? null
        : num(r.discountPrice),
    avgRating: num(r.avgRating, 0),
    countRating: num(r.countRating, 0),
    isPublished: asBool(r.isPublished),
    durationWeeks:
      r.durationWeeks === null || r.durationWeeks === undefined
        ? null
        : num(r.durationWeeks),
    trainingDaysPerWeek:
      r.trainingDaysPerWeek === null || r.trainingDaysPerWeek === undefined
        ? null
        : num(r.trainingDaysPerWeek),
    coachId: asString(r.coachId) || asString(coach.id),
    coachName:
      asString(coach.title) ||
      asString(coach.name) ||
      asString(coachUser.name) ||
      asString(r.coachName),
    source: asString(r.source),
    createdAt: asString(r.createdAt) || "",
    kind,
  };
}

function buildParams(filters: AdminCoachPlansFilters) {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const params: Record<string, string | number | boolean> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.title?.trim()) params.title = filters.title.trim();
  if (filters.coachId?.trim()) params.coachId = filters.coachId.trim();
  if (filters.gender && filters.gender !== "ALL")
    params.gender = filters.gender;
  if (filters.source && filters.source !== "ALL")
    params.source = filters.source;
  if (filters.isPublished !== undefined && filters.isPublished !== "ALL") {
    params.isPublished = filters.isPublished;
  }
  return { page, limit, params };
}

/** GET /workout/plan/admin */
export async function fetchAdminWorkoutPlans(
  filters: AdminCoachPlansFilters = {},
): Promise<AdminCoachPlansResponse> {
  const { page, limit, params } = buildParams(filters);
  const { data } = await apiClient.get("/workout/plan/admin", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data, ["workoutPlans", "workoutPlan", "plans"])
    .map((x) => mapPlan(x, "workout"))
    .filter((x): x is AdminCoachPlanSummary => x !== null);
  return { data: items, pagination: paginate(root, items.length, page, limit) };
}

/** GET /diet/plan/admin */
export async function fetchAdminDietPlans(
  filters: AdminCoachPlansFilters = {},
): Promise<AdminCoachPlansResponse> {
  const { page, limit, params } = buildParams(filters);
  // diet admin has no gender in swagger — omit if present
  const { gender: _g, ...dietParams } = params as Record<
    string,
    string | number | boolean
  > & { gender?: string };
  void _g;
  const { data } = await apiClient.get("/diet/plan/admin", {
    params: dietParams,
  });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data, ["dietPlans", "dietPlan", "plans"])
    .map((x) => mapPlan(x, "diet"))
    .filter((x): x is AdminCoachPlanSummary => x !== null);
  return { data: items, pagination: paginate(root, items.length, page, limit) };
}

/** GET /diet/plan/admin/{id} */
export async function fetchAdminDietPlanById(
  id: string,
): Promise<AdminCoachPlanSummary | null> {
  if (!id?.trim()) return null;
  const { data } = await apiClient.get(
    `/diet/plan/admin/${encodeURIComponent(id)}`,
  );
  return mapPlan(data, "diet");
}

/** GET /workout/plan/id/{id} */
export async function fetchAdminWorkoutPlanById(
  id: string,
): Promise<AdminCoachPlanSummary | null> {
  if (!id?.trim()) return null;
  const { data } = await apiClient.get(
    `/workout/plan/id/${encodeURIComponent(id)}`,
  );
  return mapPlan(data, "workout");
}

/**
 * PATCH /workout/plan/{id}/publish | PATCH /diet/plan/{id}/publish
 * Swagger: no request body; server toggles isPublished (Coach-tagged route).
 * Some backends accept optional { isPublished } — send when provided.
 * Fallback: POST same path if PATCH returns 404/405.
 */
export async function publishAdminCoachPlan(
  id: string,
  kind: "workout" | "diet",
  nextPublished?: boolean,
): Promise<void> {
  const planId = id?.trim();
  if (!planId) throw new Error("شناسه نامعتبر است");

  const base = kind === "workout" ? "/workout/plan" : "/diet/plan";
  // Do not over-encode UUIDs; encodeURIComponent is safe for both UUID and slug ids
  const path = `${base}/${encodeURIComponent(planId)}/publish`;
  const body =
    typeof nextPublished === "boolean" ? { isPublished: nextPublished } : {};

  try {
    await apiClient.patch(path, body);
    return;
  } catch (err: unknown) {
    const status =
      err &&
      typeof err === "object" &&
      "response" in err &&
      (err as { response?: { status?: number } }).response?.status;

    // Method / route variants seen on some Nest builds
    if (status === 404 || status === 405) {
      try {
        await apiClient.post(path, body);
        return;
      } catch (err2: unknown) {
        const status2 =
          err2 &&
          typeof err2 === "object" &&
          "response" in err2 &&
          (err2 as { response?: { status?: number } }).response?.status;
        if (status2 === 404) {
          throw new Error(
            "مسیر انتشار روی سرور پیدا نشد. مسیر مورد انتظار: " +
              `${base}/{id}/publish`,
          );
        }
        throw err2;
      }
    }
    throw err;
  }
}

/** DELETE /workout/plan/{id} | DELETE /diet/plan/{id} */
export async function deleteAdminCoachPlan(
  id: string,
  kind: "workout" | "diet",
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  const base = kind === "workout" ? "/workout/plan" : "/diet/plan";
  await apiClient.delete(`${base}/${encodeURIComponent(id)}`);
}
