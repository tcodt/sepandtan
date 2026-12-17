"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Camera,
  LayoutDashboard,
  Sparkles,
  UserPlus,
} from "lucide-react";

import DomeGallery from "@/components/DomeGallery";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store/user-store";
import {
  getHomePathForRole,
  needsOnboarding,
} from "@/features/onboarding/utils";

export function HomeAthletesGallery() {
  const user = useUserStore((s) => s.user);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const secondary = (() => {
    if (!isAuthenticated || !user) {
      return {
        href: "/register",
        label: "عضویت در سپندتن",
        icon: UserPlus,
      };
    }
    if (needsOnboarding(user)) {
      return {
        href: "/onboarding",
        label: "تکمیل برنامه من",
        icon: Sparkles,
      };
    }
    return {
      href: getHomePathForRole(user.role),
      label: "رفتن به پنل من",
      icon: LayoutDashboard,
    };
  })();

  const SecondaryIcon = secondary.icon;

  return (
    <section
      id="athletes"
      aria-labelledby="athletes-heading"
      className="relative overflow-hidden border-y border-border/50 bg-muted/20"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        aria-hidden
      >
        <div className="absolute inset-s-1/4 top-0 size-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute inset-e-1/5 bottom-0 size-64 rounded-full bg-orange-400/15 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
            <Sparkles className="size-3.5" aria-hidden />
            جامعه سپندتن
          </span>
          <h2
            id="athletes-heading"
            className="text-2xl font-bold tracking-tight sm:text-3xl"
          >
            گالری ورزشکاران هفته
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            چهره‌هایی که این هفته با نظم و انگیزه درخشیدند. گالری را بچرخان، لمس
            کن و جزئیات را ببین، شاید نوبت بعدی، عکس تو باشد.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative mt-6 h-[min(70vh,560px)] w-full sm:h-[min(75vh,640px)]"
        >
          <DomeGallery grayscale={false} />
        </motion.div>

        <div className="mx-auto max-w-xl pb-14 pt-4 text-center sm:pb-16">
          <div className="rounded-3xl border border-border/70 bg-card/90 p-5 shadow-md backdrop-blur-sm sm:p-6">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Camera className="size-6" aria-hidden />
            </div>
            <h3 className="text-base font-bold text-foreground">
              تو هم در گالری باش
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              عکس پیشرفت یا لحظهٔ تمرینت را برای ما بفرست. منتخب‌های هر هفته در
              این گالری تعاملی نمایش داده می‌شوند و به بقیه انرژی می‌دهند.
            </p>
            <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
              <Button asChild className="h-11 rounded-xl gap-2">
                <Link href="/support/new?intent=athlete-gallery">
                  ارسال عکس پیشرفت
                  <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-xl gap-2"
              >
                <Link href={secondary.href}>
                  <SecondaryIcon className="size-4" aria-hidden />
                  {secondary.label}
                </Link>
              </Button>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              با ارسال عکس، رضایت نمایش عمومی در گالری سپندتن را اعلام می‌کنی.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
