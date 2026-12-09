"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Dumbbell,
  Store,
  CheckCircle2,
  Info,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  setRoleFlowIntent,
  clearRoleFlowIntent,
} from "@/lib/auth/resolve-post-auth-path";
import type { UserProfile } from "@/lib/types/plan";
import {
  getCoachEntryPath,
  getStoreEntryPath,
  isCoachApplyPath,
  isCoachPendingPath,
  isStoreApplyPath,
  isStorePendingPath,
} from "@/features/role/utils/coach-entry-path";

type Props = {
  user: UserProfile;
  className?: string;
};

/**
 * Optional upgrade to COACH / STORE.
 * - Only shown to trainee (USER) or coach/seller in any state.
 * - Mutually exclusive: coach ⟂ seller.
 * - Single apply path: /role/coach-apply (never /coach/apply).
 */
export function ProfessionalUpgradeSection({ user, className }: Props) {
  const lock = user.professionalRoleLock;

  const coachHref = getCoachEntryPath(user);
  const storeHref = getStoreEntryPath(user);

  /* ------------------------------ Coach: active / pending ------------------------------ */

  if (user.role === "coach") {
    const approved = user.roleStatus === "approved";
    const pending = user.roleStatus === "pending";

    return (
      <Card dir="rtl" className={cn("border-border/60", className)}>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm sm:text-base">نقش مربی</CardTitle>
            <Badge
              variant={approved ? "default" : "outline"}
              className="rounded-full text-[11px]"
            >
              {approved ? "فعال" : pending ? "در انتظار تأیید" : "غیرفعال"}
            </Badge>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            {approved
              ? "حساب مربیگری شما تأیید شده است. مدیریت برنامه، مدارک و شاگردان از پنل مربی انجام می‌شود."
              : pending
                ? "درخواست مربیگری ثبت شده و توسط ادمین بررسی می‌شود."
                : "وضعیت حساب مربیگری شما فعال نیست. برای پیگیری با پشتیبانی تماس بگیرید."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="sm" className="gap-1.5">
            <Link href={coachHref}>
              {approved ? (
                <>
                  <Dumbbell className="size-4" aria-hidden="true" />
                  ورود به پنل مربی
                </>
              ) : pending ? (
                <>
                  <Clock className="size-4" aria-hidden="true" />
                  وضعیت درخواست
                </>
              ) : (
                <>
                  <XCircle className="size-4" aria-hidden="true" />
                  جزئیات وضعیت
                </>
              )}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  /* ------------------------------ Seller: active / pending ------------------------------ */

  if (user.role === "seller") {
    const approved = user.roleStatus === "approved";
    const pending = user.roleStatus === "pending";

    return (
      <Card dir="rtl" className={cn("border-border/60", className)}>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm sm:text-base">نقش فروشنده</CardTitle>
            <Badge
              variant={approved ? "default" : "outline"}
              className="rounded-full text-[11px]"
            >
              {approved ? "فعال" : pending ? "در انتظار تأیید" : "غیرفعال"}
            </Badge>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            {approved
              ? "فروشگاه شما فعال است. محصولات، سفارش‌ها و تسویه از پنل فروشنده مدیریت می‌شود."
              : pending
                ? "درخواست فروشندگی ثبت شده و در صف بررسی ادمین است."
                : "وضعیت حساب فروشندگی شما فعال نیست. برای پیگیری با پشتیبانی تماس بگیرید."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="sm" className="gap-1.5">
            <Link href={storeHref}>
              {approved ? (
                <>
                  <Store className="size-4" aria-hidden="true" />
                  ورود به پنل فروشنده
                </>
              ) : pending ? (
                <>
                  <Clock className="size-4" aria-hidden="true" />
                  وضعیت درخواست
                </>
              ) : (
                <>
                  <XCircle className="size-4" aria-hidden="true" />
                  جزئیات وضعیت
                </>
              )}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  /* ------------------------------ Trainee: optional upgrade ------------------------------ */

  const canCoach = lock !== "seller";
  const canStore = lock !== "coach";

  if (!canCoach && !canStore) return null;

  return (
    <section dir="rtl" className={cn("space-y-3", className)}>
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-foreground sm:text-base">
          ارتقا حساب
        </h2>
        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          اختیاری است. فقط در صورت نیاز به مربیگری یا فروشگاه درخواست دهید.
          نقش‌های مربی و فروشنده هم‌زمان قابل دریافت نیستند.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {canCoach ? (
          <Card className="border-violet-500/20 bg-violet-500/4 shadow-none">
            <CardHeader className="space-y-2 pb-2">
              <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-background">
                <Dumbbell
                  className="size-5 text-violet-600 dark:text-violet-400"
                  aria-hidden="true"
                />
              </div>
              <CardTitle className="text-sm">مربیگری</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                ارسال درخواست نقش مربی. پس از تأیید ادمین، پنل مربی فعال می‌شود.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <ul className="space-y-1 text-[11px] text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className="size-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  مدیریت برنامه و شاگرد
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className="size-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  مدارک و تخصص‌ها
                </li>
              </ul>
              <Button asChild size="sm" className="mt-1 h-10 w-full gap-1.5">
                <Link
                  href={coachHref}
                  onClick={() => {
                    if (isCoachApplyPath(coachHref)) {
                      setRoleFlowIntent("coach-apply");
                    } else {
                      clearRoleFlowIntent();
                    }
                  }}
                >
                  {isCoachPendingPath(coachHref)
                    ? "وضعیت درخواست مربیگری"
                    : isCoachApplyPath(coachHref)
                      ? "درخواست مربیگری"
                      : "ورود به پنل مربی"}
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {canStore ? (
          <Card className="border-amber-500/20 bg-amber-500/4 shadow-none">
            <CardHeader className="space-y-2 pb-2">
              <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-background">
                <Store
                  className="size-5 text-amber-700 dark:text-amber-400"
                  aria-hidden="true"
                />
              </div>
              <CardTitle className="text-sm">فروشگاه</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                ارسال درخواست نقش فروشنده. پس از تأیید ادمین، پنل فروشنده فعال
                می‌شود.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <ul className="space-y-1 text-[11px] text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className="size-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  مدیریت محصول و سفارش
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className="size-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  تسویه از کیف پول
                </li>
              </ul>
              <Button
                asChild
                size="sm"
                variant="secondary"
                className="mt-1 h-10 w-full gap-1.5"
              >
                <Link
                  href={storeHref}
                  onClick={() => {
                    if (isStoreApplyPath(storeHref)) {
                      setRoleFlowIntent("seller-apply");
                    } else {
                      clearRoleFlowIntent();
                    }
                  }}
                >
                  {isStorePendingPath(storeHref)
                    ? "وضعیت درخواست فروشندگی"
                    : isStoreApplyPath(storeHref)
                      ? "درخواست فروشندگی"
                      : "ورود به پنل فروشنده"}
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </section>
  );
}
