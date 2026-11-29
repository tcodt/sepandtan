"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Dumbbell, Users, Store, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    title: "ورزشکار / کارآموز",
    description:
      "می‌خوام برنامه تمرینی و غذایی شخصی‌سازی‌شده بگیرم و پیشرفت کنم",
    icon: Dumbbell,
    color: "bg-primary/10 text-primary",
  },
  {
    id: "coach" as const,
    title: "مربی",
    description: "می‌خوام به عنوان مربی برنامه بفروشم و شاگرد داشته باشم",
    icon: Users,
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    id: "seller" as const,
    title: "فروشنده",
    description: "می‌خوام محصولات و مکمل‌های ورزشی بفروشم",
    icon: Store,
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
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

  // TS: user ممکن است null باشد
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

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-background p-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg"
      >
        <Card className="border-border shadow-lg">
          <CardHeader className="space-y-2 text-center">
            <CardTitle className="text-xl">مسیر خود را انتخاب کنید</CardTitle>
            <CardDescription>
              مربی و فروشنده پس از تأیید ادمین فعال می‌شوند و قابل تعویض هم‌زمان
              نیستند
            </CardDescription>
            {lock ? (
              <p className="flex items-center justify-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                <Lock className="h-3.5 w-3.5" />
                قفل فعلی: {lock === "coach" ? "مربی" : "فروشنده"}
              </p>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-3">
            {roles.map((role) => {
              const Icon = role.icon;
              const isSelected = selected === role.id;

              let disabled = isSubmitting;
              let hint: string | null = null;

              if (role.id === "coach" && !coachGate.ok) {
                disabled = true;
                hint = coachGate.message;
              }
              if (role.id === "seller" && !sellerGate.ok) {
                disabled = true;
                hint = sellerGate.message;
              }

              return (
                <button
                  key={role.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelected(role.id)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-start transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-muted/40",
                    disabled && "cursor-not-allowed opacity-50",
                  )}
                >
                  <div className="flex gap-3">
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                        role.color,
                      )}
                    >
                      {disabled && role.id !== "trainee" ? (
                        <Lock className="h-5 w-5" />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{role.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {role.description}
                      </p>
                      {hint ? (
                        <p className="mt-1 text-[11px] text-destructive">
                          {hint}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}

            <Button
              className="mt-2 w-full"
              disabled={!selected || isSubmitting}
              onClick={() => void handleContinue()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  در حال ثبت…
                </>
              ) : (
                "ادامه"
              )}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
