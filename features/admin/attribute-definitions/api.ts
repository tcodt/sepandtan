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
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

function mapCategory(raw: unknown): AttributeCategory | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = asString(r.id);
  const name =
    asString(r.name) || asString(r.title) || asString(r.label) || null;
  if (!id || !name) return null;
  return { id, name };
}

/**
 * AttributeEntity — id + key + label الزامی
 * fallback برای name/title تا داده واقعی backend drop نشود
 */
function mapAttribute(raw: unknown): AttributeDefinition | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const id = asString(r.id) || asString(r._id);
  const key = asString(r.key) || asString(r.slug) || asString(r.code) || null;
  const label =
    asString(r.label) || asString(r.name) || asString(r.title) || key;

  if (!id || !key || !label) return null;

  const categorySource =
    r.category ?? r.categories ?? r.categoryList ?? r.Category ?? [];

  const categoryRaw = Array.isArray(categorySource)
    ? categorySource
    : categorySource && typeof categorySource === "object"
      ? [categorySource]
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

/**
 * استخراج آرایه از هر شکل رایج Nest / pagination / wrapper
 */
function extractList(data: unknown): unknown[] {
  if (data == null) return [];
  if (Array.isArray(data)) return data;

  if (typeof data !== "object") return [];
  const root = data as Record<string, unknown>;

  // کلیدهای مستقیم
  const directKeys = [
    "attributeDefinitions",
    "attributeDefinition",
    "attributes",
    "attribute",
    "definitions",
    "items",
    "results",
    "rows",
    "list",
    "data",
    "content",
  ] as const;

  for (const key of directKeys) {
    const v = root[key];
    if (Array.isArray(v)) return v;
  }

  // data تو در تو: { data: { items: [] } } یا { data: { attributeDefinitions: [] } }
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    const nested = root.data as Record<string, unknown>;
    for (const key of directKeys) {
      const v = nested[key];
      if (Array.isArray(v)) return v;
    }
    // گاهی data خودش یک entity است
    if (
      asString(nested.id) &&
      (asString(nested.key) || asString(nested.label))
    ) {
      return [nested];
    }
  }

  // یک entity تکی در root
  if (asString(root.id) && (asString(root.key) || asString(root.label))) {
    return [root];
  }

  // آخرین تلاش: اولین property که آرایه است
  for (const v of Object.values(root)) {
    if (Array.isArray(v) && v.length > 0 && typeof v[0] === "object") {
      return v;
    }
  }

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
    body.categoryIds = [...new Set(input.categoryIds.filter(Boolean))];
  }
  return body;
}

/** GET /variants/attribute-definition */
export async function fetchAttributeDefinitions(
  filters: AttributeDefinitionFilters = {},
): Promise<AttributeDefinition[]> {
  const params: Record<string, unknown> = {};

  if (filters.search?.trim()) params.search = filters.search.trim();
  if (typeof filters.noDetail === "boolean") params.noDetail = filters.noDetail;
  if (filters.categoryIds?.length) {
    params.categoryId = filters.categoryIds;
  }

  const { data } = await apiClient.get("/variants/attribute-definition", {
    params,
  });

  const list = extractList(data)
    .map(mapAttribute)
    .filter((x): x is AttributeDefinition => x !== null);

  // دیباگ موقت — بعد از تأیید شکل response حذف کن
  if (
    process.env.NODE_ENV === "development" &&
    list.length === 0 &&
    data != null
  ) {
    console.warn("[attribute-definitions] empty after map. raw payload:", data);
  }

  return list;
}

/** POST /variants/attribute-definition */
export async function createAttributeDefinition(
  input: AttributeDefinitionInput,
): Promise<AttributeDefinition | void> {
  const body = sanitizeInput(input);
  if (!body.key || !body.label) {
    throw new Error("key و label الزامی هستند");
  }
  const { data } = await apiClient.post("/variants/attribute-definition", body);

  // اگر backend entity برگرداند، همان را map کن (optimistic / cache)
  const mapped = mapAttribute(data) ?? mapAttribute(extractList(data)[0]);
  return mapped ?? undefined;
}

/** PUT /variants/attribute-definition/{id} */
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

/** DELETE /variants/attribute-definition/{id} */
export async function deleteAttributeDefinition(id: string): Promise<void> {
  if (!id?.trim()) throw new Error("شناسه نامعتبر است");
  await apiClient.delete(
    `/variants/attribute-definition/${encodeURIComponent(id)}`,
  );
}
