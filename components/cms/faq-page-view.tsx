"use client";

/**
 * SepandTan FAQ — same visual language as about / contact
 */

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CircleHelp,
  LifeBuoy,
  MessageSquare,
  Sparkles,
} from "lucide-react";

import {
  FaqMarkdownBody,
  parseFaqFromMarkdown,
  SimpleRichText,
} from "@/components/cms/simple-rich-text";
import { Button } from "@/components/ui/button";
import type { FaqItem } from "@/features/cms/content/legal-fallbacks";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  description: string;
  cmsContent: string | null;
  fallbackItems: FaqItem[];
};

function FaqDetails({
  id,
  question,
  index,
  children,
}: {
  id: string;
  question: string;
  index: number;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-20px" }}
      transition={{ delay: Math.min(index * 0.04, 0.24), duration: 0.35 }}
    >
      <details
        id={id}
        className={cn(
          "group relative overflow-hidden rounded-3xl border border-border/70 bg-card/80 shadow-sm",
          "open:border-primary/30 open:shadow-md open:shadow-primary/5",
        )}
      >
        <div
          className="pointer-events-none absolute -inset-e-8 -top-8 size-24 rounded-full bg-primary/10 opacity-0 blur-2xl transition-opacity group-open:opacity-100"
          aria-hidden
        />
        <summary className="relative cursor-pointer list-none px-4 py-4 text-start marker:content-none sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">
              {(index + 1).toLocaleString("fa-IR")}
            </span>
            <span className="flex-1 pt-1 text-sm font-semibold leading-snug text-foreground sm:text-[15px]">
              {question}
            </span>
            <span
              aria-hidden
              className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition-transform group-open:rotate-45 group-open:border-primary/40 group-open:text-primary"
            >
              +
            </span>
          </span>
        </summary>
        <div className="relative space-y-2 border-t border-border/50 px-4 pb-4 pt-3 sm:px-5 sm:ps-15">
          {children}
        </div>
      </details>
    </motion.div>
  );
}

export function FaqPageView({
  title,
  description,
  cmsContent,
  fallbackItems,
}: Props) {
  const fromCms = cmsContent?.trim() ? parseFaqFromMarkdown(cmsContent) : [];
  const useStructured = fromCms.length >= 2;

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-24 top-0 size-80 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -inset-s-16 bottom-0 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute inset-s-1/3 top-1/4 size-40 rounded-full bg-orange-400/10 blur-3xl" />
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
                <CircleHelp className="size-3.5" aria-hidden />
                راهنمای سپندتن
              </span>
            </div>

            <h1 className="text-balance text-3xl font-bold leading-snug tracking-tight sm:text-4xl">
              <span className="bg-linear-to-l from-primary via-emerald-600 to-orange-500 bg-clip-text text-transparent dark:via-emerald-400">
                {title}
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Items */}
      <section className="mx-auto max-w-3xl space-y-3 px-4 py-10 sm:px-6 sm:py-14">
        {useStructured ? (
          fromCms.map((item, i) => (
            <FaqDetails
              key={`${item.q}-${i}`}
              id={`cms-${i}`}
              question={item.q}
              index={i}
            >
              <FaqMarkdownBody text={item.a} />
            </FaqDetails>
          ))
        ) : cmsContent?.trim() ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-border/70 bg-card/80 p-5 shadow-sm sm:p-6"
          >
            <SimpleRichText content={cmsContent} />
          </motion.div>
        ) : (
          fallbackItems.map((item, i) => (
            <FaqDetails
              key={item.id}
              id={item.id}
              question={item.question}
              index={i}
            >
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </FaqDetails>
          ))
        )}
      </section>

      {/* CTA */}
      <section className="border-t border-border/50 bg-linear-to-l from-primary/10 via-emerald-500/5 to-orange-400/10">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 sm:py-14">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-3"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" aria-hidden />
              هنوز ابهام داری؟
            </span>
            <p className="text-sm text-muted-foreground">
              از تماس عمومی یا پشتیبانی داخل اپ پیگیری کن.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
              <Button
                asChild
                className="h-11 gap-2 rounded-xl shadow-md shadow-primary/15"
              >
                <Link href="/contact">
                  <MessageSquare className="size-4" aria-hidden />
                  تماس با ما
                  <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 gap-2 rounded-xl"
              >
                <Link href="/support">
                  <LifeBuoy className="size-4" aria-hidden />
                  پشتیبانی
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
