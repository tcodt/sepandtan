import type { Metadata } from "next";

import { CmsDocumentPage } from "@/components/cms/cms-document-page";
import { TERMS_FALLBACK } from "@/features/cms/content/legal-fallbacks";
import { fetchSeoByPath } from "@/features/cms/seo/api";
import { buildMetadataForPath } from "@/lib/seo/build-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataForPath("/terms", {
    title: TERMS_FALLBACK.pageTitle,
    description: TERMS_FALLBACK.description,
  });
}

export default async function TermsPage() {
  const seo = await fetchSeoByPath("/terms");
  return (
    <CmsDocumentPage
      path="/terms"
      seo={seo}
      fallback={TERMS_FALLBACK}
      variant="terms"
    />
  );
}
