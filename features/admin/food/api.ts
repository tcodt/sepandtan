import { apiClient } from "@/lib/api/client";
import type { FoodAdmin, FoodFilters, FoodInput, FoodResponse } from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function extractList(root: Record<string, unknown>): unknown[] {
  for (const key of ["foods", "food", "data", "items", "results"]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  if (Array.isArray(root)) return root as unknown[];
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return extractList(root.data as Record<string, unknown>);
  }
  return [];
}

function mapItem(raw: unknown): FoodAdmin | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const name = asString(r.name);
  if (!id || !name) return null;
  return {
    id,
    name,
    caloriesPer100g: num(r.caloriesPer100g),
    proteinPer100g: num(r.proteinPer100g),
    carbsPer100g: num(r.carbsPer100g),
    fatPer100g: num(r.fatPer100g),
    isActive: r.isActive === true || r.isActive === "true" || r.isActive === 1,
    createdAt: asString(r.createdAt) ?? "",
    updatedAt: asString(r.updatedAt) ?? "",
  };
}

function toBody(input: FoodInput): Record<string, unknown> {
  return {
    name: input.name.trim(),
    caloriesPer100g: input.caloriesPer100g,
    proteinPer100g: input.proteinPer100g ?? 0,
    carbsPer100g: input.carbsPer100g ?? 0,
    fatPer100g: input.fatPer100g ?? 0,
    isActive: input.isActive !== false,
  };
}

/** GET /admin/food — name, isActive, page, limit, order */
export async function fetchAdminFoods(
  filters: FoodFilters = {},
): Promise<FoodResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const name = (filters.name ?? filters.search)?.trim();

  const params: Record<string, string | number | boolean> = {
    page,
    limit,
    order: filters.order ?? "desc",
  };
  if (name) params.name = name;
  if (filters.isActive !== undefined && filters.isActive !== "ALL") {
    params.isActive = filters.isActive;
  }

  const { data } = await apiClient.get("/admin/food", { params });
  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(root)
    .map(mapItem)
    .filter((x): x is FoodAdmin => x !== null);

  const pag = (root.pagination ?? root.meta ?? {}) as Record<string, unknown>;
  const total = num(pag.total, items.length);
  const totalPages =
    num(pag.totalPages, 0) ||
    Math.max(1, Math.ceil(total / Math.max(limit, 1)));
  const currentPage = num(pag.page, page) || page;

  return {
    data: items,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      nextPage: currentPage < totalPages ? currentPage + 1 : null,
      prevPage: currentPage > 1 ? currentPage - 1 : null,
    },
  };
}

/** POST /admin/food */
export async function createFood(input: FoodInput): Promise<void> {
  if (!input.name?.trim()) throw new Error("نام غذا الزامی است");
  if (
    input.caloriesPer100g == null ||
    Number.isNaN(Number(input.caloriesPer100g))
  ) {
    throw new Error("کالری الزامی است");
  }
  await apiClient.post("/admin/food", toBody(input));
}

/** PUT /admin/food/{id} */
export async function updateFood(id: string, input: FoodInput): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  if (!input.name?.trim()) throw new Error("نام غذا الزامی است");
  await apiClient.put(`/admin/food/${encodeURIComponent(id)}`, toBody(input));
}

/** DELETE /admin/food/{id} */
export async function deleteFood(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.delete(`/admin/food/${encodeURIComponent(id)}`);
}
