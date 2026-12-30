import { apiClient } from "@/lib/api/client";
import type { PublicSiteSetting, SiteSettingValue } from "./types";

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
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
  if (Array.isArray(raw)) return raw.map((item) => normalizeValue(item));
  if (typeof raw === "object") {
    const out: { [key: string]: SiteSettingValue } = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      out[k] = normalizeValue(v);
    }
    return out;
  }
  return null;
}

function mapSetting(raw: unknown): PublicSiteSetting | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const key = asString(r.key) || asString(r.name);
  if (!key) return null;
  const valueRaw =
    r.value !== undefined ? r.value : r.data !== undefined ? r.data : r.content;
  const groupFromKey = key.includes(".") ? key.split(".")[0] : null;
  return {
    key,
    group: asString(r.group) || groupFromKey || "general",
    value: normalizeValue(valueRaw),
  };
}

/**
 * Backend may return:
 * 1) Array of { key, value, group }
 * 2) { settings: [...] }
 * 3) Flat map: { "contact.telegram": "https://t.me/...", "contact.phone": 9982509393 }
 */
function extractSettings(
  data: unknown,
  fallbackGroup?: string,
): PublicSiteSetting[] {
  if (data == null) return [];

  if (Array.isArray(data)) {
    return data
      .map(mapSetting)
      .filter((x): x is PublicSiteSetting => x !== null);
  }

  if (typeof data !== "object") return [];

  const root = data as Record<string, unknown>;

  // Nested list wrappers
  for (const key of [
    "settings",
    "setting",
    "data",
    "items",
    "results",
    "rows",
    "list",
  ]) {
    if (Array.isArray(root[key])) {
      return extractSettings(root[key], fallbackGroup);
    }
  }

  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    const nested = extractSettings(root.data, fallbackGroup);
    if (nested.length) return nested;
  }

  // Entity shape with key+value
  if (asString(root.key) && root.value !== undefined) {
    const one = mapSetting(root);
    return one ? [one] : [];
  }

  // Flat map: { "contact.phone": 9982509393, "contact.telegram": "..." }
  // Skip meta keys that look like pagination
  const metaKeys = new Set([
    "pagination",
    "meta",
    "success",
    "message",
    "status",
    "error",
  ]);
  const out: PublicSiteSetting[] = [];
  for (const [k, v] of Object.entries(root)) {
    if (metaKeys.has(k)) continue;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      // Could be nested group object { phone: "...", telegram: "..." }
      const nestedObj = v as Record<string, unknown>;
      const looksLikeSettingEntity = "key" in nestedObj || "value" in nestedObj;
      if (looksLikeSettingEntity) {
        const one = mapSetting({ ...nestedObj, key: nestedObj.key ?? k });
        if (one) out.push(one);
        continue;
      }
      // Nested map under group name: { contact: { phone: 1, telegram: "..." } }
      for (const [sk, sv] of Object.entries(nestedObj)) {
        const fullKey = `${k}.${sk}`;
        out.push({
          key: fullKey,
          group: fallbackGroup || k,
          value: normalizeValue(sv),
        });
      }
      continue;
    }
    const groupFromKey = k.includes(".")
      ? k.split(".")[0]!
      : fallbackGroup || "general";
    out.push({
      key: k,
      group: groupFromKey,
      value: normalizeValue(v),
    });
  }
  return out;
}

/** GET /setting/public/group/{group} */
export async function fetchPublicSettingsByGroup(
  group: string,
): Promise<PublicSiteSetting[]> {
  const g = group.trim();
  if (!g) return [];
  try {
    const { data } = await apiClient.get(
      `/setting/public/group/${encodeURIComponent(g)}`,
    );
    return extractSettings(data, g);
  } catch {
    return [];
  }
}

/** GET /setting/public/key/{key} */
export async function fetchPublicSettingByKey(
  key: string,
): Promise<PublicSiteSetting | null> {
  const k = key.trim();
  if (!k) return null;
  try {
    const { data } = await apiClient.get(
      `/setting/public/key/${encodeURIComponent(k)}`,
    );
    if (data == null) return null;
    if (typeof data === "object" && data !== null) {
      const list = extractSettings(data);
      if (list.length === 1) return list[0]!;
      const found = list.find(
        (s) =>
          s.key === k ||
          s.key.endsWith(`.${k}`) ||
          s.key.toLowerCase() === k.toLowerCase(),
      );
      if (found) return found;
      if ("key" in (data as object)) return mapSetting(data);
    }
    return { key: k, group: "general", value: normalizeValue(data) };
  } catch {
    return null;
  }
}

/**
 * Extract a display/link string from any setting value shape.
 * Handles number phones (9982509393), strings, and nested objects.
 */
export function settingValueAsString(
  value: SiteSettingValue | undefined,
): string | null {
  if (value == null) return null;
  if (typeof value === "string") {
    const t = value.trim();
    if (!t) return null;
    if (
      (t.startsWith("{") && t.endsWith("}")) ||
      (t.startsWith("[") && t.endsWith("]"))
    ) {
      try {
        return settingValueAsString(JSON.parse(t) as SiteSettingValue);
      } catch {
        return t;
      }
    }
    return t;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    // Iranian mobiles often stored without leading 0
    const s = String(Math.trunc(value));
    if (/^9\d{9}$/.test(s)) return `0${s}`;
    return s;
  }
  if (typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const s = settingValueAsString(item);
      if (s) return s;
    }
    return null;
  }
  if (typeof value === "object") {
    const o = value as Record<string, SiteSettingValue>;
    const preferred = [
      "url",
      "href",
      "link",
      "value",
      "text",
      "phone",
      "email",
      "address",
      "telegram",
      "instagram",
      "whatsapp",
      "username",
      "handle",
    ];
    for (const k of preferred) {
      const s = settingValueAsString(o[k]);
      if (s) return s;
    }
    for (const v of Object.values(o)) {
      const s = settingValueAsString(v);
      if (s) return s;
    }
  }
  return null;
}
