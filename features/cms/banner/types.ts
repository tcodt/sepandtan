/**
 * Public Banner — GET /banner/position · POST /banner/click/{id}
 * Mirrors swagger Banner entity (active + in-window only from API).
 */

export const BANNER_POSITIONS = [
  "HOME",
  "SIDEBAR",
  "MOBILE",
  "OFF",
  "PRODUCT",
  "COACH",
  "PLAN",
  "ALL",
  "STORES",
] as const;

export type BannerPosition = (typeof BANNER_POSITIONS)[number];

export type PublicBanner = {
  id: string;
  title: string;
  image: string;
  imageMobile: string | null;
  subtitle: string | null;
  link: string | null;
  ctaText: string | null;
  ctaColor: string | null;
  ctaBg: string | null;
  campaign: string | null;
  position: BannerPosition[];
  sortOrder: number;
};
