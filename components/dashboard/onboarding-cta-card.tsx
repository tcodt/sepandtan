"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Sparkles,
  UserRound,
  Target,
  Ruler,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { clearRoleFlowIntent } from "@/lib/auth/resolve-post-auth-path";

const STEPS = [
  {
    title: "مشخصات پایه",
    description: "سن، جنسیت و سطح فعالیت",
    icon: UserRound,
  },
  {
    title: "هدف تناسب‌اندام",
    description: "کاهش وزن، عضله‌سازی یا حفظ آمادگی",
    icon: Target,
  },
  {
    title: "اندازه‌ها",
    description: "قد و وزن برای محاسبه برنامه",
    icon: Ruler,
  },
] as const;

export function OnboardingCtaCard({ className }: { className?: string }) {
  return (
    <Card
      dir="rtl"
      className={
        className ??
        "border-primary/25 bg-linear-to-br from-primary/10 via-card to-card shadow-sm"
      }
    >
      <CardHeader className="space-y-3 pb-3">
        <div className="flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-background text-primary">
          <Sparkles className="size-6" aria-hidden />
        </div>
        <div className="space-y-1.5">
          <CardTitle className="text-lg sm:text-xl">
            یک قدم تا داشبورد کامل
          </CardTitle>
          <CardDescription className="text-xs leading-relaxed sm:text-sm">
            هنوز پروفایل تناسب‌اندام کامل نشده. با چند سؤال کوتاه، برنامه و آمار
            روزانه برای تو فعال می‌شود.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <ul className="space-y-2.5">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/60 px-3 py-2.5"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    <span className="tabular-nums text-muted-foreground">
                      {(i + 1).toLocaleString("fa-IR")}.{" "}
                    </span>
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {step.description}
                  </p>
                </div>
                <Circle className="mt-1 size-3.5 shrink-0 text-muted-foreground/50" />
              </li>
            );
          })}
        </ul>

        <div className="space-y-2">
          <Button asChild className="h-11 w-full gap-1.5 text-base">
            <Link
              href="/onboarding?from=dashboard"
              onClick={() => clearRoleFlowIntent()}
            >
              شروع تکمیل پروفایل
              <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
            <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            کمتر از ۲ دقیقه · قابل ویرایش بعداً
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
