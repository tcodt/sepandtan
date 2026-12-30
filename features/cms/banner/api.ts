import { apiClient } from "@/lib/api/client";
import { resolveMediaUrl } from "@/features/catalog/utils";
import {
  BANNER_POSITIONS,
  type BannerPosition,
  type PublicBanner,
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

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "banners",
    "banner",
    "data",
    "items",
    "results",
    "rows",
    "list",
  ]) {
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
  if (asString(r.id) || asString(r.title) || asString(r.image)) return r;
  for (const key of ["data", "banner", "result", "item", "entity"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.id) || asString(n.title) || asString(n.image)) return n;
    }
  }
  return r;
}

function pickImage(r: Record<string, unknown>): string | null {
  const direct =
    asString(r.image) ||
    asString(r.imageUrl) ||
    asString(r.image_url) ||
    asString(r.url) ||
    asString(r.src);
  if (direct) return direct;

  const media = r.media ?? r.file ?? r.desktopImage;
  if (media && typeof media === "object") {
    const m = media as Record<string, unknown>;
    return (
      asString(m.url) ||
      asString(m.path) ||
      asString(m.src) ||
      asString(m.image) ||
      null
    );
  }
  return null;
}

function mapPositions(raw: unknown): BannerPosition[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(/[,|]/).map((s) => s.trim())
      : [];
  const allowed = new Set<string>(BANNER_POSITIONS);
  const out: BannerPosition[] = [];
  for (const item of list) {
    const p = String(item).toUpperCase().trim();
    if (allowed.has(p) && !out.includes(p as BannerPosition)) {
      out.push(p as BannerPosition);
    }
  }
  return out;
}

function mapBanner(raw: unknown): PublicBanner | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id) || asString(r._id);
  const title = asString(r.title) || asString(r.name) || "بنر";
  const imageRaw = pickImage(r);
  if (!id || !imageRaw) return null;

  const mobile =
    asString(r.imageMobile) ||
    asString(r.image_mobile) ||
    asString(r.mobileImage) ||
    null;

  return {
    id,
    title,
    image: resolveMediaUrl(imageRaw),
    imageMobile: mobile ? resolveMediaUrl(mobile) : null,
    subtitle: asString(r.subtitle),
    link: asString(r.link) || asString(r.href) || asString(r.url),
    ctaText: asString(r.ctaText) || asString(r.cta_text),
    ctaColor: asString(r.ctaColor) || asString(r.cta_color),
    ctaBg: asString(r.ctaBg) || asString(r.cta_bg),
    campaign: asString(r.campaign),
    position: mapPositions(r.position ?? r.positions),
    sortOrder: num(r.sortOrder ?? r.sort_order ?? r.order, 0),
  };
}

function isActiveBanner(raw: Record<string, unknown>): boolean {
  if (raw.isActive === false || raw.active === false) return false;
  if (raw.isActive === "false" || raw.active === "false") return false;
  return true;
}

function inDateWindow(raw: Record<string, unknown>, now = Date.now()): boolean {
  const starts = asString(raw.startsAt ?? raw.starts_at);
  const ends = asString(raw.endsAt ?? raw.ends_at);
  if (starts) {
    const t = Date.parse(starts);
    if (Number.isFinite(t) && t > now) return false;
  }
  if (ends) {
    const t = Date.parse(ends);
    if (Number.isFinite(t) && t < now) return false;
  }
  return true;
}

function matchesRequested(
  bannerPositions: BannerPosition[],
  requested: BannerPosition[],
): boolean {
  if (!requested.length) return true;
  // Banner with ALL matches any page request
  if (bannerPositions.includes("ALL")) return true;
  // Request with ALL should not be used alone for matching stored positions
  return (
    requested.some((p) => p !== "ALL" && bannerPositions.includes(p)) ||
    (requested.includes("ALL") && bannerPositions.length > 0)
  );
}

function sortBanners(list: PublicBanner[]): PublicBanner[] {
  return list.slice().sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Nest-friendly: positions=HOME&positions=ALL */
function serializePositionsArray(positions: BannerPosition[]): string {
  return positions.map((p) => `positions=${encodeURIComponent(p)}`).join("&");
}

/**
 * GET /banner/position?positions=…
 * Tries array query first, then comma query, then active list + client filter.
 */
export async function fetchBannersByPositions(
  positions: BannerPosition[],
): Promise<PublicBanner[]> {
  if (!positions.length) return [];

  const unique = Array.from(new Set(positions));

  // 1) Official public endpoint — repeated query keys
  try {
    const { data } = await apiClient.get("/banner/position", {
      params: { positions: unique },
      paramsSerializer: {
        indexes: null,
        serialize: () => serializePositionsArray(unique),
      },
    });
    const mapped = extractList(data)
      .map(mapBanner)
      .filter((x): x is PublicBanner => x !== null);
    if (mapped.length) return sortBanners(mapped);
  } catch {
    /* try next strategy */
  }

  // 2) Comma-separated single param (some Nest pipes prefer this)
  try {
    const { data } = await apiClient.get("/banner/position", {
      params: { positions: unique.join(",") },
    });
    const mapped = extractList(data)
      .map(mapBanner)
      .filter((x): x is PublicBanner => x !== null);
    if (mapped.length) return sortBanners(mapped);
  } catch {
    /* try next strategy */
  }

  // 3) Fallback: list active banners and filter client-side
  // (works if GET /banner is public or user is logged in)
  try {
    const { data } = await apiClient.get("/banner", {
      params: { isActive: true, limit: 50, page: 1, order: "asc" },
    });
    const mapped = extractList(data)
      .map((raw) => {
        const r = unwrapEntity(raw);
        if (!r) return null;
        if (!isActiveBanner(r) || !inDateWindow(r)) return null;
        const b = mapBanner(r);
        if (!b) return null;
        if (!matchesRequested(b.position, unique)) return null;
        return b;
      })
      .filter((x): x is PublicBanner => x !== null);
    return sortBanners(mapped);
  } catch {
    return [];
  }
}

/** POST /banner/click/{id} — fire-and-forget tracking */
export async function trackBannerClick(id: string): Promise<void> {
  if (!id.trim()) return;
  try {
    await apiClient.post(`/banner/click/${encodeURIComponent(id)}`);
  } catch {
    // never block UX on analytics
  }
}
