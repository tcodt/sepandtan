import { apiClient } from "@/lib/api/client";
import type { AdminShippingMethod, UpsertShippingMethodInput } from "./types";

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

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "shippingMethods",
    "shippingMethod",
    "methods",
    "shipping",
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
  if (asString(r.id) || asString(r.name)) return r;
  for (const key of ["data", "shippingMethod", "method", "result", "item"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.id) || asString(n.name)) return n;
    }
  }
  return r;
}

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

function fallbackFromInput(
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
  return mapMethod(data) ?? fallbackFromInput(input, data);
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
  return mapMethod(data) ?? { ...fallbackFromInput(input, data), id };
}

/** DELETE /shipping/{id} */
export async function deleteShippingMethod(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه روش ارسال نامعتبر است");
  await apiClient.delete(`/shipping/${encodeURIComponent(id)}`);
}
