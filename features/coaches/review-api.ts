/**
 * Coach-side reviews — swagger only.
 * GET /coach/review
 * PUT /coach/review/approve/{id}  body: { answerReview }
 */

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

function mapAuthor(raw: unknown): CoachReviewAuthor | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const name = asString(r.name) ?? asString(r.fullName);
  if (!id || !name) return null;
  return { id, name };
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
    body: asString(r.body),
    images,
    createdAt: asString(r.createdAt),
    answerReview: asString(r.answerReview),
    answeredAt: asString(r.answeredAt),
    coachRating: asNumber(r.coachRating),
    planRating: asNumber(r.planRating),
    dietRating: asNumber(r.dietRating),
    isAnonymous: r.isAnonymous === true,
    isVerified: r.isVerified === true,
    likeCount: asNumber(r.likeCount),
    dislikeCount: asNumber(r.dislikeCount),
    author: mapAuthor(r.author),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of ["reviews", "data", "items", "results"]) {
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

/** GET /coach/review */
export async function fetchMyCoachReviews(params?: {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  status?: CoachReviewStatusFilter;
}): Promise<CoachReviewListResult> {
  const { data } = await apiClient.get("/coach/review", {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      order: params?.order ?? "desc",
      status: params?.status ?? "ALL",
    },
  });
  const items = extractList(data)
    .map(mapReview)
    .filter((x): x is CoachReviewItem => x !== null);
  const pagination = extractPagination(data);
  return { items, ...pagination };
}

/**
 * PUT /coach/review/approve/{id}
 * Coach replies with answerReview (and can approve path per swagger).
 */
export async function replyToCoachReview(
  id: string,
  answerReview: string,
): Promise<void> {
  await apiClient.put(`/coach/review/approve/${encodeURIComponent(id)}`, {
    answerReview,
  });
}
