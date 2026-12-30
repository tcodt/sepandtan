import type { Metadata } from "next";

import { FaqPageView } from "@/components/cms/faq-page-view";
import {
  FAQ_FALLBACK_INTRO,
  FAQ_FALLBACK_ITEMS,
} from "@/features/cms/content/legal-fallbacks";
import { fetchSeoByPath } from "@/features/cms/seo/api";
import { buildMetadataForPath } from "@/lib/seo/build-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataForPath("/faq", {
    title: "سوالات متداول",
    description: FAQ_FALLBACK_INTRO,
  });
}

export default async function FaqPage() {
  const seo = await fetchSeoByPath("/faq");
  const title = seo.pageTitle?.trim() || seo.title?.trim() || "سوالات متداول";
  const description = seo.description?.trim() || FAQ_FALLBACK_INTRO;
  const cmsContent =
    seo.content?.trim() && seo.isPublished !== false
      ? seo.content.trim()
      : null;

  return (
    <FaqPageView
      title={title}
      description={description}
      cmsContent={cmsContent}
      fallbackItems={FAQ_FALLBACK_ITEMS}
    />
  );
}
