/**
 * Coach specialties — swagger only.
 * GET  /coach/specialty/my
 * GET  /coach/specialty/selector?title=
 * GET  /coach/specialty?page&limit
 * PATCH /coach/specialty?ids=  (query only, no JSON body)
 */

import { apiClient } from "@/lib/api/client";

export type SpecialtyItem = {
  id: string;
  title: string;
  slug: string;
};

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function mapSpecialty(raw: unknown): SpecialtyItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r.id);
  const title = asString(r.title) ?? asString(r.name);
  const slug = asString(r.slug) ?? id;
  if (!id || !title) return null;
  return { id, title, slug: slug ?? id };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of ["specialty", "specialties", "data", "items", "results"]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  return [];
}

/** GET /coach/specialty/my */
export async function fetchMySpecialties(): Promise<SpecialtyItem[]> {
  const { data } = await apiClient.get("/coach/specialty/my");
  return extractList(data)
    .map(mapSpecialty)
    .filter((x): x is SpecialtyItem => x !== null);
}

/**
 * Specialty picker catalog.
 * 1) GET /coach/specialty/selector
 * 2) Fallback GET /coach/specialty?limit=50
 */
export async function searchSpecialtySelector(
  title?: string,
): Promise<SpecialtyItem[]> {
  const q = title?.trim();
  const { data } = await apiClient.get("/coach/specialty/selector", {
    params: q ? { title: q } : undefined,
  });
  let list = extractList(data)
    .map(mapSpecialty)
    .filter((x): x is SpecialtyItem => x !== null);

  if (list.length === 0 && !q) {
    const { data: page } = await apiClient.get("/coach/specialty", {
      params: { page: 1, limit: 50, order: "asc" },
    });
    list = extractList(page)
      .map(mapSpecialty)
      .filter((x): x is SpecialtyItem => x !== null);
  }

  if (q && list.length === 0) {
    const { data: page } = await apiClient.get("/coach/specialty", {
      params: { page: 1, limit: 50, title: q, order: "asc" },
    });
    list = extractList(page)
      .map(mapSpecialty)
      .filter((x): x is SpecialtyItem => x !== null);
  }

  return list;
}

/**
 * PATCH /coach/specialty?ids=
 *
 * Swagger: ids only in **query** — no request body.
 * Sending `null` as body makes axios send the literal JSON `null`, which
 * triggers parse errors ("Unexpected token 'n', \"null\" is not valid JSON").
 */
export async function updateMySpecialtyIds(ids: string[]): Promise<void> {
  const unique = Array.from(
    new Set(ids.map((id) => id.trim()).filter(Boolean)),
  );

  const qs = unique.map((id) => `ids=${encodeURIComponent(id)}`).join("&");

  const url = qs ? `/coach/specialty?${qs}` : "/coach/specialty";

  // No body. Drop default Content-Type so we do not send application/json null.
  await apiClient.request({
    method: "PATCH",
    url,
    data: undefined,
    transformRequest: [
      (data, headers) => {
        if (headers) {
          delete headers["Content-Type"];
          delete headers["content-type"];
        }
        return data;
      },
    ],
    transformResponse: [
      (raw) => {
        if (raw == null || raw === "" || raw === "null") {
          return { success: true };
        }
        if (typeof raw !== "string") return raw;
        try {
          return JSON.parse(raw) as unknown;
        } catch {
          return { success: true, raw };
        }
      },
    ],
  });
}
