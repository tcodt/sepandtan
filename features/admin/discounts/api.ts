import { apiClient } from "@/lib/api/client";
import type {
  AdminDiscount,
  AdminDiscountsFilters,
  AdminDiscountsResponse,
  UpsertDiscountInput,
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

function money(v: unknown): string {
  const s = asString(v);
  if (s) return s;
  return String(num(v, 0));
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "discounts",
    "discount",
    "data",
    "items",
    "results",
    "rows",
  ]) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
  }
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    const nested = root.data as Record<string, unknown>;
    for (const key of ["discounts", "items", "data"]) {
      if (Array.isArray(nested[key])) return nested[key] as unknown[];
    }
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

/**
 * Backend may return:
 * - entity at root
 * - { data: entity } | { discount: entity } | { result: entity }
 * - 201 with empty body
 */
function unwrapEntity(raw: unknown): Record<string, unknown> | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (asString(r.id) || asString(r.code)) return r;
  for (const key of ["data", "discount", "result", "item", "entity"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.id) || asString(n.code)) return n;
    }
  }
  return r;
}

function mapDiscount(raw: unknown): AdminDiscount | null {
  const r = unwrapEntity(raw);
  if (!r) return null;

  const id = asString(r.id);
  const code = asString(r.code);
  // list items ideally have both; create may omit fields
  if (!id && !code) return null;

  const user = (r.user ?? {}) as Record<string, unknown>;
  const store = (user.store ?? {}) as Record<string, unknown>;

  return {
    id: id || code!,
    code: code || id!,
    description: asString(r.description),
    type: (asString(r.type) || "FIXED").toUpperCase(),
    value: money(r.value),
    maxDiscount: money(r.maxDiscount),
    minOrderAmount: money(r.minOrderAmount),
    usageLimit: num(r.usageLimit, 0),
    usedCount: num(r.usedCount, 0),
    perUserLimit: num(r.perUserLimit, 0),
    isActive: r.isActive === undefined ? true : asBool(r.isActive),
    status: (asString(r.status) || "PLATFORM").toUpperCase(),
    userId: asString(r.userId) || asString(user.id),
    ownerName:
      asString(user.name) || asString(store.name) || asString(r.ownerName),
    startsAt: asString(r.startsAt) || "",
    endsAt: asString(r.endsAt) || "",
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
  };
}

function fallbackFromInput(
  input: UpsertDiscountInput,
  raw?: unknown,
): AdminDiscount {
  const r = unwrapEntity(raw) ?? {};
  const id =
    asString(r.id) || `temp-${input.code.trim().toUpperCase()}-${Date.now()}`;

  return {
    id,
    code: asString(r.code) || input.code.trim().toUpperCase(),
    description: asString(r.description) ?? input.description ?? null,
    type: (asString(r.type) || input.type).toUpperCase(),
    value: money(r.value ?? input.value),
    maxDiscount: money(r.maxDiscount ?? input.maxDiscount ?? 0),
    minOrderAmount: money(r.minOrderAmount ?? input.minOrderAmount ?? 0),
    usageLimit: num(r.usageLimit, input.usageLimit ?? 0),
    usedCount: num(r.usedCount, 0),
    perUserLimit: num(r.perUserLimit, 0),
    isActive:
      r.isActive === undefined ? (input.isActive ?? true) : asBool(r.isActive),
    status: (asString(r.status) || input.status).toUpperCase(),
    userId: asString(r.userId),
    ownerName: null,
    startsAt: asString(r.startsAt) || input.startsAt,
    endsAt: asString(r.endsAt) || input.endsAt,
    createdAt: asString(r.createdAt) || new Date().toISOString(),
    updatedAt: asString(r.updatedAt) || new Date().toISOString(),
  };
}

function cleanParams(
  params: Record<string, string | number | boolean | undefined>,
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === "ALL") continue;
    out[k] = v;
  }
  return out;
}

function toBody(input: UpsertDiscountInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    code: input.code.trim().toUpperCase(),
    type: input.type,
    value: input.value,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    status: input.status,
  };
  if (input.minOrderAmount !== undefined)
    body.minOrderAmount = input.minOrderAmount;
  if (input.maxDiscount !== undefined) body.maxDiscount = input.maxDiscount;
  if (input.usageLimit !== undefined) body.usageLimit = input.usageLimit;
  if (input.description !== undefined) body.description = input.description;
  if (input.isActive !== undefined) body.isActive = input.isActive;
  if (input.storeId?.length) body.storeId = input.storeId;
  return body;
}

/** GET /discounts */
export async function fetchAdminDiscounts(
  filters: AdminDiscountsFilters = {},
): Promise<AdminDiscountsResponse> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const { data } = await apiClient.get("/discounts", {
    params: cleanParams({
      page,
      limit,
      order: filters.order ?? "desc",
      code: filters.code,
      type: filters.type === "ALL" ? undefined : filters.type,
      isActive:
        filters.isActive === "ALL" || filters.isActive === undefined
          ? undefined
          : filters.isActive,
      status: filters.status === "ALL" ? undefined : filters.status,
      userId: filters.userId,
    }),
  });

  const root = (data ?? {}) as Record<string, unknown>;
  const items = extractList(data)
    .map(mapDiscount)
    .filter((x): x is AdminDiscount => x !== null);

  return {
    data: items,
    pagination: paginate(root, items.length, page, limit),
  };
}

/** POST /discounts — swagger 201 body often empty or wrapped */
export async function createDiscount(
  input: UpsertDiscountInput,
): Promise<AdminDiscount> {
  const { data } = await apiClient.post("/discounts", toBody(input));
  // HTTP succeeded ⇒ discount was created. Never throw on shape alone.
  return mapDiscount(data) ?? fallbackFromInput(input, data);
}

/** PATCH /discounts/{discountId} */
export async function updateDiscount(
  id: string,
  input: UpsertDiscountInput,
): Promise<AdminDiscount> {
  if (!id?.trim()) throw new Error("شناسه تخفیف نامعتبر است");
  const { data } = await apiClient.patch(
    `/discounts/${encodeURIComponent(id)}`,
    toBody(input),
  );
  return (
    mapDiscount(data) ?? {
      ...fallbackFromInput(input, data),
      id,
    }
  );
}

/** PUT /discounts/{id}/toggle */
export async function toggleDiscount(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه تخفیف نامعتبر است");
  await apiClient.put(`/discounts/${encodeURIComponent(id)}/toggle`);
}

/** DELETE /discounts/{id} */
export async function deleteDiscount(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه تخفیف نامعتبر است");
  await apiClient.delete(`/discounts/${encodeURIComponent(id)}`);
}
