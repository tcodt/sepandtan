/**
 * SEO — swagger SEO + CreateSeoDto / UpdateSeoDto
 * Admin: GET/POST /seo · GET/PUT/DELETE /seo/{id}
 * Public: GET /seo/by-path?pagePath=
 *
 * Footer links come from showInFooter + sortOrder + isPublished (not setting).
 */

export type AdminSeo = {
  id: string;
  pagePath: string;
  pageTitle: string | null;
  content: string | null;
  isPublished: boolean;
  showInFooter: boolean;
  sortOrder: number;
  title: string | null;
  description: string | null;
  keywords: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  canonical: string | null;
  jsonLd: Record<string, unknown> | null;
  noIndex: boolean;
  noFollow: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminSeoFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  search?: string;
  isPublished?: boolean;
  showInFooter?: boolean;
  noIndex?: boolean;
  noFollow?: boolean;
};

export type AdminSeoResponse = {
  data: AdminSeo[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};

export type UpsertSeoInput = {
  pagePath: string;
  pageTitle?: string | null;
  content?: string | null;
  isPublished?: boolean;
  showInFooter?: boolean;
  sortOrder?: number;
  title?: string | null;
  description?: string | null;
  keywords?: string | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: string | null;
  canonical?: string | null;
  jsonLd?: Record<string, unknown> | null;
  noIndex?: boolean;
  noFollow?: boolean;
};
