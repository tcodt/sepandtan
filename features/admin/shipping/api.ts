import { apiClient } from "@/lib/api/client";
import type {
  AdminShippingMethod,
  AdminShippingRate,
  AdminStoreShippingMethod,
  UpsertShippingMethodInput,
  UpsertShippingRateInput,
  UpsertStoreShippingInput,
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
  if (v === true || v === "true" || v === 1 || v === "1") return true;
  if (v === false || v === "false" || v === 0 || v === "0") return false;
  return fallback;
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function numOrNull(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "shippingMethods",
    "methods",
    "storeShippingMethods",
    "rates",
    "shippingRates",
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
  if (asString(r.id) || asString(r.name) || asString(r.description)) return r;
  for (const key of [
    "data",
    "shippingMethod",
    "storeShippingMethod",
    "rate",
    "result",
    "item",
    "entity",
  ]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.id) || asString(n.name) || asString(n.description))
        return n;
    }
  }
  return r;
}

/* ---------- System methods /shipping ---------- */

function mapMethod(raw: unknown): AdminShippingMethod | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id);
  const name = asString(r.name);
  if (!id && !name) return null;
  return {
    id: id || name!,
    name: name || id!,
    isActive: asBool(r.isActive, true),
    isFreeMethod: asBool(r.isFreeMethod, false),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
  };
}

function fallbackMethod(
  input: UpsertShippingMethodInput,
  raw?: unknown,
): AdminShippingMethod {
  const r = unwrapEntity(raw) ?? {};
  return {
    id: asString(r.id) || `temp-${Date.now()}`,
    name: asString(r.name) || input.name,
    isActive:
      r.isActive === undefined ? (input.isActive ?? true) : asBool(r.isActive),
    isFreeMethod:
      r.isFreeMethod === undefined
        ? (input.isFreeMethod ?? false)
        : asBool(r.isFreeMethod),
    createdAt: asString(r.createdAt) || new Date().toISOString(),
    updatedAt: asString(r.updatedAt) || new Date().toISOString(),
  };
}

/** GET /shipping */
export async function fetchShippingMethods(): Promise<AdminShippingMethod[]> {
  const { data } = await apiClient.get("/shipping");
  return extractList(data)
    .map(mapMethod)
    .filter((x): x is AdminShippingMethod => x !== null);
}

/** POST /shipping */
export async function createShippingMethod(
  input: UpsertShippingMethodInput,
): Promise<AdminShippingMethod> {
  const body = {
    name: input.name.trim(),
    isActive: input.isActive ?? true,
    isFreeMethod: input.isFreeMethod ?? false,
  };
  const { data } = await apiClient.post("/shipping", body);
  return mapMethod(data) ?? fallbackMethod(input, data);
}

/** PUT /shipping/{id} */
export async function updateShippingMethod(
  id: string,
  input: UpsertShippingMethodInput,
): Promise<AdminShippingMethod> {
  if (!id?.trim()) throw new Error("شناسه روش ارسال نامعتبر است");
  const body = {
    name: input.name.trim(),
    isActive: input.isActive ?? true,
    isFreeMethod: input.isFreeMethod ?? false,
  };
  const { data } = await apiClient.put(
    `/shipping/${encodeURIComponent(id)}`,
    body,
  );
  return mapMethod(data) ?? { ...fallbackMethod(input, data), id };
}

/** DELETE /shipping/{id} */
export async function deleteShippingMethod(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه روش ارسال نامعتبر است");
  await apiClient.delete(`/shipping/${encodeURIComponent(id)}`);
}

/* ---------- Store methods /shipping/store ---------- */

function mapStoreMethod(raw: unknown): AdminStoreShippingMethod | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id);
  if (!id) return null;
  return {
    id,
    description: asString(r.description),
    phrase: asString(r.phrase),
    isActive: asBool(r.isActive, true),
    minDays: numOrNull(r.minDays),
    maxDays: numOrNull(r.maxDays),
    defaultPrice: numOrNull(r.defaultPrice),
    storeId: asString(r.storeId),
    shippingMethodId: asString(r.shippingMethodId),
    createdAt: asString(r.createdAt) || "",
    updatedAt: asString(r.updatedAt) || "",
  };
}

function storeBody(input: UpsertStoreShippingInput) {
  const body: Record<string, unknown> = {
    description: input.description.trim(),
    isActive: input.isActive ?? true,
  };
  if (input.phrase != null && String(input.phrase).trim()) {
    body.phrase = String(input.phrase).trim();
  }
  if (input.minDays != null && Number.isFinite(input.minDays)) {
    body.minDays = input.minDays;
  }
  if (input.maxDays != null && Number.isFinite(input.maxDays)) {
    body.maxDays = input.maxDays;
  }
  if (input.defaultPrice != null && Number.isFinite(input.defaultPrice)) {
    body.defaultPrice = input.defaultPrice;
  }
  if (input.shippingMethodId?.trim()) {
    body.shippingMethodId = input.shippingMethodId.trim();
  }
  return body;
}

/** GET /shipping/store */
export async function fetchStoreShippingMethods(): Promise<
  AdminStoreShippingMethod[]
> {
  const { data } = await apiClient.get("/shipping/store");
  return extractList(data)
    .map(mapStoreMethod)
    .filter((x): x is AdminStoreShippingMethod => x !== null);
}

