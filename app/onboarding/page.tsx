"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { OnboardingRouteGuard } from "@/components/onboarding/onboarding-route-guard";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { clearRoleFlowIntent } from "@/lib/auth/resolve-post-auth-path";

export default function OnboardingPage() {
  const router = useRouter();

  const { isLoading, isAuthenticated, user } = useRequireAuth({
    requireOnboarding: false,
    onlyTrainee: true,
    blockPending: true,
  });

  useEffect(() => {
    if (!user) return;

    if (user.role === "coach" || user.role === "seller") {
      router.replace(
        user.roleStatus === "approved"
          ? user.role === "coach"
            ? "/coach"
            : "/seller"
          : `/role-pending?type=${user.role}`,
      );
      return;
    }

    if (user.onboardingCompleted || user.onboardingStatus === "completed") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  useEffect(() => {
    // جلوگیری از redirect اشتباه به coach-apply به‌خاطر intent قبلی
    clearRoleFlowIntent();
  }, []);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user || user.role !== "trainee") {
    return null;
  }

  if (user.onboardingCompleted || user.onboardingStatus === "completed") {
    return null;
  }

  return (
    <OnboardingRouteGuard>
      <OnboardingWizard />
    </OnboardingRouteGuard>
  );
}
