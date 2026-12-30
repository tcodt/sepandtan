import { apiClient } from "@/lib/api/client";
import type { PublicSeo } from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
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

function unwrapEntity(raw: unknown): Record<string, unknown> | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (
    asString(r.id) ||
    asString(r.pagePath) ||
    asString(r.page_path) ||
    "title" in r ||
    "description" in r
  ) {
    return r;
  }
  for (const key of ["data", "seo", "result", "item", "entity"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      return nested as Record<string, unknown>;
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

function mapSeo(raw: unknown, fallbackPath: string): PublicSeo {
  const r = unwrapEntity(raw) ?? {};
  const pagePath =
    asString(r.pagePath) || asString(r.page_path) || fallbackPath;

  return {
    id: asString(r.id),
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
  };
}

/**
 * GET /seo/by-path?pagePath=/about
 * Public — returns defaults with nulls when not configured.
 */
export async function fetchSeoByPath(pagePath: string): Promise<PublicSeo> {
  const path = pagePath.trim() || "/";
  const { data } = await apiClient.get("/seo/by-path", {
    params: { pagePath: path },
  });
  return mapSeo(data, path);
}

/** Parallel by-path for footer candidates; keeps only published + showInFooter when id exists */
export async function fetchFooterSeoLinks(
  paths: readonly string[],
): Promise<PublicSeo[]> {
  const results = await Promise.all(
    paths.map(async (p) => {
      try {
        return await fetchSeoByPath(p);
      } catch {
        return null;
      }
    }),
  );

  return results
    .filter((x): x is PublicSeo => x !== null)
    .filter((x) => {
      // If backend returned a real record, respect flags; if only defaults, still allow known paths with title
      if (x.id) return x.isPublished && x.showInFooter;
      return Boolean(x.pageTitle || x.title);
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
