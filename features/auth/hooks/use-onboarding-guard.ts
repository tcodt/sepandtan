"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { needsOnboarding } from "@/features/onboarding/utils";

/**
 * Onboarding را روی dashboard اجباری نکن (فقط CTA).
 * روی featureهای trainee (غیر dashboard) می‌توانی محدود کنی.
 */
export function useOnboardingGuard(options?: { enforce?: boolean }) {
  const enforce = options?.enforce ?? false;
  const { user, isReady, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!enforce) return;
    if (!isReady || !isAuthenticated || !user) return;
    if (pathname.startsWith("/onboarding")) return;
    if (pathname.startsWith("/dashboard")) return;
    if (pathname.startsWith("/role")) return;
    if (pathname.startsWith("/account")) return;

    if (needsOnboarding(user)) {
      router.replace("/onboarding");
    }
  }, [enforce, isReady, isAuthenticated, user, pathname, router]);
}
