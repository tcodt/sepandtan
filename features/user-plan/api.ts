import { apiClient } from "@/lib/api/client";
import { asArray, asNumber, asString } from "@/features/catalog/utils";
import type {
  ActivateUserPlanInput,
  UpdateUserPlanDatesInput,
  CoachUserPlanDetail,
  CoachUserPlanFilters,
  CoachUserPlanListItem,
  CoachUserPlansResponse,
  CurrentUserPlan,
  UserPlanCoachRef,
  UserPlanListItem,
  UserPlanSource,
  UserPlanStatus,
  UserPlanType,
  UserPlanUserRef,
} from "./types";

function asNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return asString(value);
}

function asNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return asNumber(value);
}

function mapCoach(raw: unknown): UserPlanCoachRef | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const name = asString(r.name) ?? asString(r.fullName);
  if (!id || !name) return null;
  return {
    id,
    name,
    slug: asNullableString(r.slug),
  };
}

export function mapCurrentUserPlan(raw: unknown): CurrentUserPlan | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title);
  if (!id || !title) return null;

  return {
    id,
    title,
    status: (asString(r.status) ?? "DRAFT") as UserPlanStatus,
    type: (asString(r.type) ?? "ALL") as UserPlanType,
    source: (asString(r.source) as UserPlanSource | null) ?? null,
    startDate: asNullableString(r.startDate),
    endDate: asNullableString(r.endDate),
    activatedAt: asNullableString(r.activatedAt),
    coach: mapCoach(r.coach),
    hasWorkout: Boolean(r.hasWorkout),
    hasDiet: Boolean(r.hasDiet),
    currentWeek: asNullableNumber(r.currentWeek),
    isStarted: Boolean(r.isStarted),
    isExpired: Boolean(r.isExpired),
  };
}

export function mapUserPlanListItem(raw: unknown): UserPlanListItem | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title);
  if (!id || !title) return null;

  return {
    id,
    title,
    status: (asString(r.status) ?? "DRAFT") as UserPlanStatus,
    type: (asString(r.type) ?? "ALL") as UserPlanType,
    source: (asString(r.source) as UserPlanSource | null) ?? null,
    startDate: asNullableString(r.startDate),
    endDate: asNullableString(r.endDate),
    activatedAt: asNullableString(r.activatedAt),
    coach: mapCoach(r.coach),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const root = (data ?? {}) as Record<string, unknown>;
  for (const key of ["plans", "data", "items", "results"]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return asArray(data);
}

/** GET /user-plan/my/current */
export async function fetchCurrentUserPlan(): Promise<CurrentUserPlan | null> {
  const { data } = await apiClient.get("/user-plan/my/current");
  const root = (data ?? {}) as Record<string, unknown>;
  // shape: { plan: CurrentUserPlan | null } or direct entity
  const planRaw = root.plan !== undefined ? root.plan : data;
  if (!planRaw) return null;
  return mapCurrentUserPlan(planRaw);
}

/** GET /user-plan/my */
export async function fetchMyUserPlans(): Promise<UserPlanListItem[]> {
  const { data } = await apiClient.get("/user-plan/my");
  return extractList(data)
    .map(mapUserPlanListItem)
    .filter((p): p is UserPlanListItem => p !== null);
}

/** GET /user-plan/{planId}/workout */
export async function fetchUserPlanWorkout(
  planId: string,
  params?: { week?: number; phaseId?: string },
): Promise<unknown> {
  const { data } = await apiClient.get(
    `/user-plan/${encodeURIComponent(planId)}/workout`,
    { params },
  );
  return data;
}

/** GET /user-plan/{planId}/diet */
export async function fetchUserPlanDiet(
  planId: string,
  params?: { week?: number; phaseId?: string },
): Promise<unknown> {
  const { data } = await apiClient.get(
    `/user-plan/${encodeURIComponent(planId)}/diet`,
    { params },
  );
  return data;
}

/** POST /user-plan/coach/{id}/activate — coach only */
export async function activateUserPlanAsCoach(
  id: string,
  input: ActivateUserPlanInput = {},
): Promise<unknown> {
  const { data } = await apiClient.post(
    `/user-plan/coach/${encodeURIComponent(id)}/activate`,
    input,
  );
  return data;
}

/** PATCH /user-plan/coach/{id}/cancel */
export async function cancelUserPlanAsCoach(id: string): Promise<unknown> {
  const { data } = await apiClient.patch(
    `/user-plan/coach/${encodeURIComponent(id)}/cancel`,
  );
  return data;
}

/** PATCH /user-plan/coach/{id}/dates — UpdatePlanDatesDto */
export async function updateUserPlanDatesAsCoach(
  id: string,
  input: UpdateUserPlanDatesInput,
): Promise<{ id: string; startDate: string | null; endDate: string | null }> {
  if (!id?.trim()) throw new Error("شناسه برنامه نامعتبر است");
  const body: Record<string, string> = {};
  if (input.startDate?.trim())
    body.startDate = input.startDate.trim().slice(0, 10);
  if (input.endDate?.trim()) body.endDate = input.endDate.trim().slice(0, 10);
  if (!body.startDate && !body.endDate) {
    throw new Error("حداقل یکی از تاریخ شروع یا پایان را وارد کنید");
  }
  const { data } = await apiClient.patch(
    `/user-plan/coach/${encodeURIComponent(id)}/dates`,
    body,
  );
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    id: (typeof r.id === "string" && r.id) || id,
    startDate:
      typeof r.startDate === "string" ? r.startDate : (body.startDate ?? null),
    endDate: typeof r.endDate === "string" ? r.endDate : (body.endDate ?? null),
  };
}

