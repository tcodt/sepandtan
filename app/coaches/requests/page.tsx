"use client";

/**
 * User plan-requests — GET /plan-request/my + pay flow
 */

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, ClipboardList } from "lucide-react";

import { MyRequestsList } from "@/components/coaches/my-requests-list";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { Button } from "@/components/ui/button";

export default function MyRequestsPage() {
  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: false,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-16 top-0 size-64 rounded-full bg-primary/12 blur-3xl" />
          <div className="absolute -inset-s-12 bottom-0 size-48 rounded-full bg-sky-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex items-start gap-2">
            <Link
              href="/coaches"
              className="-me-1 mt-0.5 rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              aria-label="بازگشت به مربیان"
            >
              <ChevronRight className="size-5" />
            </Link>
            <motion.div
              className="min-w-0 flex-1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <ClipboardList className="size-3.5" aria-hidden />
                درخواست برنامه
              </span>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                درخواست‌های من
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                وضعیت درخواست‌ها، پذیرش مربی و پرداخت برنامه را اینجا پیگیری کن.
              </p>
            </motion.div>
            <Button
              asChild
              variant="outline"
              className="h-10 shrink-0 rounded-xl"
            >
              <Link href="/coaches">مربیان</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <MyRequestsList />
      </div>
    </div>
  );
}
