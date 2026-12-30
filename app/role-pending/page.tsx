"use client";

/**
 * Role pending / result — coach & seller application status
 * Full responsive · SepandTan shell · sync via useRoleStatusSync
 */

import { useSearchParams, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  Clock,
  ArrowLeft,
  Check,
  Loader2,
  Mail,
  CalendarClock,
  LogOut,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Ban,
  Shield,
  Headphones,
  Home,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useUserStore } from "@/lib/store/user-store";
import { logoutRequest } from "@/lib/api/auth";
import {
  useRoleStatusSync,
  type RoleSyncState,
} from "@/features/role/hooks/use-role-status-sync";
import { cn } from "@/lib/utils";

const formatFaDate = (d: Date) =>
  new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);

const addBusinessDays = (from: Date, days: number): Date => {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 5 && day !== 6) added++;
  }
  return d;
};

function Stepper({ state }: { state: RoleSyncState }) {
  const steps = [
    {
      key: "submitted",
      label: "ثبت",
      full: "ثبت درخواست",
      stepState: "done" as const,
    },
    {
      key: "review",
      label: "بررسی",
      full: "در حال بررسی",
      stepState: state === "pending" ? ("active" as const) : ("done" as const),
    },
    {
      key: "result",
      label:
        state === "rejected"
          ? "رد"
          : state === "suspended"
            ? "معلق"
            : state === "approved"
              ? "تأیید"
              : "نتیجه",
      full:
        state === "rejected"
          ? "رد شد"
          : state === "suspended"
            ? "معلق"
            : state === "approved"
              ? "تأیید شد"
              : "نتیجه",
      stepState:
        state === "pending"
          ? ("upcoming" as const)
          : state === "approved"
            ? ("done" as const)
            : ("active" as const),
    },
  ];

  return (
    <ol
      className="flex items-start justify-between gap-1 sm:gap-2"
      aria-label="مراحل بررسی"
    >
      {steps.map((step, i) => (
        <li
          key={step.key}
          className="relative flex min-w-0 flex-1 flex-col items-center"
        >
          {i < steps.length - 1 ? (
            <span
              aria-hidden
              className={cn(
                "absolute top-3.5 h-0.5 w-full sm:top-4",
                step.stepState === "done" ? "bg-primary" : "bg-border",
              )}
              style={{ right: "50%", left: "-50%" }}
            />
          ) : null}

          <span
            className={cn(
              "relative z-10 flex size-7 items-center justify-center rounded-full ring-4 ring-background sm:size-8",
              step.stepState === "done" && "bg-primary text-primary-foreground",
              step.stepState === "active" &&
                "bg-primary/10 text-primary ring-primary/15",
              step.stepState === "upcoming" && "bg-muted text-muted-foreground",
            )}
          >
            {step.stepState === "done" ? (
              <Check className="size-3.5 sm:size-4" strokeWidth={3} />
            ) : step.stepState === "active" && state === "pending" ? (
              <Loader2 className="size-3.5 animate-spin sm:size-4" />
            ) : step.stepState === "active" && state === "rejected" ? (
              <XCircle className="size-3.5 text-destructive sm:size-4" />
            ) : step.stepState === "active" && state === "suspended" ? (
              <Ban className="size-3.5 sm:size-4" />
            ) : (
              <Clock className="size-3.5 sm:size-4" />
            )}
          </span>

          <span
            className={cn(
              "mt-1.5 max-w-full px-0.5 text-center text-[10px] font-medium leading-tight sm:mt-2 sm:text-[11px]",
              step.stepState === "active" && "text-foreground",
              step.stepState === "done" && "text-foreground/70",
              step.stepState === "upcoming" && "text-muted-foreground",
            )}
          >
            <span className="sm:hidden">{step.label}</span>
            <span className="hidden sm:inline">{step.full}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border/70 bg-card/80 p-3 sm:p-3.5">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:size-9">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-sm font-semibold leading-relaxed text-foreground">
          {value}
        </p>
      </div>
    </div>
  );
}

function PendingSkeleton() {
  return (
    <div
      className="w-full max-w-md animate-pulse space-y-4 px-1"
      aria-busy="true"
    >
      <div className="mx-auto h-10 w-28 rounded-xl bg-muted/60" />
      <div className="h-44 rounded-3xl border border-border/50 bg-card" />
      <div className="h-32 rounded-3xl border border-border/50 bg-card" />
      <div className="h-11 rounded-xl bg-muted/50" />
    </div>
  );
}

function ResultHeader({
  state,
  roleLabel,
}: {
  state: RoleSyncState;
  roleLabel: string;
}) {
  if (state === "approved") {
    return (
      <header className="space-y-2.5 border-b border-border/60 px-4 pb-5 pt-6 text-center sm:space-y-3 sm:px-6 sm:pt-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="size-3.5" />
          تأیید شد
        </span>
        <h1 className="text-balance text-lg font-bold tracking-tight text-foreground sm:text-2xl">
          درخواست {roleLabel} شما تأیید شد
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          می‌توانید وارد پنل اختصاصی خود شوید. تا لحظاتی دیگر منتقل می‌شوید.
        </p>
      </header>
    );
  }

  if (state === "rejected") {
    return (
      <header className="space-y-2.5 border-b border-border/60 px-4 pb-5 pt-6 text-center sm:space-y-3 sm:px-6 sm:pt-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
          <XCircle className="size-3.5" />
          رد شد
        </span>
        <h1 className="text-balance text-lg font-bold tracking-tight text-foreground sm:text-2xl">
          درخواست {roleLabel} رد شد
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          درخواست شما تأیید نشد. می‌توانید دوباره از حساب اقدام کنید یا با
          پشتیبانی در تماس باشید.
        </p>
      </header>
    );
  }

  if (state === "suspended") {
    return (
      <header className="space-y-2.5 border-b border-border/60 px-4 pb-5 pt-6 text-center sm:space-y-3 sm:px-6 sm:pt-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
          <Ban className="size-3.5" />
          معلق شده
        </span>
        <h1 className="text-balance text-lg font-bold tracking-tight text-foreground sm:text-2xl">
          حساب {roleLabel} شما معلق است
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          دسترسی موقتاً محدود شده است. برای جزئیات با پشتیبانی تماس بگیرید.
        </p>
      </header>
    );
  }

  return (
    <header className="space-y-2.5 border-b border-border/60 px-4 pb-5 pt-6 text-center sm:space-y-3 sm:px-6 sm:pt-7">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        <Clock className="size-3.5" />
        در حال بررسی
      </span>
      <h1 className="text-balance text-lg font-bold tracking-tight text-foreground sm:text-2xl">
        درخواست {roleLabel} شما در حال بررسی است
      </h1>
      <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
        درخواست ثبت شد و تیم سپندتن آن را بررسی می‌کند. تا اعلام نتیجه، پنل
        حرفه‌ای در دسترس نیست.
      </p>
    </header>
  );
}

export default function RolePendingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const typeParam = (searchParams.get("type") || "").toLowerCase();

  const { isLoading, isAuthenticated, user } = useRequireAuth({
    requireOnboarding: false,
    blockPending: false,
  });

  const { syncState, refetch, isChecking } = useRoleStatusSync(
    !isLoading && isAuthenticated,
  );

  async function handleLogout() {
    try {
      await logoutRequest();
    } finally {
      useUserStore.getState().logout();
      router.replace("/login");
    }
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div
        dir="rtl"
        className="flex min-h-dvh items-center justify-center bg-background px-4 py-8"
      >
        <PendingSkeleton />
      </div>
    );
  }

  const isCoach =
    typeParam === "coach" ||
    user?.role === "coach" ||
    (!typeParam && user?.role !== "seller");
  const roleLabel = isCoach ? "مربیگری" : "فروشندگی";
  const panelHref = isCoach ? "/coach" : "/seller";
  const estimated = addBusinessDays(new Date(), 3);
  const displayName =
    user?.name?.trim() || user?.email?.trim() || "کاربر سپندتن";

  return (
    <div dir="rtl" className="relative flex min-h-dvh flex-col bg-background">
      {/* Background — full viewport, safe on mobile */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
      >
        <div className="absolute -inset-e-16 -top-10 size-56 rounded-full bg-primary/15 blur-3xl sm:-inset-e-20 sm:size-72" />
        <div className="absolute -inset-s-12 bottom-0 size-44 rounded-full bg-amber-500/10 blur-3xl sm:-inset-s-16 sm:size-56" />
      </div>

      {/* Top safe area bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:size-10 sm:rounded-2xl">
            <Shield className="size-4 sm:size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              سپندتن
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              وضعیت درخواست نقش
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LogOut className="size-3.5" />
          <span className="hidden xs:inline sm:inline">خروج</span>
        </button>
      </div>

      {/* Centered card */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-3 py-4 sm:px-6 sm:py-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="w-full max-w-md"
        >
          {/* Identity chip */}
          <div className="mb-3 flex items-center justify-center gap-2 sm:mb-4">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/70 bg-card/80 px-3 py-1 text-[11px] text-muted-foreground backdrop-blur-sm">
              <UserRound className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{displayName}</span>
              <span className="text-border">·</span>
              <span className="shrink-0 font-medium text-foreground">
                {roleLabel}
              </span>
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border/70 bg-card/95 shadow-xl shadow-black/5 backdrop-blur-md sm:rounded-3xl">
            <ResultHeader state={syncState} roleLabel={roleLabel} />

            <div className="space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-5">
              <Stepper state={syncState} />

              {syncState === "pending" ? (
                <div className="space-y-2 sm:space-y-2.5">
                  <InfoRow
                    icon={<CalendarClock className="size-4" />}
                    label="زمان تقریبی بررسی"
                    value={`تا ${formatFaDate(estimated)} (۱ تا ۳ روز کاری)`}
                  />
                  <InfoRow
                    icon={<Mail className="size-4" />}
                    label="نحوه اطلاع‌رسانی"
                    value="اعلان داخل اپ و ایمیل ثبت‌شده"
                  />
                  <InfoRow
                    icon={<Home className="size-4" />}
                    label="در این مدت"
                    value="صفحه اصلی و پشتیبانی در دسترس است؛ پنل بعد از تأیید باز می‌شود"
                  />
                </div>
              ) : null}

              {syncState === "approved" ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-center text-sm text-emerald-800 dark:text-emerald-300 sm:p-4">
                  در حال انتقال به پنل شما...
                </div>
              ) : null}

              {/* Actions — stack on mobile, comfortable tap targets */}
              <div className="flex flex-col gap-2 sm:gap-2.5">
                {syncState === "approved" ? (
                  <Button
                    className="h-11 w-full rounded-xl font-semibold sm:h-12"
                    onClick={() => router.replace(panelHref)}
                  >
                    ورود به پنل
                    <ArrowLeft className="ms-1 size-4" />
                  </Button>
                ) : null}

                {syncState === "pending" ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full rounded-xl sm:h-12"
                      disabled={isChecking}
                      onClick={() => void refetch()}
                    >
                      {isChecking ? (
                        <Loader2 className="me-2 size-4 animate-spin" />
                      ) : (
                        <RefreshCw className="me-2 size-4" />
                      )}
                      بررسی مجدد وضعیت
                    </Button>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button
                        type="button"
                        className="h-11 w-full rounded-xl font-semibold sm:h-12"
                        onClick={() => router.replace("/")}
                      >
                        <Home className="me-2 size-4" />
                        خانه
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 w-full rounded-xl sm:h-12"
                        onClick={() =>
                          router.replace("/support?from=/role-pending")
                        }
                      >
                        <Headphones className="me-2 size-4" />
                        پشتیبانی
                      </Button>
                    </div>
                  </>
                ) : null}

                {syncState === "rejected" || syncState === "suspended" ? (
                  <>
                    <Button
                      className="h-11 w-full rounded-xl font-semibold sm:h-12"
                      onClick={() => router.replace("/account")}
                    >
                      بازگشت به حساب
                      <ArrowLeft className="ms-1 size-4" />
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 w-full rounded-xl sm:h-12"
                      onClick={() =>
                        router.replace("/support?from=/role-pending")
                      }
                    >
                      <Headphones className="me-2 size-4" />
                      تماس با پشتیبانی
                    </Button>
                    {/* Keep role-selection as secondary recovery, not primary CTA */}
                    <button
                      type="button"
                      className="pt-1 text-center text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                      onClick={() => router.replace("/role-selection")}
                    >
                      یا انتخاب نقش از ابتدا
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <p className="mt-4 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-center text-[11px] leading-relaxed text-muted-foreground">
            {syncState === "pending"
              ? "وضعیت هر چند ثانیه به‌صورت خودکار همگام می‌شود."
              : syncState === "approved"
                ? "تا لحظاتی دیگر به پنل منتقل می‌شوید."
                : "در صورت نیاز با پشتیبانی در تماس باشید."}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