function mapUserRef(raw: unknown): UserPlanUserRef | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const name = asString(r.name) ?? asString(r.fullName);
  if (!id || !name) return null;
  return {
    id,
    name,
    avatar: asNullableString(r.avatar) ?? asNullableString(r.avatarUrl),
  };
}

function mapCoachUserPlanListItem(raw: unknown): CoachUserPlanListItem | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title);
  const user = mapUserRef(r.user);
  if (!id || !title || !user) return null;

  return {
    id,
    title,
    status: (asString(r.status) ?? "DRAFT") as CoachUserPlanListItem["status"],
    type: (asString(r.type) ?? "ALL") as CoachUserPlanListItem["type"],
    source: (asString(r.source) as CoachUserPlanListItem["source"]) ?? null,
    startDate: asNullableString(r.startDate),
    endDate: asNullableString(r.endDate),
    activatedAt: asNullableString(r.activatedAt),
    requestId: asNullableString(r.requestId),
    createdAt: asString(r.createdAt) ?? "",
    user,
  };
}

function mapPagination(
  root: Record<string, unknown>,
  page: number,
  limit: number,
  count: number,
) {
  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = asNumber(pag.total) ?? count;
  const totalPages =
    asNumber(pag.totalPages) ?? Math.max(1, Math.ceil(total / limit) || 1);
  return {
    page: asNumber(pag.page) ?? page,
    limit,
    total,
    totalPages,
  };
}

/** GET /user-plan/coach */
export async function fetchCoachUserPlans(
  filters: CoachUserPlanFilters = {},
): Promise<CoachUserPlansResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 50;

  const params: Record<string, string | number> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };
  if (filters.status && filters.status !== "ALL") {
    params.status = filters.status;
  }

  const { data } = await apiClient.get("/user-plan/coach", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const list = extractList(data).length
    ? extractList(data)
    : asArray(root.plans);

  const items = list
    .map(mapCoachUserPlanListItem)
    .filter((x): x is CoachUserPlanListItem => x !== null);

  return {
    data: items,
    pagination: mapPagination(root, page, limit, items.length),
  };
}

/** GET /user-plan/coach/{id} */
export async function fetchCoachUserPlanDetail(
  id: string,
): Promise<CoachUserPlanDetail> {
  if (!id?.trim()) throw new Error("شناسه برنامه نامعتبر است");
  const { data } = await apiClient.get(
    `/user-plan/coach/${encodeURIComponent(id)}`,
  );
  const r = (data ?? {}) as Record<string, unknown>;
  const planId = asString(r.id);
  const title = asString(r.title);
  const user = mapUserRef(r.user);
  if (!planId || !title || !user) {
    throw new Error("پاسخ جزئیات برنامه نامعتبر است");
  }
  return {
    id: planId,
    title,
    status: (asString(r.status) ?? "DRAFT") as CoachUserPlanDetail["status"],
    type: (asString(r.type) ?? "ALL") as CoachUserPlanDetail["type"],
    startDate: asNullableString(r.startDate),
    endDate: asNullableString(r.endDate),
    user,
    snapshotExercise: r.snapshotExercise ?? null,
    snapshotDiet: r.snapshotDiet ?? null,
  };
}

/** POST /user-plan/coach/from-request/{requestId} */
export async function createDraftFromRequest(
  requestId: string,
): Promise<{ id: string } | unknown> {
  if (!requestId?.trim()) throw new Error("شناسه درخواست نامعتبر است");
  const { data } = await apiClient.post(
    `/user-plan/coach/from-request/${encodeURIComponent(requestId)}`,
  );
  return data;
}
