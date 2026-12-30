/** Public site settings — GET /setting/public/group/{group} · /setting/public/key/{key} */

export type SiteSettingValue =
  | string
  | number
  | boolean
  | null
  | SiteSettingValue[]
  | { [key: string]: SiteSettingValue };

export type PublicSiteSetting = {
  key: string;
  group: string;
  value: SiteSettingValue;
};
