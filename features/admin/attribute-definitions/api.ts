import { apiClient } from "@/lib/api/client";
import type {
  AttributeCategory,
  AttributeDefinition,
  AttributeDefinitionFilters,
  AttributeDefinitionInput,
} from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function mapCategory(raw: unknown): AttributeCategory | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const name = asString(r.name);
  if (!id || !name) return null;
  return { id, name };
}

function mapAttribute(raw: unknown): AttributeDefinition | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const key = asString(r.key);
  const label = asString(r.label);
  if (!id || !key || !label) return null;

  const categoryRaw = Array.isArray(r.category)
    ? r.category
    : Array.isArray(r.categories)
      ? r.categories
      : [];

  return {
    id,
    key,
    label,
    category: categoryRaw
      .map(mapCategory)
      .filter((c): c is AttributeCategory => c !== null),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const r = (data ?? {}) as Record<string, unknown>;
  for (const key of [
    "attributes",
    "attributeDefinitions",
    "data",
    "items",
    "results",
  ]) {
    if (Array.isArray(r[key])) return r[key] as unknown[];
  }
  // گاهی یک آبجکت تکی برمی‌گردد
  if (r.id && r.key) return [r];
  return [];
}

function sanitizeInput(
  input: AttributeDefinitionInput,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    key: input.key.trim().toLowerCase(),
    label: input.label.trim(),
  };
  if (input.categoryIds && input.categoryIds.length > 0) {
    body.categoryIds = input.categoryIds.filter(Boolean);
  }
  return body;
}

/**
 * GET /variants/attribute-definition
 * Admin + Store
 */
export async function fetchAttributeDefinitions(
  filters: AttributeDefinitionFilters = {},
): Promise<AttributeDefinition[]> {
  const params: Record<string, unknown> = {};

  if (filters.search?.trim()) params.search = filters.search.trim();
  if (typeof filters.noDetail === "boolean") params.noDetail = filters.noDetail;
  if (filters.categoryIds?.length) {
    // axios serializes array as categoryId[]=a&categoryId[]=b یا تکرار — backend معمولاً هر دو را می‌پذیرد
    params.categoryId = filters.categoryIds;
  }

  const { data } = await apiClient.get("/variants/attribute-definition", {
    params,
  });

  return extractList(data)
    .map(mapAttribute)
    .filter((x): x is AttributeDefinition => x !== null);
}

/**
 * POST /variants/attribute-definition
 * Admin only
 */
export async function createAttributeDefinition(
  input: AttributeDefinitionInput,
): Promise<void> {
  const body = sanitizeInput(input);
  if (!body.key || !body.label) {
    throw new Error("key و label الزامی هستند");
  }
  await apiClient.post("/variants/attribute-definition", body);
}

/**
 * PUT /variants/attribute-definition/{id}
 * Admin + Store
 */
export async function updateAttributeDefinition(
  id: string,
  input: AttributeDefinitionInput,
): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  const body = sanitizeInput(input);
  if (!body.key || !body.label) {
    throw new Error("key و label الزامی هستند");
  }
  await apiClient.put(
    `/variants/attribute-definition/${encodeURIComponent(id)}`,
    body,
  );
}

/**
 * DELETE /variants/attribute-definition/{id}
 * Admin only
 */
export async function deleteAttributeDefinition(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.delete(
    `/variants/attribute-definition/${encodeURIComponent(id)}`,
  );
}
