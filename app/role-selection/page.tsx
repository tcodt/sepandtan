"use client";

/**
 * Role selection — trainee / coach apply / seller apply
 * Pending coach|seller → /role-pending?type=
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Dumbbell,
  Users,
  Store,
  Loader2,
  Lock,
  Sparkles,
  ChevronLeft,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store/user-store";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { canRequestProfessionalRole, lockFromRole } from "@/lib/role-lock";
import { cn } from "@/lib/utils";
import {
  clearRoleFlowIntent,
  setRoleFlowIntent,
} from "@/lib/auth/resolve-post-auth-path";
import type { UserProfile } from "@/lib/types/plan";

const roles = [
  {
    id: "trainee" as const,
    title: "ورزشکار",
    description:
      "برنامه تمرین و تغذیه شخصی می‌خواهم و پیشرفت خودم را پیگیری می‌کنم",
    icon: Dumbbell,
    tone: "bg-primary/10 text-primary border-primary/20",
  },
  {
    id: "coach" as const,
    title: "مربی",
    description: "می‌خواهم به عنوان مربی شاگرد داشته باشم و برنامه طراحی کنم",
    icon: Users,
    tone: "bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300",
  },
  {
    id: "seller" as const,
    title: "فروشنده",
    description: "می‌خواهم محصولات ورزشی را در فروشگاه سپندتن عرضه کنم",
    icon: Store,
    tone: "bg-amber-500/10 text-amber-800 border-amber-500/20 dark:text-amber-300",
  },
];

type SelectableRole = "trainee" | "coach" | "seller";

const DENIED = { ok: false as const, message: "ابتدا وارد حساب شوید" };

export default function RoleSelectionPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated, user } = useRequireAuth({
    requireOnboarding: false,
    blockPending: false,
  });

  const setRole = useUserStore((s) => s.setRole);
  const updateProfile = useUserStore((s) => s.updateProfile);

  const [selected, setSelected] = useState<SelectableRole | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lock = user?.professionalRoleLock ?? lockFromRole(user?.role) ?? null;

  const coachGate = user
    ? canRequestProfessionalRole(user as UserProfile, "coach")
    : DENIED;
  const sellerGate = user
    ? canRequestProfessionalRole(user as UserProfile, "seller")
    : DENIED;

  useEffect(() => {
    setRoleFlowIntent("role-selection");
  }, []);

  useEffect(() => {
    if (isLoading || !isAuthenticated || !user) return;

    if (user.role === "coach" || user.role === "seller") {
      if (user.roleStatus === "approved") {
        router.replace(user.role === "coach" ? "/coach" : "/seller");
      } else {
        router.replace(
          `/role-pending?type=${user.role === "seller" ? "seller" : "coach"}`,
        );
      }
    }
  }, [isLoading, isAuthenticated, user, router]);

  const handleContinue = async () => {
    if (!selected || !user) return;
    setIsSubmitting(true);

    try {
      if (selected === "trainee") {
        clearRoleFlowIntent();
        setRole("trainee", "approved");
        updateProfile({
          role: "trainee",
          roleStatus: "approved",
          roles: ["trainee"],
          onboardingStatus: "not_started",
          currentOnboardingStep: 1,
        });
        toast.success("عالی! حالا برنامه شخصیت را می‌سازیم");
        router.replace("/onboarding");
        return;
      }

      if (selected === "coach") {
        if (!coachGate.ok) {
          toast.error(coachGate.message);
          return;
        }
        if (user.role === "coach" && user.roleStatus === "pending") {
          router.replace("/role-pending?type=coach");
          return;
        }
        setRoleFlowIntent("coach-apply");
        router.push("/role/coach-apply?from=role-selection");
        return;
      }

      if (selected === "seller") {
        if (!sellerGate.ok) {
          toast.error(sellerGate.message);
          return;
        }
        if (user.role === "seller" && user.roleStatus === "pending") {
          router.replace("/role-pending?type=seller");
          return;
        }
        setRoleFlowIntent("seller-apply");
        router.push("/role/seller-apply?from=role-selection");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "خطایی رخ داد. دوباره تلاش کنید.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRoleDisabled = (id: SelectableRole) => {
    if (id === "coach") return !coachGate.ok;
    if (id === "seller") return !sellerGate.ok;
    return false;
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div
        dir="rtl"
        className="flex min-h-dvh items-center justify-center bg-background"
      >
        <Loader2
          className="size-8 animate-spin text-primary"
          aria-label="بارگذاری"
        />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-20 top-0 size-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -inset-s-16 bottom-0 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-lg px-4 py-10 text-center sm:px-6 sm:py-14">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" aria-hidden />
              شروع در سپندتن
            </span>
            <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">
              نقش خود را انتخاب کن
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              ورزشکار، مربی یا فروشنده. مربی و فروشنده بعد از بررسی تیم سپندتن
              فعال می‌شوند.
            </p>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-lg space-y-4 px-4 py-6 sm:px-6 sm:py-8">
        {lock ? (
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Lock className="size-3.5" />
              محدودیت نقش
            </span>
            <p className="mt-1 text-xs opacity-90">
              به دلیل سابقه نقش حرفه‌ای قبلی، برخی گزینه‌ها ممکن است در دسترس
              نباشند.
            </p>
          </div>
        ) : null}

        <ul className="space-y-3">
          {roles.map((role, i) => {
            const Icon = role.icon;
            const active = selected === role.id;
            const disabled = isRoleDisabled(role.id);
            return (
              <motion.li
                key={role.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <button
                  type="button"
                  disabled={disabled || isSubmitting}
                  onClick={() => setSelected(role.id)}
                  className={cn(
                    "w-full rounded-2xl border p-4 text-start transition-colors",
                    active
                      ? "border-primary bg-primary/5 ring-1 ring-primary/25"
                      : "border-border/70 bg-card hover:border-primary/30",
                    disabled && "cursor-not-allowed opacity-55",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl border",
                        role.tone,
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-foreground">
                          {role.title}
                        </p>
                        {disabled ? (
                          <Lock className="size-3.5 text-muted-foreground" />
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {role.description}
                      </p>
                      {disabled && role.id === "coach" && !coachGate.ok ? (
                        <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                          {coachGate.message}
                        </p>
                      ) : null}
                      {disabled && role.id === "seller" && !sellerGate.ok ? (
                        <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                          {sellerGate.message}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
              </motion.li>
            );
          })}
        </ul>

        <Button
          type="button"
          className="h-12 w-full rounded-xl text-base font-semibold"
          disabled={!selected || isSubmitting}
          onClick={() => void handleContinue()}
        >
          {isSubmitting ? (
            <Loader2 className="me-2 size-4 animate-spin" />
          ) : (
            <ChevronLeft className="me-1 size-4" />
          )}
          ادامه
        </Button>

        <p className="text-center text-[11px] text-muted-foreground">
          نقش مربی و فروشنده متقابل‌اند و پس از تأیید قابل استفاده در پنل هستند.
        </p>
      </div>
    </div>
  );
}
