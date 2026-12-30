import { apiClient } from "@/lib/api/client";
import type {
  AdminSettingsFilters,
  AdminSiteSetting,
  SiteSettingValue,
  UpsertSiteSettingInput,
} from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (v && typeof v === "object" && "value" in v) {
    return asString((v as { value: unknown }).value);
  }
  return null;
}

function asBool(v: unknown, fallback = true): boolean {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === 1 || v === "1") return true;
  if (v === "false" || v === 0 || v === "0") return false;
  return fallback;
}

function asDate(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  return null;
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data == null || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  for (const key of [
    "settings",
    "setting",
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
  if (asString(r.key)) return r;
  for (const key of ["data", "setting", "result", "item", "entity"]) {
    const nested = r[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const n = nested as Record<string, unknown>;
      if (asString(n.key)) return n;
    }
  }
  return r;
}

function normalizeValue(raw: unknown): SiteSettingValue {
  if (raw === undefined) return null;
  if (
    raw === null ||
    typeof raw === "string" ||
    typeof raw === "number" ||
    typeof raw === "boolean"
  ) {
    return raw;
  }
  if (Array.isArray(raw)) {
    return raw.map((item) => normalizeValue(item));
  }
  if (typeof raw === "object") {
    const out: { [key: string]: SiteSettingValue } = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      out[k] = normalizeValue(v);
    }
    return out;
  }
  return String(raw);
}

function mapSetting(raw: unknown): AdminSiteSetting | null {
  const r = unwrapEntity(raw);
  if (!r) return null;
  const key = asString(r.key);
  if (!key) return null;

  const group =
    asString(r.group) ||
    asString(r.groupName) ||
    asString(r.category) ||
    "general";

  return {
    key,
    group,
    value: normalizeValue(r.value),
    isPublic: asBool(r.isPublic ?? r.public, true),
    createdAt: asDate(r.createdAt ?? r.created_at),
    updatedAt: asDate(r.updatedAt ?? r.updated_at),
  };
}

function toBody(input: UpsertSiteSettingInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    key: input.key.trim(),
    value: input.value,
  };
  if (input.group !== undefined) {
    body.group = input.group.trim() || "general";
  }
  if (input.isPublic !== undefined) {
    body.isPublic = input.isPublic;
  }
  return body;
}

/**
 * GET /setting/admin/group
 * Optional query: group, detail (default true)
 */
export async function fetchAdminSettings(
  filters: AdminSettingsFilters = {},
): Promise<AdminSiteSetting[]> {
  const params: Record<string, string | boolean> = {
    detail: filters.detail ?? true,
  };
  if (filters.group?.trim()) {
    params.group = filters.group.trim();
  }

  const { data } = await apiClient.get("/setting/admin/group", { params });
  return extractList(data)
    .map(mapSetting)
    .filter((x): x is AdminSiteSetting => x !== null);
}

/**
 * GET /setting/admin/key/{key}
 */
export async function fetchAdminSettingByKey(
  key: string,
): Promise<AdminSiteSetting | null> {
  if (!key?.trim()) throw new Error("کلید تنظیم نامعتبر است");
  const { data } = await apiClient.get(
    `/setting/admin/key/${encodeURIComponent(key.trim())}`,
  );
  return mapSetting(data);
}

/**
 * POST /setting — upsert by key
 */
export async function upsertSiteSetting(
  input: UpsertSiteSettingInput,
): Promise<AdminSiteSetting> {
  if (!input.key?.trim()) throw new Error("کلید تنظیم الزامی است");
  const { data } = await apiClient.post("/setting", toBody(input));
  return (
    mapSetting(data) ?? {
      key: input.key.trim(),
      group: input.group?.trim() || "general",
      value: input.value,
      isPublic: input.isPublic ?? true,
      createdAt: null,
      updatedAt: null,
    }
  );
}

/**
 * DELETE /setting/{key}
 */
export async function deleteSiteSetting(key: string): Promise<void> {
  if (!key?.trim()) throw new Error("کلید تنظیم نامعتبر است");
  await apiClient.delete(`/setting/${encodeURIComponent(key.trim())}`);
}

/**
 * GET /setting/public/group/{group}
 * Returns key/value object of public settings only
 */
export async function fetchPublicSettingsGroup(
  group: string,
): Promise<Record<string, SiteSettingValue>> {
  if (!group?.trim()) return {};
  const { data } = await apiClient.get(
    `/setting/public/group/${encodeURIComponent(group.trim())}`,
  );
  if (data == null) return {};
  if (typeof data === "object" && !Array.isArray(data)) {
    const root = data as Record<string, unknown>;
    // Some backends wrap as { data: { key: value } }
    const payload =
      root.data && typeof root.data === "object" && !Array.isArray(root.data)
        ? (root.data as Record<string, unknown>)
        : root;
    const out: Record<string, SiteSettingValue> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (k === "success" || k === "message" || k === "status") continue;
      out[k] = normalizeValue(v);
    }
    return out;
  }
  return {};
}

/**
 * GET /setting/public/key/{key}
 */
export async function fetchPublicSettingByKey(
  key: string,
): Promise<SiteSettingValue | null> {
  if (!key?.trim()) return null;
  const { data } = await apiClient.get(
    `/setting/public/key/${encodeURIComponent(key.trim())}`,
  );
  const mapped = mapSetting(data);
  if (mapped) return mapped.value;
  if (data != null && typeof data === "object" && "value" in (data as object)) {
    return normalizeValue((data as { value: unknown }).value);
  }
  return normalizeValue(data);
}
