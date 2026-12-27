import { apiClient } from "@/lib/api/client";
import type {
  AdminMediaFilters,
  AdminMediaItem,
  AdminMediaResponse,
} from "./types";

/** CDN origin for relative media paths (Parspack). */
const MEDIA_CDN_BASE =
  (typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_MEDIA_CDN_BASE?.replace(/\/$/, "")) ||
  "https://c333224.parspack.net";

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
  for (const key of ["media", "items", "data", "results", "files"]) {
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

export function resolveMediaUrl(pathOrUrl: string): string {
  const u = pathOrUrl.trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  const path = u.startsWith("/") ? u : `/${u}`;
  return `${MEDIA_CDN_BASE}${path}`;
}

function mapMedia(raw: unknown): AdminMediaItem | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const url = asString(r.url);
  if (!id || !url) return null;

  return {
    id,
    url,
    previewUrl: resolveMediaUrl(url),
    alt: asString(r.alt),
    useCase: asString(r.useCase) || "OTHER",
    type: (asString(r.type) || "IMAGE").toUpperCase(),
    isMain: asBool(r.isMain),
    sortOrder: num(r.sortOrder, 0),
    productId: asString(r.productId),
    createdAt: asString(r.createdAt) || "",
  };
}

/** GET /media — useCase is required by API */
export async function fetchAdminMedia(
  filters: AdminMediaFilters = {},
): Promise<AdminMediaResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 24;

  // swagger: useCase is required (enum includes ALL)
  const params: Record<string, string | number> = {
    page: Math.max(1, Number(page) || 1),
    limit: Math.min(100, Math.max(1, Number(limit) || 24)),
    order: filters.order === "asc" ? "asc" : "desc",
    useCase: filters.useCase ?? "ALL",
  };
  if (filters.productId?.trim()) params.productId = filters.productId.trim();
  if (filters.url?.trim()) params.url = filters.url.trim();
  if (typeof filters.isMain === "boolean") {
    params.isMain = filters.isMain ? "true" : "false";
  }

  const { data } = await apiClient.get("/media", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(root)
    .map(mapMedia)
    .filter((x): x is AdminMediaItem => x !== null);

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/**
 * DELETE /media/{url}
 * Path may be a relative key or full URL — encodeURIComponent full segment.
 */
export async function deleteAdminMedia(url: string): Promise<void> {
  if (!url?.trim()) throw new Error("آدرس رسانه نامعتبر است");
  await apiClient.delete(`/media/${encodeURIComponent(url.trim())}`);
}
