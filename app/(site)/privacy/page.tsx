import type { Metadata } from "next";

import { CmsDocumentPage } from "@/components/cms/cms-document-page";
import { PRIVACY_FALLBACK } from "@/features/cms/content/legal-fallbacks";
import { fetchSeoByPath } from "@/features/cms/seo/api";
import { buildMetadataForPath } from "@/lib/seo/build-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataForPath("/privacy", {
    title: PRIVACY_FALLBACK.pageTitle,
    description: PRIVACY_FALLBACK.description,
  });
}

export default async function PrivacyPage() {
  const seo = await fetchSeoByPath("/privacy");
  return (
    <CmsDocumentPage
      path="/privacy"
      seo={seo}
      fallback={PRIVACY_FALLBACK}
      variant="privacy"
    />
  );
}
