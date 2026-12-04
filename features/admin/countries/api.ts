import { apiClient } from "@/lib/api/client";
import type {
  AdminCountriesFilters,
  AdminCountriesResponse,
  AdminCountry,
  UpsertCountryInput,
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
    "countries",
    "country",
    "data",
    "items",
    "results",
    "rows",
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
  if (asString(r.id) || asString(r.slug) || asString(r.name)) return r;
  for (const key of ["data", "country", "result", "item", "entity"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.id) || asString(n.slug) || asString(n.name)) return n;
    }
  }
  return r;
}

function mapCountry(raw: unknown): AdminCountry | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id);
  const name = asString(r.name);
  const slug = asString(r.slug);
  if (!id || !name) return null;

  const countObj = (r._count ?? r.count ?? {}) as Record<string, unknown>;

  return {
    id,
    name,
    slug: slug || id,
    flag: asString(r.flag) || asString(r.flagUrl) || asString(r.image),
    productCount: num(countObj.products ?? r.productCount ?? r.products, 0),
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

function toBody(input: UpsertCountryInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    name: input.name.trim(),
    slug: input.slug.trim().toLowerCase(),
  };
  if (input.flag !== undefined) {
    const f = input.flag?.trim() || null;
    body.flag = f;
  }
  return body;
}

function fallbackFromInput(
  input: UpsertCountryInput,
  raw?: unknown,
): AdminCountry {
  const r = unwrapEntity(raw) ?? {};
  return {
    id: asString(r.id) || `temp-${Date.now()}`,
    name: asString(r.name) || input.name,
    slug: asString(r.slug) || input.slug,
    flag: asString(r.flag) ?? input.flag ?? null,
    productCount: num(
      (r._count as Record<string, unknown> | undefined)?.products,
      0,
    ),
  };
}

/** GET /country/admin */
export async function fetchAdminCountries(
  filters: AdminCountriesFilters = {},
): Promise<AdminCountriesResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const params: Record<string, string | number> = {
    page,
    limit,
    order: filters.order ?? "asc",
  };
  if (filters.search?.trim()) params.search = filters.search.trim();

  const { data } = await apiClient.get("/country/admin", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data)
    .map(mapCountry)
    .filter((x): x is AdminCountry => x !== null);

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/** POST /country */
export async function createCountry(
  input: UpsertCountryInput,
): Promise<AdminCountry> {
  const { data } = await apiClient.post("/country", toBody(input));
  return mapCountry(data) ?? fallbackFromInput(input, data);
}

/** PUT /country/{id} */
export async function updateCountry(
  id: string,
  input: UpsertCountryInput,
): Promise<AdminCountry> {
  if (!id?.trim()) throw new Error("شناسه کشور نامعتبر است");
  const { data } = await apiClient.put(
    `/country/${encodeURIComponent(id)}`,
    toBody(input),
  );
  return mapCountry(data) ?? { ...fallbackFromInput(input, data), id };
}

/** DELETE /country/{id} */
export async function deleteCountry(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه کشور نامعتبر است");
  await apiClient.delete(`/country/${encodeURIComponent(id)}`);
}
