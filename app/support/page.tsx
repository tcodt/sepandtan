"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { SupportTicketsList } from "@/components/support/support-tickets-list";
import { useUserStore } from "@/lib/store/user-store";
import { getHomePathForRole } from "@/features/onboarding/utils";
import type { UserProfile } from "@/lib/types/plan";

const SAFE_FROM = new Set([
  "/account",
  "/dashboard",
  "/role-pending",
  "/contact",
  "/settings",
  "/coach",
  "/seller",
  "/admin",
  "/",
  "/support/new",
]);

function resolveBack(
  fromParam: string | null,
  role: UserProfile["role"] | undefined,
): { href: string; label: string } {
  if (fromParam) {
    try {
      const url = new URL(fromParam, "https://sepandtan.local");
      const path = url.pathname;
      if (
        (SAFE_FROM.has(path) ||
          path.startsWith("/account") ||
          path.startsWith("/coach") ||
          path.startsWith("/seller") ||
          path.startsWith("/admin")) &&
        path !== "/support" &&
        !path.match(/^\/support\/[^/]+$/)
      ) {
        return {
          href: path + url.search,
          label: path.startsWith("/account")
            ? "حساب"
            : path.startsWith("/dashboard")
              ? "داشبورد"
              : path.startsWith("/contact")
                ? "تماس"
                : "بازگشت",
        };
      }
    } catch {
      /* ignore */
    }
  }
  const home = role ? getHomePathForRole(role) : "/account";
  return {
    href: home,
    label:
      role === "coach"
        ? "پنل مربی"
        : role === "seller"
          ? "پنل فروشنده"
          : role === "admin"
            ? "ادمین"
            : "حساب",
  };
}

export default function SupportPage() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from");
  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: false,
  });
  const user = useUserStore((s) => s.user);
  const back = resolveBack(from, user?.role);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border/70 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-2 px-3 py-2.5 sm:px-4">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="size-9 rounded-full"
          >
            <Link href={back.href} replace aria-label={back.label}>
              <ArrowRight className="size-5" />
            </Link>
          </Button>
          <h1 className="flex-1 text-base font-bold sm:text-lg">پشتیبانی</h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3 py-4 sm:px-4 sm:py-6">
        <SupportTicketsList />
      </main>
    </div>
  );
}
