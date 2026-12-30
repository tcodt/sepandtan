/**
 * Site Setting — swagger Setting + CreateSiteSettingDto
 * Admin: GET /setting/admin/group, GET /setting/admin/key/{key}
 * Upsert: POST /setting (upsert by key)
 * Delete: DELETE /setting/{key}
 * Public: GET /setting/public/group/{group}, GET /setting/public/key/{key}
 */

/** Value can be string | number | boolean | array | object per swagger */
export type SiteSettingValue =
  | string
  | number
  | boolean
  | null
  | SiteSettingValue[]
  | { [key: string]: SiteSettingValue };

export type AdminSiteSetting = {
  key: string;
  group: string;
  value: SiteSettingValue;
  isPublic: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminSettingsFilters = {
  /** Filter by group; omit for all groups returned by admin endpoint */
  group?: string;
  /** When true, include value in list (swagger default true) */
  detail?: boolean;
};

export type UpsertSiteSettingInput = {
  key: string;
  value: SiteSettingValue;
  group?: string;
  isPublic?: boolean;
};

/** Known groups used by product (not enforced by API; UI convenience) */
export const SETTING_GROUP_OPTIONS = [
  { value: "general", label: "عمومی" },
  { value: "site", label: "سایت" },
  { value: "contact", label: "تماس" },
  { value: "home", label: "خانه" },
  { value: "legal", label: "قوانین و لینک‌ها" },
  { value: "support", label: "پشتیبانی" },
] as const;

export type SettingGroupValue = (typeof SETTING_GROUP_OPTIONS)[number]["value"];
