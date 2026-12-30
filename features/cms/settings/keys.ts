/**
 * Canonical public setting keys (group + key).
 * Admin must set isPublic=true for these to appear on the site.
 *
 * Seed in /admin/settings — then Footer + Contact read the same contract.
 */

export const SETTING_GROUPS = {
  contact: "contact",
  site: "site",
  social: "social",
  support: "support",
} as const;

/** Keys inside group "contact" */
export const CONTACT_KEYS = {
  phone: "phone",
  email: "email",
  address: "address",
  /** Full URL or @handle */
  instagram: "instagram",
  /** Full URL t.me/... */
  telegram: "telegram",
  /** Full URL or phone digits for wa.me */
  whatsapp: "whatsapp",
} as const;

/** Keys inside group "site" */
export const SITE_KEYS = {
  brandName: "brand_name",
  tagline: "tagline",
  description: "description",
  copyrightName: "copyright_name",
} as const;

/** Safe fallbacks when API has no value (never marketing fluff beyond brand facts) */
export const SITE_SETTING_FALLBACKS = {
  brandName: "سپندتن",
  tagline: "تناسب‌اندام هوشمند",
  description:
    "سپندتن همراه هوشمند تو برای تمرین، تغذیه و پیشرفت است؛ برنامه شخصی‌سازی‌شده و پیگیری واقعی در یک تجربه فارسی روان.",
  copyrightName: "سپندتن",
  phone: "۰۹۹۸۲۵۰۹۳۹۳",
  email: "sepandtan@gmail.com",
  address: "گیلان، بندر کیاشهر",
  instagram: "https://instagram.com/sepandtan",
  telegram: "",
  whatsapp: "",
} as const;

export type ResolvedSiteContact = {
  phone: string;
  email: string;
  address: string;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
  phoneHref: string | null;
  emailHref: string | null;
  instagramHref: string | null;
  telegramHref: string | null;
  whatsappHref: string | null;
};

export type ResolvedSiteBrand = {
  brandName: string;
  tagline: string;
  description: string;
  copyrightName: string;
};
