import { apiClient } from "@/lib/api/client";
import type {
  AdminCertification,
  AdminCertificationsFilters,
  AdminCertificationsResponse,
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

  for (const key of [
    "certifications",
    "certification",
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
    for (const key of ["certifications", "items", "data", "results"]) {
      if (Array.isArray(nested[key])) return nested[key] as unknown[];
    }
  }

  return [];
}

function mapCertification(raw: unknown): AdminCertification | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;

  const coach = (r.coach ?? r.coachProfile ?? {}) as Record<string, unknown>;
  const user = (r.user ?? coach.user ?? {}) as Record<string, unknown>;

  return {
    id,
    title: asString(r.title) || asString(r.name) || "—",
    type: asString(r.type) || "OTHER",
    field: asString(r.field),
    level: asString(r.level),
    issuer: asString(r.issuer),
    documentUrl:
      asString(r.documentUrl) || asString(r.url) || asString(r.fileUrl),
    expiresAt: asString(r.expiresAt),
    isPrimary: asBool(r.isPrimary),
    isVerified: asBool(
      r.isVerified ?? r.verified ?? r.isApproved ?? r.approved,
    ),
    coachId:
      asString(r.coachId) || asString(coach.id) || asString(r.ownerId) || null,
    coachName:
      asString(coach.title) ||
      asString(coach.name) ||
      asString(user.name) ||
      asString(r.coachName) ||
      null,
    createdAt: asString(r.createdAt) || "",
  };
}

function applyClientFilters(
  items: AdminCertification[],
  filters: AdminCertificationsFilters,
): AdminCertification[] {
  let next = items;

  if (filters.verified === "VERIFIED") {
    next = next.filter((x) => x.isVerified);
  } else if (filters.verified === "UNVERIFIED") {
    next = next.filter((x) => !x.isVerified);
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    next = next.filter((x) => {
      const hay = [x.title, x.issuer, x.field, x.level, x.coachName, x.type]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  return next;
}

/** GET /coach/certification/admin */
export async function fetchAdminCertifications(
  filters: AdminCertificationsFilters = {},
): Promise<AdminCertificationsResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const { data } = await apiClient.get("/coach/certification/admin", {
    params: {
      page,
      limit,
      order: filters.order ?? "desc",
    },
  });

  const root = (data ?? {}) as Record<string, unknown>;
  let items = extractList(data)
    .map(mapCertification)
    .filter((x): x is AdminCertification => x !== null);

  items = applyClientFilters(items, filters);

  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total, items.length);
  const totalPages =
    num(pag.totalPages, 0) || Math.max(1, Math.ceil(total / limit) || 1);
  const currentPage = num(pag.page, page) || page;

  if (
    process.env.NODE_ENV === "development" &&
    items.length === 0 &&
    data != null
  ) {
    console.warn("[admin/certifications] empty after map. raw:", data);
  }

  return {
    data: items,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      nextPage: currentPage < totalPages ? currentPage + 1 : null,
      prevPage: currentPage > 1 ? currentPage - 1 : null,
    },
  };
}

/**
 * PATCH /coach/certification/admin/{id}/verify
 * body در swagger خالی است — { isVerified } رایج‌ترین قرارداد
 */
export async function verifyCertification(
  id: string,
  isVerified: boolean,
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.patch(
    `/coach/certification/admin/${encodeURIComponent(id)}/verify`,
    { isVerified },
  );
}