/** POST /shipping/store */
export async function createStoreShippingMethod(
  input: UpsertStoreShippingInput,
): Promise<AdminStoreShippingMethod> {
  if (!input.description?.trim()) throw new Error("توضیح الزامی است");
  const { data } = await apiClient.post("/shipping/store", storeBody(input));
  return (
    mapStoreMethod(data) ?? {
      id: asString(unwrapEntity(data)?.id) || `temp-${Date.now()}`,
      description: input.description,
      phrase: input.phrase ?? null,
      isActive: input.isActive ?? true,
      minDays: input.minDays ?? null,
      maxDays: input.maxDays ?? null,
      defaultPrice: input.defaultPrice ?? null,
      storeId: null,
      shippingMethodId: input.shippingMethodId ?? null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  );
}

/** PUT /shipping/store/{id} */
export async function updateStoreShippingMethod(
  id: string,
  input: UpsertStoreShippingInput,
): Promise<AdminStoreShippingMethod> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  if (!input.description?.trim()) throw new Error("توضیح الزامی است");
  const { data } = await apiClient.put(
    `/shipping/store/${encodeURIComponent(id)}`,
    storeBody(input),
  );
  return (
    mapStoreMethod(data) ?? {
      id,
      description: input.description,
      phrase: input.phrase ?? null,
      isActive: input.isActive ?? true,
      minDays: input.minDays ?? null,
      maxDays: input.maxDays ?? null,
      defaultPrice: input.defaultPrice ?? null,
      storeId: null,
      shippingMethodId: input.shippingMethodId ?? null,
      createdAt: "",
      updatedAt: new Date().toISOString(),
    }
  );
}

/** DELETE /shipping/store/{id} */
export async function deleteStoreShippingMethod(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.delete(`/shipping/store/${encodeURIComponent(id)}`);
}

/* ---------- Rates /shipping/rate + GET /shipping/store/{id} ---------- */

function mapRate(raw: unknown): AdminShippingRate | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const id = asString(r.id);
  if (!id) return null;

  const province =
    r.province && typeof r.province === "object"
      ? (r.province as Record<string, unknown>)
      : null;

  return {
    id,
    price: num(r.price, 0),
    deliveryMaxDays: num(r.deliveryMaxDays, 0),
    provinceId: asString(r.provinceId) || asString(province?.id),
    provinceName: asString(province?.name) || asString(r.provinceName),
    storeShippingMethodId: asString(r.storeShippingMethodId),
    createdAt: asString(r.createdAt) || "",
  };
}

/**
 * GET /shipping/store/{id}
 * Rates for a specific store shipping method.
 */
export async function fetchRatesForStoreMethod(
  storeShippingMethodId: string,
): Promise<AdminShippingRate[]> {
  if (!storeShippingMethodId?.trim()) return [];
  const { data } = await apiClient.get(
    `/shipping/store/${encodeURIComponent(storeShippingMethodId)}`,
  );
  return extractList(data)
    .map(mapRate)
    .filter((x): x is AdminShippingRate => x !== null);
}

/** POST /shipping/rate */
export async function createShippingRate(
  input: UpsertShippingRateInput,
): Promise<AdminShippingRate> {
  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new Error("قیمت نامعتبر است");
  }
  if (!Number.isFinite(input.deliveryMaxDays) || input.deliveryMaxDays < 1) {
    throw new Error("حداکثر روز تحویل الزامی است");
  }
  const body: Record<string, unknown> = {
    price: input.price,
    deliveryMaxDays: input.deliveryMaxDays,
  };
  if (input.storeShippingMethodId?.trim()) {
    body.storeShippingMethodId = input.storeShippingMethodId.trim();
  }
  if (input.provinceId?.trim()) {
    body.provinceId = input.provinceId.trim();
  }
  const { data } = await apiClient.post("/shipping/rate", body);
  return (
    mapRate(data) ?? {
      id: asString(unwrapEntity(data)?.id) || `temp-${Date.now()}`,
      price: input.price,
      deliveryMaxDays: input.deliveryMaxDays,
      provinceId: input.provinceId ?? null,
      provinceName: null,
      storeShippingMethodId: input.storeShippingMethodId ?? null,
      createdAt: new Date().toISOString(),
    }
  );
}

/** PUT /shipping/rate/{id} */
export async function updateShippingRate(
  id: string,
  input: UpsertShippingRateInput,
): Promise<AdminShippingRate> {
  if (!id?.trim()) throw new Error("شناسه نرخ نامعتبر است");
  const body: Record<string, unknown> = {
    price: input.price,
    deliveryMaxDays: input.deliveryMaxDays,
  };
  if (input.storeShippingMethodId?.trim()) {
    body.storeShippingMethodId = input.storeShippingMethodId.trim();
  }
  if (input.provinceId?.trim()) {
    body.provinceId = input.provinceId.trim();
  }
  const { data } = await apiClient.put(
    `/shipping/rate/${encodeURIComponent(id)}`,
    body,
  );
  return (
    mapRate(data) ?? {
      id,
      price: input.price,
      deliveryMaxDays: input.deliveryMaxDays,
      provinceId: input.provinceId ?? null,
      provinceName: null,
      storeShippingMethodId: input.storeShippingMethodId ?? null,
      createdAt: "",
    }
  );
}

/** DELETE /shipping/rate/{id} */
export async function deleteShippingRate(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نرخ نامعتبر است");
  await apiClient.delete(`/shipping/rate/${encodeURIComponent(id)}`);
}
