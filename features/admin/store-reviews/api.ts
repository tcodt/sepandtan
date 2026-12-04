import { apiClient } from "@/lib/api/client";
import type {
  AdminStoreReview,
  AdminStoreReviewFilters,
  AdminStoreReviewsResponse,
  StoreReviewStatus,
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
  // swagger PaginatedStoreReviewEntity key: storesReview
  for (const key of [
    "storesReview",
    "storeReviews",
    "reviews",
    "review",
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

function normalizeStatus(raw: unknown): StoreReviewStatus {
  const s = asString(raw)?.toUpperCase();
  if (s === "PENDING" || s === "APPROVED" || s === "REJECTED") return s;
  return s || "PENDING";
}

function mapReview(raw: unknown): AdminStoreReview | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  if (!id) return null;

  const user = (r.user ?? {}) as Record<string, unknown>;
  const store = (r.store ?? {}) as Record<string, unknown>;

  return {
    id,
    storeId: asString(r.storeId) || asString(store.id) || "",
    storeSlug: asString(store.slug),
    storeName: asString(store.name) || asString(r.storeName),
    userName: asString(user.name) || asString(r.userName),
    body: asString(r.body) || "",
    rating: num(r.rating, 0),
    productQuality: num(r.productQuality, 0),
    status: normalizeStatus(r.status),
    verifiedPurchase: asBool(r.verifiedPurchase),
    productName: asString(r.productName),
    answerReview: asString(r.answerReview) || asString(r.answer),
    answerAt: asString(r.answerAt) || asString(r.responseAt),
    createdAt: asString(r.createdAt) || "",
  };
}

/** GET /stores/reviews-admin */
export async function fetchAdminStoreReviews(
  filters: AdminStoreReviewFilters = {},
): Promise<AdminStoreReviewsResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const params: Record<string, string | number | boolean> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };

  if (filters.status && filters.status !== "ALL") {
    params.status = filters.status;
  }
  // swagger enum includes "All" — omit for all
  if (filters.storeId?.trim()) params.storeId = filters.storeId.trim();
  if (typeof filters.verifiedPurchase === "boolean") {
    params.verifiedPurchase = filters.verifiedPurchase;
  }

  const { data } = await apiClient.get("/stores/reviews-admin", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data)
    .map(mapReview)
    .filter((x): x is AdminStoreReview => x !== null);

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/** PUT /stores/reviews/{reviewId}/approve */
export async function approveStoreReview(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نظر نامعتبر است");
  await apiClient.put(`/stores/reviews/${encodeURIComponent(id)}/approve`);
}

/** PUT /stores/reviews/{reviewId}/reject */
export async function rejectStoreReview(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نظر نامعتبر است");
  await apiClient.put(`/stores/reviews/${encodeURIComponent(id)}/reject`);
}

/** PUT /stores/reviews/{reviewId}/answer — body: { answerReview } */
export async function answerStoreReview(
  id: string,
  answerReview: string,
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نظر نامعتبر است");
  const text = answerReview.trim();
  if (!text) throw new Error("متن پاسخ الزامی است");
  await apiClient.put(`/stores/reviews/${encodeURIComponent(id)}/answer`, {
    answerReview: text,
  });
}

/** DELETE /stores/reviews/{reviewId} */
export async function deleteStoreReview(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نظر نامعتبر است");
  await apiClient.delete(`/stores/reviews/${encodeURIComponent(id)}`);
}
