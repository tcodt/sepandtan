/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ClipboardList,
  Dumbbell,
  HelpCircle,
  LayoutDashboard,
  Scale,
  Sparkles,
  X,
  ChevronDown,
  Bot,
  Apple,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/lib/types/plan";

const STORAGE_KEY = "sepandtan.dashboard.guide.dismissed";

type Step = {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  done: boolean;
  icon: React.ComponentType<{ className?: string }>;
};

type Props = {
  user: UserProfile;
  className?: string;
};

/**
 * راهنمای «از کجا شروع کنم؟» برای داشبورد trainee.
 * با localStorage قابل بستن است؛ دوباره از دکمه راهنما باز می‌شود.
 */
export function DashboardWelcomeGuide({ user, className }: Props) {
  const [dismissed, setDismissed] = useState(true); // SSR-safe: hide until mount
  const [helpOpen, setHelpOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      setDismissed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  const hasPlan = Boolean(user.currentPlanId);
  const firstName = user.name?.trim().split(/\s+/)[0] || "ورزشکار";

  const steps = useMemo<Step[]>(() => {
    return [
      {
        id: "plan",
        title: "فعال‌سازی برنامه",
        description: hasPlan
          ? "برنامه تمرینی/تغذیه شما فعال است."
          : "یک پلن تناسب‌اندام انتخاب یا از مربی درخواست کن.",
        href: hasPlan ? "/plans" : "/#plans",
        cta: hasPlan ? "مشاهده برنامه" : "مشاهده پلن‌ها",
        done: hasPlan,
        icon: ClipboardList,
      },
      {
        id: "workout",
        title: "تمرین امروز",
        description: "جلسه امروز را ببین و ثبت کن.",
        href: "/workout/today",
        cta: "شروع تمرین",
        done: false,
        icon: Dumbbell,
      },
      {
        id: "nutrition",
        title: "وعده‌های غذایی",
        description: "رژیم و کالری امروز را دنبال کن.",
        href: "/nutrition",
        cta: "رژیم امروز",
        done: false,
        icon: Apple,
      },
      {
        id: "weight",
        title: "ثبت وزن",
        description: "وزن را ثبت کن تا نمودار پیشرفت ساخته شود.",
        href: "/dashboard#weight",
        cta: "ثبت وزن",
        done: false,
        icon: Scale,
      },
    ];
  }, [hasPlan]);

  const doneCount = steps.filter((s) => s.done).length;

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  const reopen = useCallback(() => {
    setDismissed(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  if (!mounted) return null;

  if (dismissed) {
    return (
      <div className={cn("flex justify-end", className)}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 rounded-xl text-xs"
          onClick={reopen}
        >
          <HelpCircle className="size-3.5" />
          راهنمای داشبورد
        </Button>
      </div>
    );
  }

  return (
    <Card
      dir="rtl"
      className={cn(
        "overflow-hidden border-primary/20 bg-linear-to-br from-primary/8 via-card to-card shadow-sm",
        className,
      )}
    >
      <CardHeader className="relative space-y-2 pb-3 sm:pb-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute inset-s-3 top-3 size-8 text-muted-foreground"
          onClick={dismiss}
          aria-label="بستن راهنما"
        >
          <X className="size-4" />
        </Button>

        <div className="flex items-start gap-3 pe-8">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <LayoutDashboard className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base sm:text-lg">
              سلام {firstName}، به داشبورد خوش آمدی
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed sm:text-sm">
              اینجا مرکز روزانه تناسب‌اندام توست: تمرین، رژیم، وزن و پیشرفت. از
              مراحل زیر شروع کن تا مسیر واضح شود.
            </CardDescription>
          </div>
        </div>

        <p className="text-[11px] tabular-nums text-muted-foreground">
          {doneCount.toLocaleString("fa-IR")} از{" "}
          {steps.length.toLocaleString("fa-IR")} مرحله کلیدی
        </p>
      </CardHeader>

      <CardContent className="space-y-3 pb-4 sm:pb-5">
        <ul className="grid gap-2 sm:grid-cols-2">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.id}>
                <Link
                  href={step.href}
                  className={cn(
                    "group flex h-full items-start gap-3 rounded-2xl border border-border/70 bg-background/70 p-3 transition-colors",
                    "hover:border-primary/35 hover:bg-background",
                    step.done && "border-emerald-500/25 bg-emerald-500/5",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                      step.done
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground group-hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {step.done ? (
                        <CheckCircle2
                          className="size-3.5 text-emerald-600 dark:text-emerald-400"
                          aria-hidden
                        />
                      ) : (
                        <Circle
                          className="size-3.5 text-muted-foreground"
                          aria-hidden
                        />
                      )}
                      <p className="text-sm font-semibold leading-none">
                        {step.title}
                      </p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                      {step.cta}
                      <ArrowLeft className="size-3 transition group-hover:-translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="rounded-xl border border-border/60 bg-muted/30">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start text-xs font-medium text-foreground"
            onClick={() => setHelpOpen((v) => !v)}
            aria-expanded={helpOpen}
          >
            <span className="inline-flex items-center gap-1.5">
              <HelpCircle className="size-3.5 text-muted-foreground" />
              این صفحه چه کار می‌کند؟
            </span>
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform",
                helpOpen && "rotate-180",
              )}
            />
          </button>
          {helpOpen ? (
            <div className="space-y-2 border-t border-border/50 px-3 py-3 text-[11px] leading-relaxed text-muted-foreground">
              <p>
                <strong className="text-foreground">آمار بالا:</strong> خلاصه
                وضعیت امروز (تمرین، کالری، وزن).
              </p>
              <p>
                <strong className="text-foreground">اقدامات سریع:</strong>{" "}
                میانبر به تمرین، رژیم، ثبت وزن و مربی AI.
              </p>
              <p>
                <strong className="text-foreground">نمودارها:</strong> روند وزن
                و تمرین در طول زمان — با ثبت روزانه پر می‌شوند.
              </p>
              <p className="flex items-start gap-1.5">
                <Bot className="mt-0.5 size-3.5 shrink-0" />
                اگر سؤال داشتی از{" "}
                <Link
                  href="/ai"
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  مربی AI
                </Link>{" "}
                کمک بگیر.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" className="h-9 gap-1.5">
            <Link href={hasPlan ? "/workout/today" : "/#plans"}>
              <Sparkles className="size-3.5" />
              {hasPlan ? "شروع تمرین امروز" : "انتخاب پلن"}
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-9 text-muted-foreground"
            onClick={dismiss}
          >
            متوجه شدم، ببند
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
