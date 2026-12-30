import { apiClient } from "@/lib/api/client";
import type {
  AdminSeo,
  AdminSeoFilters,
  AdminSeoResponse,
  UpsertSeoInput,
} from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

function asBool(v: unknown, fallback = false): boolean {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === 1 || v === "1") return true;
  if (v === "false" || v === 0 || v === "0") return false;
  return fallback;
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asDate(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  return null;
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of ["items", "seo", "data", "results", "rows"]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return extractList(root.data);
  }
  return [];
}

function unwrapEntity(raw: unknown): Record<string, unknown> | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (asString(r.id) || asString(r.pagePath) || asString(r.page_path)) return r;
  for (const key of ["data", "seo", "result", "item", "entity"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.id) || asString(n.pagePath) || asString(n.page_path)) {
        return n;
      }
    }
  }
  return r;
}

function parseJsonLd(raw: unknown): Record<string, unknown> | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
    return null;
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return null;
}

function mapSeo(raw: unknown): AdminSeo | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id);
  const pagePath = asString(r.pagePath) || asString(r.page_path);
  if (!id || !pagePath) return null;

  return {
    id,
    pagePath,
    pageTitle: asString(r.pageTitle) || asString(r.page_title),
    content: asString(r.content),
    isPublished: asBool(r.isPublished ?? r.is_published, true),
    showInFooter: asBool(r.showInFooter ?? r.show_in_footer, false),
    sortOrder: num(r.sortOrder ?? r.sort_order, 0),
    title: asString(r.title),
    description: asString(r.description),
    keywords: asString(r.keywords),
    ogTitle: asString(r.ogTitle) || asString(r.og_title),
    ogDescription: asString(r.ogDescription) || asString(r.og_description),
    ogImage: asString(r.ogImage) || asString(r.og_image),
    canonical: asString(r.canonical),
    jsonLd: parseJsonLd(r.jsonLd ?? r.json_ld),
    noIndex: asBool(r.noIndex ?? r.no_index, false),
    noFollow: asBool(r.noFollow ?? r.no_follow, false),
    createdAt: asDate(r.createdAt ?? r.created_at),
    updatedAt: asDate(r.updatedAt ?? r.updated_at),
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

function toBody(input: UpsertSeoInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    pagePath: input.pagePath.trim().startsWith("/")
      ? input.pagePath.trim()
      : `/${input.pagePath.trim()}`,
  };
  if (input.pageTitle !== undefined) {
    body.pageTitle = input.pageTitle?.trim() || null;
  }
  if (input.content !== undefined) {
    body.content = input.content?.trim() || null;
  }
  if (input.isPublished !== undefined) body.isPublished = input.isPublished;
  if (input.showInFooter !== undefined) body.showInFooter = input.showInFooter;
  if (input.sortOrder !== undefined) body.sortOrder = input.sortOrder;
  if (input.title !== undefined) body.title = input.title?.trim() || null;
  if (input.description !== undefined) {
    body.description = input.description?.trim() || null;
  }
  if (input.keywords !== undefined) {
    body.keywords = input.keywords?.trim() || null;
  }
  if (input.ogTitle !== undefined) body.ogTitle = input.ogTitle?.trim() || null;
  if (input.ogDescription !== undefined) {
    body.ogDescription = input.ogDescription?.trim() || null;
  }
  if (input.ogImage !== undefined) {
    body.ogImage = input.ogImage?.trim() || null;
  }
  if (input.canonical !== undefined) {
    body.canonical = input.canonical?.trim() || null;
  }
  if (input.jsonLd !== undefined) body.jsonLd = input.jsonLd;
  if (input.noIndex !== undefined) body.noIndex = input.noIndex;
  if (input.noFollow !== undefined) body.noFollow = input.noFollow;
  return body;
}

function fallbackFromInput(input: UpsertSeoInput, raw?: unknown): AdminSeo {
  const r = unwrapEntity(raw) ?? {};
  return {
    id: asString(r.id) || `temp-${Date.now()}`,
    pagePath: asString(r.pagePath) || input.pagePath,
    pageTitle: asString(r.pageTitle) ?? input.pageTitle ?? null,
    content: asString(r.content) ?? input.content ?? null,
    isPublished: asBool(r.isPublished, input.isPublished ?? true),
    showInFooter: asBool(r.showInFooter, input.showInFooter ?? false),
    sortOrder: num(r.sortOrder, input.sortOrder ?? 0),
    title: asString(r.title) ?? input.title ?? null,
    description: asString(r.description) ?? input.description ?? null,
    keywords: asString(r.keywords) ?? input.keywords ?? null,
    ogTitle: asString(r.ogTitle) ?? input.ogTitle ?? null,
    ogDescription: asString(r.ogDescription) ?? input.ogDescription ?? null,
    ogImage: asString(r.ogImage) ?? input.ogImage ?? null,
    canonical: asString(r.canonical) ?? input.canonical ?? null,
    jsonLd: parseJsonLd(r.jsonLd) ?? input.jsonLd ?? null,
    noIndex: asBool(r.noIndex, input.noIndex ?? false),
    noFollow: asBool(r.noFollow, input.noFollow ?? false),
    createdAt: asDate(r.createdAt),
    updatedAt: asDate(r.updatedAt),
  };
}

/** GET /seo */
export async function fetchAdminSeo(
  filters: AdminSeoFilters = {},
): Promise<AdminSeoResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const params: Record<string, string | number | boolean> = {
    page,
    limit,
    order: filters.order ?? "asc",
  };
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.isPublished !== undefined) {
    params.isPublished = filters.isPublished;
  }
  if (filters.showInFooter !== undefined) {
    params.showInFooter = filters.showInFooter;
  }
  if (filters.noIndex !== undefined) params.noIndex = filters.noIndex;
  if (filters.noFollow !== undefined) params.noFollow = filters.noFollow;

  const { data } = await apiClient.get("/seo", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data)
    .map(mapSeo)
    .filter((x): x is AdminSeo => x !== null);

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/** GET /seo/{id} */
export async function fetchAdminSeoById(id: string): Promise<AdminSeo | null> {
  if (!id?.trim()) throw new Error("شناسه SEO نامعتبر است");
  const { data } = await apiClient.get(`/seo/${encodeURIComponent(id)}`);
  return mapSeo(data);
}

/** POST /seo */
export async function createSeo(input: UpsertSeoInput): Promise<AdminSeo> {
  if (!input.pagePath?.trim()) throw new Error("مسیر صفحه الزامی است");
  const { data } = await apiClient.post("/seo", toBody(input));
  return mapSeo(data) ?? fallbackFromInput(input, data);
}

/** PUT /seo/{id} */
export async function updateSeo(
  id: string,
  input: UpsertSeoInput,
): Promise<AdminSeo> {
  if (!id?.trim()) throw new Error("شناسه SEO نامعتبر است");
  const { data } = await apiClient.put(
    `/seo/${encodeURIComponent(id)}`,
    toBody(input),
  );
  return mapSeo(data) ?? { ...fallbackFromInput(input, data), id };
}

/** DELETE /seo/{id} */
export async function deleteSeo(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه SEO نامعتبر است");
  await apiClient.delete(`/seo/${encodeURIComponent(id)}`);
}

/** GET /seo/by-path?pagePath= */
export async function fetchSeoByPath(
  pagePath: string,
): Promise<AdminSeo | null> {
  const path = pagePath?.trim();
  if (!path) return null;
  const { data } = await apiClient.get("/seo/by-path", {
    params: { pagePath: path.startsWith("/") ? path : `/${path}` },
  });
  return mapSeo(data);
}
