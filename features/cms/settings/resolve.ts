import { settingValueAsString } from "./api";
import type { PublicSiteSetting, SiteSettingValue } from "./types";
import {
  CONTACT_KEYS,
  SITE_KEYS,
  SITE_SETTING_FALLBACKS,
  type ResolvedSiteBrand,
  type ResolvedSiteContact,
} from "./keys";

/** Case-insensitive + dotted key map */
function mapOf(
  list: PublicSiteSetting[] | undefined,
): Map<string, SiteSettingValue> {
  const m = new Map<string, SiteSettingValue>();
  for (const s of list ?? []) {
    const k = s.key.trim();
    if (!k) continue;
    m.set(k, s.value);
    m.set(k.toLowerCase(), s.value);
    // contact.telegram → also index "telegram"
    const short = k.includes(".") ? k.split(".").pop()! : k;
    if (short && short !== k) {
      m.set(short, s.value);
      m.set(short.toLowerCase(), s.value);
    }
  }
  return m;
}

function mergeMaps(
  ...maps: Map<string, SiteSettingValue>[]
): Map<string, SiteSettingValue> {
  const out = new Map<string, SiteSettingValue>();
  for (const m of maps) {
    for (const [k, v] of m) out.set(k, v);
  }
  return out;
}

function pick(
  map: Map<string, SiteSettingValue>,
  keys: string[],
  fallback: string,
): string {
  for (const k of keys) {
    const v =
      settingValueAsString(map.get(k)) ||
      settingValueAsString(map.get(k.toLowerCase()));
    if (v) return v;
  }
  return fallback;
}

function pickOptional(
  map: Map<string, SiteSettingValue>,
  keys: string[],
): string | null {
  for (const k of keys) {
    const v =
      settingValueAsString(map.get(k)) ||
      settingValueAsString(map.get(k.toLowerCase()));
    if (v) return v;
  }
  return null;
}

export function normalizeInstagramHref(raw: string | null): string | null {
  if (!raw?.trim()) return null;
  const v = raw.trim();
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, "").replace(/^instagram\.com\//i, "");
  if (!handle) return null;
  return `https://instagram.com/${encodeURIComponent(handle)}`;
}

export function normalizeTelegramHref(raw: string | null): string | null {
  if (!raw?.trim()) return null;
  const v = raw.trim();
  if (/^https?:\/\//i.test(v)) return v;
  // t.me/xxx without protocol
  if (/^(t\.me|telegram\.me)\//i.test(v)) return `https://${v}`;
  const handle = v.replace(/^@/, "");
  if (!handle) return null;
  return `https://t.me/${encodeURIComponent(handle)}`;
}

export function normalizeWhatsappHref(raw: string | null): string | null {
  if (!raw?.trim()) return null;
  const v = raw.trim();
  if (/^https?:\/\//i.test(v)) return v;
  const digits = v.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}`;
}

export function normalizePhoneHref(phone: string | null): string | null {
  if (!phone?.trim()) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return `tel:${digits}`;
}

export function formatSocialLabel(
  raw: string | null,
  kind: "instagram" | "telegram" | "whatsapp",
): string {
  if (!raw?.trim()) {
    if (kind === "instagram") return "اینستاگرام";
    if (kind === "telegram") return "تلگرام";
    return "واتساپ";
  }
  const v = raw.trim();
  if (kind === "instagram") {
    const m = v.match(/instagram\.com\/([^/?#]+)/i);
    if (m) return `@${m[1]}`;
    if (v.startsWith("@")) return v;
    if (!/^https?:/i.test(v)) return v.startsWith("@") ? v : `@${v}`;
  }
  if (kind === "telegram") {
    const m = v.match(/(?:t\.me|telegram\.me)\/([^/?#]+)/i);
    if (m) return `@${m[1]}`;
    if (v.startsWith("@")) return v;
    if (!/^https?:/i.test(v)) return `@${v.replace(/^@/, "")}`;
  }
  return v;
}

/**
 * Merge contact + social + optional general/support groups.
 */
export function resolveSiteContact(
  contactGroup: PublicSiteSetting[] | undefined,
  socialGroup?: PublicSiteSetting[] | undefined,
  extraGroups?: PublicSiteSetting[] | undefined,
): ResolvedSiteContact {
  const map = mergeMaps(
    mapOf(contactGroup),
    mapOf(socialGroup),
    mapOf(extraGroups),
  );

  const phone = pick(
    map,
    [CONTACT_KEYS.phone, "contact_phone", "contact.phone", "mobile", "tel"],
    SITE_SETTING_FALLBACKS.phone,
  );
  const email = pick(
    map,
    [CONTACT_KEYS.email, "contact_email", "contact.email", "mail"],
    SITE_SETTING_FALLBACKS.email,
  );
  const address = pick(
    map,
    [CONTACT_KEYS.address, "contact_address", "contact.address", "location"],
    SITE_SETTING_FALLBACKS.address,
  );

  const instagramRaw =
    pickOptional(map, [
      CONTACT_KEYS.instagram,
      "instagram_url",
      "contact.instagram",
      "ig",
      "insta",
    ]) ||
    SITE_SETTING_FALLBACKS.instagram ||
    null;

  const telegramRaw = pickOptional(map, [
    CONTACT_KEYS.telegram,
    "telegram_url",
    "contact.telegram",
    "tg",
    "telegram_id",
    "telegram_link",
  ]);

  const whatsappRaw = pickOptional(map, [
    CONTACT_KEYS.whatsapp,
    "whatsapp_url",
    "contact.whatsapp",
    "wa",
    "whatsapp_number",
  ]);

  return {
    phone,
    email,
    address,
    instagram: instagramRaw,
    telegram: telegramRaw,
    whatsapp: whatsappRaw,
    phoneHref: normalizePhoneHref(phone),
    emailHref: email ? `mailto:${email}` : null,
    instagramHref: normalizeInstagramHref(instagramRaw),
    telegramHref: normalizeTelegramHref(telegramRaw),
    whatsappHref: normalizeWhatsappHref(whatsappRaw),
  };
}

export function resolveSiteBrand(
  siteGroup: PublicSiteSetting[] | undefined,
): ResolvedSiteBrand {
  const site = mapOf(siteGroup);
  return {
    brandName: pick(
      site,
      [SITE_KEYS.brandName, "name", "site_name"],
      SITE_SETTING_FALLBACKS.brandName,
    ),
    tagline: pick(
      site,
      [SITE_KEYS.tagline, "slogan"],
      SITE_SETTING_FALLBACKS.tagline,
    ),
    description: pick(
      site,
      [SITE_KEYS.description, "about", "footer_description"],
      SITE_SETTING_FALLBACKS.description,
    ),
    copyrightName: pick(
      site,
      [SITE_KEYS.copyrightName, SITE_KEYS.brandName, "name"],
      SITE_SETTING_FALLBACKS.copyrightName,
    ),
  };
}
