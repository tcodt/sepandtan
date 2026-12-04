import { apiClient } from "@/lib/api/client";
import type {
  CoachPlanRequest,
  CoachPlanRequestFilters,
  CoachPlanRequestsResponse,
  CoachRequestClientProfile,
  PlanRequestStatus,
  RejectPlanRequestInput,
} from "./types";

const STATUSES: PlanRequestStatus[] = [
  "PENDING",
  "ACCEPTED",
  "PAID",
  "DELIVERED",
  "REJECTED",
  "CANCELLED",
];

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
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

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "requests",
    "planRequests",
    "planRequest",
    "data",
    "items",
    "results",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return extractList(root.data);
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
  const total = typeof pag.total === "number" ? pag.total : itemsLen;
  const totalPages =
    (typeof pag.totalPages === "number" && pag.totalPages) ||
    Math.max(1, Math.ceil(total / Math.max(limit, 1)));
  const currentPage = (typeof pag.page === "number" && pag.page) || page;
  return {
    page: currentPage,
    limit,
    total,
    totalPages,
    nextPage: currentPage < totalPages ? currentPage + 1 : null,
    prevPage: currentPage > 1 ? currentPage - 1 : null,
  };
}

function normalizeStatus(raw: unknown): PlanRequestStatus {
  const s = asString(raw)?.toUpperCase();
  if (s && STATUSES.includes(s as PlanRequestStatus)) {
    return s as PlanRequestStatus;
  }
  return "PENDING";
}

function mapClient(raw: unknown): CoachRequestClientProfile | null {
  if (raw == null || typeof raw !== "object") return null;
  const u = raw as Record<string, unknown>;
  const profile = (u.profile ?? u.userProfile ?? u) as Record<string, unknown>;

  return {
    name: asString(u.name) || asString(profile.name),
    avatar: asString(u.avatar) || asString(profile.avatar),
    phone: asString(u.phone) || asString(profile.phone),
    gender: asString(profile.gender) || asString(u.gender),
    birthDate: asString(profile.birthDate) || asString(profile.birthday),
    heightCm: num(profile.heightCm ?? profile.height),
    weightKg: num(profile.weightKg ?? profile.weight),
    fitnessLevel:
      asString(profile.fitnessLevel) ||
      asString(profile.level) ||
      asString(profile.experienceLevel),
    injuries: asString(profile.injuries) || asString(profile.injury),
    diseases: asString(profile.diseases) || asString(profile.disease),
    allergies: asString(profile.allergies) || asString(profile.allergy),
    foodRestrictions:
      asString(profile.foodRestrictions) ||
      asString(profile.dietaryRestrictions),
    goals: asString(profile.goals) || asString(profile.goal),
  };
}

function mapImages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((x) => {
      if (typeof x === "string") return x.trim();
      if (x && typeof x === "object") {
        return asString((x as Record<string, unknown>).url);
      }
      return null;
    })
    .filter((x): x is string => Boolean(x));
}

export function mapCoachPlanRequest(raw: unknown): CoachPlanRequest | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const coach = (r.coach as Record<string, unknown> | undefined) ?? undefined;
  const coachId = asString(r.coachId) || asString(coach?.id);
  if (!id || !coachId) return null;

  const user = (r.user ?? r.client ?? {}) as Record<string, unknown>;
  const client = mapClient(Object.keys(user).length ? user : r.profile);
  //   const userId =
  //     asString(r.userId) || asString(user.id) || asString(client?.name && null);

  return {
    id,
    coachId,
    userId: asString(r.userId) || asString(user.id),
    status: normalizeStatus(r.status),
    note: asString(r.note) || asString(r.message),
    rejectionReason: asString(r.rejectionReason) || asString(r.reason),
    workoutTemplateId: asString(r.workoutTemplateId),
    dietTemplateId: asString(r.dietTemplateId),
    images: mapImages(r.images),
    payableUntil: asString(r.payableUntil),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt),
    clientName:
      client?.name ||
      asString(r.clientName) ||
      asString(r.userName) ||
      asString(user.name),
    client,
  };
}

/** GET /plan-request/coach */
export async function fetchCoachPlanRequests(
  filters: CoachPlanRequestFilters = {},
): Promise<CoachPlanRequestsResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const params: Record<string, string | number> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };
  if (filters.status && filters.status !== "ALL") {
    params.status = filters.status;
  }

  const { data } = await apiClient.get("/plan-request/coach", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data)
    .map(mapCoachPlanRequest)
    .filter((x): x is CoachPlanRequest => x !== null);

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/** GET /plan-request/coach/{id} */
export async function fetchCoachPlanRequestById(
  id: string,
): Promise<CoachPlanRequest> {
  if (!id?.trim()) throw new Error("شناسه درخواست نامعتبر است");
  const { data } = await apiClient.get(
    `/plan-request/coach/${encodeURIComponent(id)}`,
  );
  const mapped = mapCoachPlanRequest(data);
  if (!mapped) throw new Error("درخواست پیدا نشد");
  return mapped;
}

/** PATCH /plan-request/coach/{id}/accept */
export async function acceptCoachPlanRequest(
  id: string,
): Promise<CoachPlanRequest> {
  if (!id?.trim()) throw new Error("شناسه درخواست نامعتبر است");
  const { data } = await apiClient.patch(
    `/plan-request/coach/${encodeURIComponent(id)}/accept`,
  );
  const mapped = mapCoachPlanRequest(data);
  if (!mapped) {
    // accept may return empty body — return minimal optimistic shape via re-fetch
    return fetchCoachPlanRequestById(id);
  }
  return mapped;
}

/**
 * PATCH /plan-request/coach/{id}/reject
 * Body MUST be { reason } per RejectPlanRequestDto
 */
export async function rejectCoachPlanRequest(
  id: string,
  input: RejectPlanRequestInput,
): Promise<CoachPlanRequest> {
  if (!id?.trim()) throw new Error("شناسه درخواست نامعتبر است");
  const reason = input.reason.trim();
  if (!reason) throw new Error("دلیل رد الزامی است");

  const { data } = await apiClient.patch(
    `/plan-request/coach/${encodeURIComponent(id)}/reject`,
    { reason },
  );
  const mapped = mapCoachPlanRequest(data);
  if (!mapped) return fetchCoachPlanRequestById(id);
  return mapped;
}
