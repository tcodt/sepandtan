"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ClipboardList,
  Sparkles,
  Target,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { clearRoleFlowIntent } from "@/lib/auth/resolve-post-auth-path";
import { needsOnboarding } from "@/features/onboarding/utils";
import type { UserProfile } from "@/lib/types/plan";

/**
 * Shown on /account for trainee (USER) who has not finished fitness onboarding.
 * Hides the default profile/fitness form until onboarding is complete.
 */
export function AccountOnboardingCta({ user }: { user: UserProfile }) {
  if (!needsOnboarding(user)) return null;

  return (
    <section
      dir="rtl"
      className="overflow-hidden rounded-3xl border border-primary/25 bg-card/90 shadow-sm backdrop-blur-md"
    >
      <div className="h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-bold text-foreground">
              اول مسیر تناسب‌اندامت را بساز
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              هنوز آنبوردینگ را تمام نکرده‌ای. تا قبل از تکمیل، فرم پروفایل
              تناسب‌اندام اینجا نشان داده نمی‌شود، باید از مسیر آنبوردینگ مشخصات
              بدنی، هدف و تجهیزات را ثبت کنی.
            </p>
          </div>
        </div>

        <ul className="grid gap-2 sm:grid-cols-3">
          {[
            {
              icon: UserRound,
              title: "مشخصات بدنی",
              desc: "قد، وزن، سن",
            },
            {
              icon: Target,
              title: "هدف تمرین",
              desc: "کاهش وزن، عضله و…",
            },
            {
              icon: ClipboardList,
              title: "تجهیزات",
              desc: "خانه یا باشگاه",
            },
          ].map((item) => (
            <li
              key={item.title}
              className="flex items-start gap-2 rounded-2xl border border-border/60 bg-muted/30 px-3 py-2.5"
            >
              <item.icon
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden
              />
              <div>
                <p className="text-xs font-semibold text-foreground">
                  {item.title}
                </p>
                <p className="text-[11px] text-muted-foreground">{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>

        <Button
          asChild
          size="lg"
          className="h-11 w-full gap-2 rounded-xl sm:w-auto"
        >
          <Link
            href="/onboarding?from=account"
            onClick={() => clearRoleFlowIntent()}
          >
            شروع / ادامه آنبوردینگ
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}
