/**
 * Banner — swagger Banner + CreateBannerDto / UpdateBannerDto
 * Admin: GET/POST /banner · PUT/DELETE /banner/{id}
 * Public: GET /banner/position · POST /banner/click/{id}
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

export const BANNER_POSITION_LABELS: Record<BannerPosition, string> = {
  HOME: "خانه",
  SIDEBAR: "سایدبار",
  MOBILE: "موبایل",
  OFF: "آفر / تخفیف",
  PRODUCT: "محصول",
  COACH: "مربی",
  PLAN: "برنامه",
  ALL: "همه صفحات",
  STORES: "فروشگاه‌ها",
};

export type AdminBanner = {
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
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  clickCount?: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminBannersFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  search?: string;
  isActive?: boolean;
};

export type AdminBannersResponse = {
  data: AdminBanner[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};

export type UpsertBannerInput = {
  title: string;
  image: string;
  position: BannerPosition[];
  imageMobile?: string | null;
  subtitle?: string | null;
  link?: string | null;
  ctaText?: string | null;
  ctaColor?: string | null;
  ctaBg?: string | null;
  campaign?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
};
