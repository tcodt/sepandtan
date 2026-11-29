"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { getRoleMismatchRedirect } from "@/features/onboarding/utils";

export default function DashboardPage() {
  const router = useRouter();

  const { isLoading, isAuthenticated, user } = useRequireAuth({
    requireOnboarding: false, // اجباری نکن؛ فقط CTA
    blockCoach: true,
    blockSeller: true,
    blockPending: true,
    onlyTrainee: true,
  });

  useEffect(() => {
    if (!user) return;
    const href = getRoleMismatchRedirect(user, "/dashboard");
    if (href && !href.startsWith("/onboarding")) {
      router.replace(href);
    }
  }, [user, router]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (user.role === "coach" || user.role === "seller") return null;

  return <DashboardShell />;
}
