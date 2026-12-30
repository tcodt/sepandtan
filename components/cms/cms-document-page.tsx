"use client";

/**
 * SepandTan-styled legal/CMS document page
 * Matches about / contact: hero orbs, badge, gradient, cards, soft CTA
 */

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  LifeBuoy,
  Shield,
  Sparkles,
} from "lucide-react";

import { SimpleRichText } from "@/components/cms/simple-rich-text";
import { Button } from "@/components/ui/button";
import type { LegalFallback } from "@/features/cms/content/legal-fallbacks";
import type { PublicSeo } from "@/features/cms/seo/types";

type Props = {
  path: string;
  seo: PublicSeo;
  fallback: LegalFallback;
  /** Visual accent for hero badge */
  variant?: "privacy" | "terms" | "default";
};

const VARIANT_META = {
  privacy: {
    badge: "حریم خصوصی",
    Icon: Shield,
    gradient: "from-primary via-emerald-600 to-sky-500",
  },
  terms: {
    badge: "قوانین استفاده",
    Icon: FileText,
    gradient: "from-primary via-orange-500 to-amber-500",
  },
  default: {
    badge: "سپندتن",
    Icon: Sparkles,
    gradient: "from-primary via-emerald-600 to-orange-500",
  },
} as const;

export function CmsDocumentPage({ seo, fallback, variant = "default" }: Props) {
  const title =
    seo.pageTitle?.trim() || seo.title?.trim() || fallback.pageTitle;
  const description = seo.description?.trim() || fallback.description;
  const body =
    seo.content?.trim() && seo.isPublished !== false
      ? seo.content.trim()
      : fallback.content;

  const meta = VARIANT_META[variant] ?? VARIANT_META.default;
  const BadgeIcon = meta.Icon;

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-24 top-0 size-80 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -inset-s-20 bottom-0 size-64 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute inset-s-1/2 top-1/3 size-48 -translate-x-1/2 rounded-full bg-orange-400/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <Link
              href="/"
              className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowRight className="size-3.5" aria-hidden />
              بازگشت به خانه
            </Link>

            <div className="mb-5 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm shadow-primary/10">
                <BadgeIcon className="size-3.5" aria-hidden />
                {meta.badge}
              </span>
            </div>

            <h1 className="text-balance text-3xl font-bold leading-snug tracking-tight text-foreground sm:text-4xl">
              <span
                className={`bg-linear-to-l ${meta.gradient} bg-clip-text text-transparent dark:via-emerald-400`}
              >
                {title}
              </span>
            </h1>

            {description ? (
              <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </p>
            ) : null}
          </motion.div>
        </div>
      </section>

      {/* Body cards */}
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4 }}
        >
          <SimpleRichText content={body} />
        </motion.div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-border/50 bg-linear-to-l from-primary/10 via-emerald-500/5 to-orange-400/10">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 sm:py-14">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35 }}
            className="space-y-4"
          >
            <p className="text-sm font-medium text-foreground">
              سوالی درباره این صفحه داری؟
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                asChild
                className="h-11 gap-2 rounded-xl shadow-md shadow-primary/15"
              >
                <Link href="/contact">
                  <LifeBuoy className="size-4" aria-hidden />
                  تماس با ما
                  <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 rounded-xl">
                <Link href="/faq">سوالات متداول</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {seo.jsonLd ? (
        <script
          type="application/ld+json"
          // CMS JSON-LD only — server-validated shape in mapSeo
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(seo.jsonLd),
          }}
        />
      ) : null}
    </div>
  );
}
