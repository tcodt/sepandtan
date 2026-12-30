import type { Metadata } from "next";

import { fetchSeoByPath } from "@/features/cms/seo/api";
import type { PublicSeo } from "@/features/cms/seo/types";

/**
 * Map PublicSeo → Next Metadata.
 * Safe for generateMetadata; falls back when API empty.
 */
export function seoToMetadata(
  seo: PublicSeo,
  fallback?: { title?: string; description?: string },
): Metadata {
  const title =
    seo.title?.trim() || seo.pageTitle?.trim() || fallback?.title || undefined;
  const description =
    seo.description?.trim() || fallback?.description || undefined;

  const robots: Metadata["robots"] = {
    index: !seo.noIndex,
    follow: !seo.noFollow,
  };

  const openGraph: Metadata["openGraph"] = {
    title: seo.ogTitle?.trim() || title,
    description: seo.ogDescription?.trim() || description,
    locale: "fa_IR",
    type: "website",
    ...(seo.ogImage?.trim() ? { images: [{ url: seo.ogImage.trim() }] } : {}),
  };

  return {
    title: title || undefined,
    description,
    keywords: seo.keywords?.trim() || undefined,
    alternates: seo.canonical?.trim()
      ? { canonical: seo.canonical.trim() }
      : undefined,
    robots,
    openGraph,
  };
}

/** Server helper: fetch by path and build Metadata */
export async function buildMetadataForPath(
  pagePath: string,
  fallback?: { title?: string; description?: string },
): Promise<Metadata> {
  try {
    const seo = await fetchSeoByPath(pagePath);
    return seoToMetadata(seo, fallback);
  } catch {
    return {
      title: fallback?.title,
      description: fallback?.description,
    };
  }
}
