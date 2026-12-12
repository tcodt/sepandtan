"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store/user-store";
import {
  getHomePathForRole,
  needsOnboarding,
} from "@/features/onboarding/utils";

export function HomeFinalCta() {
  const user = useUserStore((s) => s.user);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  let href = "/register";
  let label = "شروع رایگان با سپندتن";

  if (isAuthenticated && user) {
    if (needsOnboarding(user)) {
      href = "/onboarding";
      label = "ساخت برنامه من";
    } else {
      href = getHomePathForRole(user.role);
      label = "ادامه مسیر در سپندتن";
    }
  }

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden border-t border-border/50"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute inset-0 bg-linear-to-l from-primary/15 via-emerald-500/10 to-orange-400/10" />
        <div className="absolute inset-s-1/2 top-0 size-80 -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
      </div>

      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 py-16 text-center sm:px-6 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="space-y-4"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" />
            همین امروز
          </span>
          <h2
            id="final-cta-heading"
            className="text-2xl font-bold tracking-tight sm:text-3xl"
          >
            آماده‌ای نسخهٔ قوی‌تر خودت را ببینی؟
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
            به جمع کسانی بپیوند که با سپندتن تمرین می‌کنند، تغذیه را جدی
            می‌گیرند و پیشرفت را جشن می‌گیرند.
          </p>
        </motion.div>

        <Button
          asChild
          size="lg"
          className="h-12 rounded-2xl px-8 text-sm font-semibold shadow-lg shadow-primary/25"
        >
          <Link href={href} className="gap-2">
            {label}
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}
