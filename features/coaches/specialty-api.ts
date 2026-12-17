/**
 * Coach specialties — swagger only.
 * GET  /coach/specialty/my
 * GET  /coach/specialty/selector?title=
 * PATCH /coach/specialty?ids=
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

/** GET /coach/specialty/selector */
export async function searchSpecialtySelector(
  title?: string,
): Promise<SpecialtyItem[]> {
  const { data } = await apiClient.get("/coach/specialty/selector", {
    params: title?.trim() ? { title: title.trim() } : undefined,
  });
  return extractList(data)
    .map(mapSpecialty)
    .filter((x): x is SpecialtyItem => x !== null);
}

/**
 * PATCH /coach/specialty?ids=
 * Replaces coach specialty set with the given ids (full replace semantics on server).
 */
export async function updateMySpecialtyIds(ids: string[]): Promise<void> {
  await apiClient.patch("/coach/specialty", null, {
    params: { ids },
    paramsSerializer: {
      indexes: null, // ids=a&ids=b (Nest-friendly)
    },
  });
}
