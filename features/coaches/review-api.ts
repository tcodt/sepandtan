/**
 * Coach-side reviews — swagger
 * Primary: GET /coach/review
 * Fallback (if 404): GET /catalog/review/coach?coachId=
 * Reply: PUT /coach/review/approve/{id}  body: { answerReview }
 *
 * Note: query `status` is admin-oriented per swagger description.
 * Coach calls omit status unless PENDING|APPROVED|REJECTED explicitly.
 */

import axios from "axios";
import { apiClient } from "@/lib/api/client";

export type CoachReviewStatusFilter =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "ALL";

export type CoachReviewAuthor = {
  id: string;
  name: string;
};

export type CoachReviewItem = {
  id: string;
  body: string | null;
  images: string[];
  createdAt: string | null;
  answerReview: string | null;
  answeredAt: string | null;
  coachRating: number;
  planRating: number;
  dietRating: number;
  isAnonymous: boolean;
  isVerified: boolean;
  likeCount: number;
  dislikeCount: number;
  author: CoachReviewAuthor | null;
  status: CoachReviewStatusFilter | null;
};

export type CoachReviewListResult = {
  items: CoachReviewItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function asNumber(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && !Number.isNaN(Number(v))) {
    return Number(v);
  }
  return fallback;
}

function asText(v: unknown): string | null {
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return asString(o.text) ?? asString(o.content) ?? asString(o.value);
  }
  return null;
}

function mapAuthor(raw: unknown): CoachReviewAuthor | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const name = asString(r.name) ?? asString(r.fullName);
  if (!id || !name) return null;
  return { id, name };
}

function mapStatus(v: unknown): CoachReviewStatusFilter | null {
  const s = asString(v)?.toUpperCase();
  if (s === "PENDING" || s === "APPROVED" || s === "REJECTED") return s;
  if (s === "ALL") return "ALL";
  return null;
}

function mapReview(raw: unknown): CoachReviewItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;
  const images = Array.isArray(r.images)
    ? r.images.map((x) => asString(x)).filter((x): x is string => Boolean(x))
    : [];
  return {
    id,
    body: asText(r.body),
    images,
    createdAt: asString(r.createdAt),
    answerReview: asText(r.answerReview),
    answeredAt: asString(r.answeredAt),
    coachRating: asNumber(r.coachRating),
    planRating: asNumber(r.planRating),
    dietRating: asNumber(r.dietRating),
    isAnonymous: r.isAnonymous === true,
    isVerified: r.isVerified === true,
    likeCount: asNumber(r.likeCount),
    dislikeCount: asNumber(r.dislikeCount),
    author: mapAuthor(r.author),
    status: mapStatus(r.status),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of ["reviews", "data", "items", "results", "review"]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return [];
}

function extractPagination(data: unknown): {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
} {
  const root = (data ?? {}) as Record<string, unknown>;
  const p = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const page = asNumber(p.page ?? p.currentPage, 1);
  const limit = asNumber(p.limit ?? p.perPage, 10);
  const total = asNumber(p.total ?? p.totalItems, 0);
  const totalPages =
    asNumber(p.totalPages, 0) ||
    (limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1);
  return { page, limit, total, totalPages };
}

function toResult(data: unknown): CoachReviewListResult {
  const items = extractList(data)
    .map(mapReview)
    .filter((x): x is CoachReviewItem => x !== null);
  const pagination = extractPagination(data);
  // if backend forgot total, use list length
  if (pagination.total === 0 && items.length > 0) {
    return {
      items,
      page: pagination.page,
      limit: pagination.limit,
      total: items.length,
      totalPages: 1,
    };
  }
  return { items, ...pagination };
}

function isNotFound(error: unknown): boolean {
  if (axios.isAxiosError(error)) {
    return error.response?.status === 404;
  }
  if (error && typeof error === "object" && "response" in error) {
    const status = (error as { response?: { status?: number } }).response
      ?.status;
    return status === 404;
  }
  return false;
}

/**
 * GET /coach/review
 * Do not send status=ALL (admin-oriented). Only send PENDING|APPROVED|REJECTED.
 */
async function fetchCoachReviewEndpoint(params: {
  page: number;
  limit: number;
  order: "asc" | "desc";
  status?: CoachReviewStatusFilter;
  coachId?: string;
}): Promise<CoachReviewListResult> {
  const query: Record<string, string | number> = {
    page: params.page,
    limit: params.limit,
    order: params.order,
  };
  if (params.status && params.status !== "ALL") {
    query.status = params.status;
  }
  if (params.coachId?.trim()) {
    query.coachId = params.coachId.trim();
  }
  const { data } = await apiClient.get("/coach/review", { params: query });
  return toResult(data);
}

/**
 * GET /catalog/review/coach?coachId= — public catalog fallback
 */
async function fetchCatalogCoachReviews(params: {
  coachId: string;
  page: number;
  limit: number;
  order: "asc" | "desc";
}): Promise<CoachReviewListResult> {
  const { data } = await apiClient.get("/catalog/review/coach", {
    params: {
      coachId: params.coachId,
      page: params.page,
      limit: params.limit,
      order: params.order,
    },
  });
  return toResult(data);
}

/**
 * Coach panel list. Prefer private coach endpoint; on 404 fall back to catalog.
 */
export async function fetchMyCoachReviews(params?: {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  status?: CoachReviewStatusFilter;
  coachId?: string | null;
}): Promise<CoachReviewListResult> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 20;
  const order = params?.order ?? "desc";
  const status = params?.status ?? "ALL";
  const coachId = params?.coachId?.trim() || undefined;

  try {
    return await fetchCoachReviewEndpoint({
      page,
      limit,
      order,
      status,
      coachId,
    });
  } catch (error) {
    if (!isNotFound(error)) throw error;

    // Backend route missing → public catalog if we know coachId
    if (coachId) {
      try {
        const catalog = await fetchCatalogCoachReviews({
          coachId,
          page,
          limit,
          order,
        });
        // catalog has no status filter; filter client-side when possible
        if (status !== "ALL") {
          const filtered = catalog.items.filter((r) => r.status === status);
          return {
            ...catalog,
            items: filtered,
            total: filtered.length,
            totalPages: 1,
          };
        }
        return catalog;
      } catch (catalogError) {
        if (isNotFound(catalogError)) {
          return { items: [], page, limit, total: 0, totalPages: 1 };
        }
        throw catalogError;
      }
    }

    // No coachId and coach endpoint 404 → empty, not hard failure
    return { items: [], page, limit, total: 0, totalPages: 1 };
  }
}

/**
 * PUT /coach/review/approve/{id}
 */
export async function replyToCoachReview(
  id: string,
  answerReview: string,
): Promise<void> {
  await apiClient.put(`/coach/review/approve/${encodeURIComponent(id)}`, {
    answerReview: answerReview.trim(),
  });
}
