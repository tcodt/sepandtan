"use client";

import Link from "next/link";
import { Check, Clock, FileText, Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/lib/types/plan";

type Props = {
  user: UserProfile;
  kind: "coach" | "seller";
  className?: string;
};

const STEPS = [
  { key: "submit", label: "ثبت درخواست", icon: FileText },
  { key: "review", label: "بررسی ادمین", icon: Clock },
  { key: "result", label: "نتیجه", icon: Shield },
] as const;

export function RoleApplicationProgress({ user, kind, className }: Props) {
  const status = (user.roleStatus ?? "pending").toLowerCase();
  const title = kind === "coach" ? "درخواست مربیگری" : "درخواست فروشندگی";

  const stepIndex =
    status === "approved"
      ? 2
      : status === "rejected" || status === "suspended"
        ? 2
        : status === "pending"
          ? 1
          : 0;

  return (
    <Card
      dir="rtl"
      className={cn(
        "overflow-hidden border-amber-500/30 bg-amber-500/5",
        className,
      )}
    >
      <div className="h-1 bg-linear-to-l from-amber-500 via-primary to-emerald-500" />
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Loader2 className="size-4 animate-spin text-amber-600" />
          {title}
        </CardTitle>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {status === "pending"
            ? "درخواستت ثبت شده و در صف بررسی است. به‌محض تأیید، به پنل منتقل می‌شوی."
            : status === "rejected"
              ? "درخواست رد شده است. جزئیات را در وضعیت نقش ببین."
              : status === "suspended"
                ? "نقش موقتاً معلق است."
                : "وضعیت نقش در حال به‌روزرسانی است."}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="flex items-start justify-between gap-1">
          {STEPS.map((step, i) => {
            const done =
              i < stepIndex || (i === stepIndex && status === "approved");
            const active = i === stepIndex && status === "pending";
            const Icon = step.icon;
            return (
              <li
                key={step.key}
                className="relative flex flex-1 flex-col items-center"
              >
                {i < STEPS.length - 1 ? (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-4 h-0.5 w-full translate-x-1/2",
                      i < stepIndex ? "bg-primary" : "bg-border",
                    )}
                    style={{ right: "50%", left: "-50%" }}
                  />
                ) : null}
                <span
                  className={cn(
                    "relative z-10 flex size-8 items-center justify-center rounded-full ring-4 ring-background",
                    done
                      ? "bg-primary text-primary-foreground"
                      : active
                        ? "bg-amber-500/15 text-amber-700 ring-amber-500/20 dark:text-amber-400"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {done && status === "approved" && i === 2 ? (
                    <Check className="size-4" strokeWidth={3} />
                  ) : active ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Icon className="size-4" />
                  )}
                </span>
                <span
                  className={cn(
                    "mt-2 text-center text-[11px] font-medium",
                    active || done
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-10 w-full rounded-xl"
        >
          <Link href={`/role-pending?type=${kind}`}>جزئیات وضعیت درخواست</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
