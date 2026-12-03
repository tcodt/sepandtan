import { apiClient } from "@/lib/api/client";
import type {
  AdminAchievement,
  AdminAchievementsFilters,
  AdminAchievementsResponse,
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

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;

  // swagger PaginatedAchievementEntity uses key "achievement"
  for (const key of [
    "achievement",
    "achievements",
    "data",
    "items",
    "results",
    "rows",
    "list",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }

  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    const nested = root.data as Record<string, unknown>;
    for (const key of ["achievement", "achievements", "items", "data"]) {
      if (Array.isArray(nested[key])) return nested[key] as unknown[];
    }
  }

  return [];
}

function mapAchievement(raw: unknown): AdminAchievement | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const coachId =
    asString(r.coachId) ||
    asString((r.coach as Record<string, unknown> | undefined)?.id);
  const title = asString(r.title);
  if (!id || !coachId || !title) return null;

  const coach = (r.coach ?? {}) as Record<string, unknown>;
  const user = (coach.user ?? r.user ?? {}) as Record<string, unknown>;

  return {
    id,
    coachId,
    title,
    type: asString(r.type) || "OTHER",
    scope: asString(r.scope) || "OTHER",
    issuer: asString(r.issuer),
    place:
      r.place === null || r.place === undefined
        ? null
        : num(r.place, NaN) === num(r.place, NaN)
          ? num(r.place)
          : null,
    eventName: asString(r.eventName),
    description: asString(r.description),
    documentUrl:
      asString(r.documentUrl) || asString(r.url) || asString(r.fileUrl),
    isVerified: asBool(r.isVerified ?? r.verified ?? r.isApproved),
    year: asString(r.year) || asString(r.createdAt) || "",
    sortOrder: num(r.sortOrder, 0),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
    coachName:
      asString(coach.name) ||
      asString(coach.title) ||
      asString(user.name) ||
      asString(r.coachName),
  };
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

/**
 * GET /coach/achievement/admin
 * Query: order, page, limit, isVerified?, coachId?
 */
export async function fetchAdminAchievements(
  filters: AdminAchievementsFilters = {},
): Promise<AdminAchievementsResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const params: Record<string, string | number | boolean> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };

  if (filters.coachId?.trim()) params.coachId = filters.coachId.trim();

  // Prefer server filter when explicit
  if (typeof filters.isVerified === "boolean") {
    params.isVerified = filters.isVerified;
  } else if (filters.verified === "VERIFIED") {
    params.isVerified = true;
  } else if (filters.verified === "UNVERIFIED") {
    params.isVerified = false;
  }
  // verified === "ALL" → omit isVerified (swagger default false would hide verified items)

  const { data } = await apiClient.get("/coach/achievement/admin", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  let items = extractList(data)
    .map(mapAchievement)
    .filter((x): x is AdminAchievement => x !== null);

  // Client search (title / issuer / event / coach)
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter((a) => {
      const hay =
        `${a.title} ${a.issuer ?? ""} ${a.eventName ?? ""} ${a.coachName ?? ""} ${a.coachId}`.toLowerCase();
      return hay.includes(q);
    });
  }

  // If backend ignored verified filter, enforce client-side for ALL vs toggles already sent
  if (filters.verified === "VERIFIED") {
    items = items.filter((a) => a.isVerified);
  } else if (filters.verified === "UNVERIFIED") {
    items = items.filter((a) => !a.isVerified);
  }

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/**
 * PATCH /coach/achievement/admin/{id}/verify
 * Swagger: no request body — toggle verify state on server.
 * Some backends accept { isVerified }; we send it for compatibility.
 */
export async function verifyAchievement(
  id: string,
  isVerified: boolean,
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه دستاورد نامعتبر است");
  await apiClient.patch(
    `/coach/achievement/admin/${encodeURIComponent(id)}/verify`,
    { isVerified },
  );
}
