"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Instagram, Mail, MapPin, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { SupportTicketsList } from "@/components/support/support-tickets-list";
import { useUserStore } from "@/lib/store/user-store";
import { getHomePathForRole } from "@/features/onboarding/utils";
import type { UserProfile } from "@/lib/types/plan";

const CHANNELS = [
  {
    icon: Phone,
    label: "تلفن",
    value: "۰۹۹۸۲۵۰۹۳۹۳",
    href: "tel:09982509393",
  },
  {
    icon: Mail,
    label: "ایمیل",
    value: "sepandtan@gmail.com",
    href: "mailto:sepandtan@gmail.com",
  },
  {
    icon: Instagram,
    label: "اینستاگرام",
    value: "@sepandtan",
    href: "https://instagram.com/sepandtan",
  },
  {
    icon: MapPin,
    label: "آدرس",
    value: "گیلان، بندر کیاشهر",
    href: null as string | null,
  },
] as const;

/** Only in-app paths — never history.back() (avoids ticket ↔ support loop). */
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
]);

function resolveSupportBackHref(
  fromParam: string | null,
  role: UserProfile["role"] | undefined,
): { href: string; label: string } {
  if (fromParam) {
    try {
      const url = new URL(fromParam, "https://sepandtan.local");
      const path = url.pathname;
      if (
        SAFE_FROM.has(path) ||
        path.startsWith("/account") ||
        path.startsWith("/coach") ||
        path.startsWith("/seller") ||
        path.startsWith("/admin")
      ) {
        // never bounce back into a ticket detail
        if (path.startsWith("/support")) {
          /* fall through */
        } else {
          const label = path.startsWith("/role-pending")
            ? "وضعیت نقش"
            : path.startsWith("/contact")
              ? "تماس"
              : path.startsWith("/dashboard")
                ? "داشبورد"
                : path.startsWith("/account")
                  ? "حساب"
                  : "بازگشت";
          return {
            href: path + url.search,
            label,
          };
        }
      }
    } catch {
      /* ignore bad from */
    }
  }

  if (role === "coach") return { href: "/coach", label: "پنل مربی" };
  if (role === "seller") return { href: "/seller", label: "پنل فروشنده" };
  if (role === "admin") return { href: "/admin", label: "پنل ادمین" };
  if (role) {
    try {
      const home = getHomePathForRole(role);
      if (home && home !== "/support") {
        return {
          href: home,
          label: home.includes("dashboard") ? "داشبورد" : "خانه",
        };
      }
    } catch {
      /* */
    }
  }
  return { href: "/account", label: "حساب" };
}

export default function SupportPage() {
  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: false,
  });
  const searchParams = useSearchParams();
  const user = useUserStore((s) => s.user);
  const back = resolveSupportBackHref(searchParams.get("from"), user?.role);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-dvh bg-background pb-20 lg:pb-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-linear-to-b from-primary/10 to-transparent" />

      <div className="relative mx-auto max-w-2xl space-y-6 px-4 py-4 sm:px-6 sm:py-6">
        <div className="flex items-center justify-between gap-3">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ms-2 h-9 gap-1.5 rounded-xl"
          >
            <Link href={back.href} replace>
              <ArrowRight className="size-4" />
              <span className="max-w-28 truncate">{back.label}</span>
            </Link>
          </Button>
          <h1 className="text-base font-bold sm:text-lg">پشتیبانی</h1>
          <div className="w-16" aria-hidden />
        </div>

        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card/90 shadow-sm">
          <div className="h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
          <div className="p-4 sm:p-5">
            <p className="text-sm leading-relaxed text-muted-foreground">
              درخواست‌های پشتیبانی‌ات را اینجا ببین و پاسخ بده. برای موضوع جدید
              از «درخواست جدید» استفاده کن.
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {CHANNELS.map((c) => {
                const inner = (
                  <span className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/30 p-2.5 text-start transition-colors hover:border-primary/30">
                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <c.icon className="size-3.5" />
                      {c.label}
                    </span>
                    <span
                      className="truncate text-xs font-medium text-foreground"
                      dir={c.label === "ایمیل" ? "ltr" : undefined}
                    >
                      {c.value}
                    </span>
                  </span>
                );
                return (
                  <li key={c.label}>
                    {c.href ? (
                      <a
                        href={c.href}
                        target={
                          c.href.startsWith("http") ? "_blank" : undefined
                        }
                        rel={
                          c.href.startsWith("http")
                            ? "noopener noreferrer"
                            : undefined
                        }
                      >
                        {inner}
                      </a>
                    ) : (
                      inner
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <SupportTicketsList />
      </div>
    </div>
  );
}
