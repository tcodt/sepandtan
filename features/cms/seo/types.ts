/**
 * Public SEO — GET /seo/by-path?pagePath=
 * When missing, API returns defaults with null fields.
 */

export type PublicSeo = {
  id: string | null;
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
};

/** Safe default paths used for footer legal/info links (labels from SEO when present) */
export const FOOTER_CANDIDATE_PATHS = [
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/faq",
] as const;
