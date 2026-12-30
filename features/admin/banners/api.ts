import { apiClient } from "@/lib/api/client";
import { resolveMediaUrl } from "@/features/catalog/utils";
import type {
  AdminBanner,
  AdminBannersFilters,
  AdminBannersResponse,
  BannerPosition,
  UpsertBannerInput,
} from "./types";
import { BANNER_POSITIONS } from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

function asBool(v: unknown, fallback = true): boolean {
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
  for (const key of ["banners", "banner", "data", "items", "results", "rows"]) {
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
  if (asString(r.id) || asString(r.title)) return r;
  for (const key of ["data", "banner", "result", "item", "entity"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.id) || asString(n.title)) return n;
    }
  }
  return r;
}

function mapPositions(raw: unknown): BannerPosition[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(",").map((s) => s.trim())
      : [];
  const allowed = new Set<string>(BANNER_POSITIONS);
  const out: BannerPosition[] = [];
  for (const item of list) {
    const p = String(item).toUpperCase();
    if (allowed.has(p) && !out.includes(p as BannerPosition)) {
      out.push(p as BannerPosition);
    }
  }
  return out;
}

function mapBanner(raw: unknown): AdminBanner | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id);
  const title = asString(r.title);
  const image = asString(r.image) || asString(r.imageUrl);
  if (!id || !title || !image) return null;

  const mobile = asString(r.imageMobile) || asString(r.image_mobile);
  return {
    id,
    title,
    image: resolveMediaUrl(image),
    imageMobile: mobile ? resolveMediaUrl(mobile) : null,
    subtitle: asString(r.subtitle),
    link: asString(r.link) || asString(r.href) || asString(r.url),
    ctaText: asString(r.ctaText) || asString(r.cta_text),
    ctaColor: asString(r.ctaColor) || asString(r.cta_color),
    ctaBg: asString(r.ctaBg) || asString(r.cta_bg),
    campaign: asString(r.campaign),
    position: mapPositions(r.position ?? r.positions),
    sortOrder: num(r.sortOrder ?? r.sort_order ?? r.order, 0),
    isActive: asBool(r.isActive ?? r.active, true),
    startsAt: asDate(r.startsAt ?? r.starts_at),
    endsAt: asDate(r.endsAt ?? r.ends_at),
    clickCount: num(r.clickCount ?? r.clicks ?? r.click_count, 0),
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

function toBody(input: UpsertBannerInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    title: input.title.trim(),
    image: input.image.trim(),
    position: input.position,
  };
  if (input.imageMobile !== undefined) {
    body.imageMobile = input.imageMobile?.trim() || null;
  }
  if (input.subtitle !== undefined) {
    body.subtitle = input.subtitle?.trim() || null;
  }
  if (input.link !== undefined) {
    body.link = input.link?.trim() || null;
  }
  if (input.ctaText !== undefined) {
    body.ctaText = input.ctaText?.trim() || null;
  }
  if (input.ctaColor !== undefined) {
    body.ctaColor = input.ctaColor?.trim() || null;
  }
  if (input.ctaBg !== undefined) {
    body.ctaBg = input.ctaBg?.trim() || null;
  }
  if (input.campaign !== undefined) {
    body.campaign = input.campaign?.trim() || null;
  }
  if (input.sortOrder !== undefined) {
    body.sortOrder = input.sortOrder;
  }
  if (input.isActive !== undefined) {
    body.isActive = input.isActive;
  }
  if (input.startsAt !== undefined) {
    body.startsAt = input.startsAt?.trim() || null;
  }
  if (input.endsAt !== undefined) {
    body.endsAt = input.endsAt?.trim() || null;
  }
  return body;
}

function fallbackFromInput(
  input: UpsertBannerInput,
  raw?: unknown,
): AdminBanner {
  const r = unwrapEntity(raw) ?? {};
  return {
    id: asString(r.id) || `temp-${Date.now()}`,
    title: asString(r.title) || input.title,
    image: asString(r.image) || input.image,
    imageMobile: asString(r.imageMobile) ?? input.imageMobile ?? null,
    subtitle: asString(r.subtitle) ?? input.subtitle ?? null,
    link: asString(r.link) ?? input.link ?? null,
    ctaText: asString(r.ctaText) ?? input.ctaText ?? null,
    ctaColor: asString(r.ctaColor) ?? input.ctaColor ?? null,
    ctaBg: asString(r.ctaBg) ?? input.ctaBg ?? null,
    campaign: asString(r.campaign) ?? input.campaign ?? null,
    position: mapPositions(r.position) || input.position,
    sortOrder: num(r.sortOrder, input.sortOrder ?? 0),
    isActive: asBool(r.isActive, input.isActive ?? true),
    startsAt: asDate(r.startsAt) ?? input.startsAt ?? null,
    endsAt: asDate(r.endsAt) ?? input.endsAt ?? null,
    clickCount: num(r.clickCount, 0),
    createdAt: asDate(r.createdAt),
    updatedAt: asDate(r.updatedAt),
  };
}

/** GET /banner */
export async function fetchAdminBanners(
  filters: AdminBannersFilters = {},
): Promise<AdminBannersResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const params: Record<string, string | number | boolean> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.isActive !== undefined) params.isActive = filters.isActive;

  const { data } = await apiClient.get("/banner", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data)
    .map(mapBanner)
    .filter((x): x is AdminBanner => x !== null);

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/** POST /banner */
export async function createBanner(
  input: UpsertBannerInput,
): Promise<AdminBanner> {
  if (!input.position?.length) {
    throw new Error("حداقل یک موقعیت نمایش الزامی است");
  }
  const { data } = await apiClient.post("/banner", toBody(input));
  return mapBanner(data) ?? fallbackFromInput(input, data);
}

/** PUT /banner/{id} */
export async function updateBanner(
  id: string,
  input: UpsertBannerInput,
): Promise<AdminBanner> {
  if (!id?.trim()) throw new Error("شناسه بنر نامعتبر است");
  const { data } = await apiClient.put(
    `/banner/${encodeURIComponent(id)}`,
    toBody(input),
  );
  return mapBanner(data) ?? { ...fallbackFromInput(input, data), id };
}

/** DELETE /banner/{id} */
export async function deleteBanner(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه بنر نامعتبر است");
  await apiClient.delete(`/banner/${encodeURIComponent(id)}`);
}

/** GET /banner/position?positions=HOME (swagger: positions array) */
export async function fetchBannersByPosition(
  position: BannerPosition,
): Promise<AdminBanner[]> {
  const { data } = await apiClient.get("/banner/position", {
    params: { positions: [position] },
    paramsSerializer: {
      indexes: null,
      serialize: (params) => {
        const pos = params.positions;
        if (Array.isArray(pos)) {
          return pos
            .map((x) => `positions=${encodeURIComponent(String(x))}`)
            .join("&");
        }
        return `positions=${encodeURIComponent(String(pos ?? ""))}`;
      },
    },
  });
  return extractList(data)
    .map(mapBanner)
    .filter((x): x is AdminBanner => x !== null);
}

/** POST /banner/click/{id} */
export async function trackBannerClick(id: string): Promise<void> {
  if (!id?.trim()) return;
  await apiClient.post(`/banner/click/${encodeURIComponent(id)}`);
}
