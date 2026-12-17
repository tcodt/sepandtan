"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { CoachShell } from "@/components/coach/coach-shell";
import { CoachMobileNav } from "@/components/coach/coach-mobile-nav";
import type { UserProfile } from "@/lib/types/plan";

function normalizeRole(role: string | undefined | null): string {
  return (role ?? "").toLowerCase().trim();
}

function isCoachRole(role: string | undefined | null): boolean {
  return normalizeRole(role) === "coach";
}

function isApproved(status: string | undefined | null): boolean {
  return (status ?? "").toLowerCase() === "approved";
}

/**
 * Coach panel shell.
 * Only approved coaches may access /coach/*.
 * Pending / rejected → /role-pending?type=coach
 */
export default function CoachLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const { isLoading, isAuthenticated, user } = useRequireAuth({
    requireOnboarding: false,
    blockPending: false,
    allowedRoles: ["coach"],
  });

  const access = useMemo(() => {
    if (isLoading) return "loading" as const;
    if (!isAuthenticated || !user) return "unauth" as const;
    if (!isCoachRole(user.role)) return "wrong-role" as const;
    if (!isApproved(user.roleStatus)) return "not-approved" as const;
    return "ok" as const;
  }, [isLoading, isAuthenticated, user]);

  useEffect(() => {
    if (access === "loading") return;
    if (access === "unauth") {
      router.replace("/login?next=/coach");
      return;
    }
    if (access === "wrong-role") {
      router.replace("/account");
      return;
    }
    if (access === "not-approved") {
      router.replace("/role-pending?type=coach");
    }
  }, [access, router]);

  if (access !== "ok" || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div
          className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
          role="status"
          aria-label="در حال بارگذاری"
        />
      </div>
    );
  }

  const coachUser = user as UserProfile;

  return (
    <>
      <CoachShell user={coachUser}>{children}</CoachShell>
      <CoachMobileNav user={coachUser} />
    </>
  );
}
