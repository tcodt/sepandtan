"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, type ComponentType } from "react";
import { LogOut, PanelRightClose, PanelRightOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/lib/types/plan";
import { LogoutDialog } from "@/components/common/logout-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  COACH_PRIMARY_NAV,
  COACH_DESKTOP_FOOTER_NAV,
  isCoachBuilderRoute,
  isCoachNavActive,
} from "@/features/coach/nav-config";

type Props = {
  user: UserProfile;
  children: React.ReactNode;
};

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  description?: string;
};

function avatarSrc(user: UserProfile): string | null {
  const u = user as UserProfile & {
    avatar?: string | null;
    avatarUrl?: string | null;
  };
  return u.avatarUrl || u.avatar || null;
}

export function CoachShell({ user, children }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const isFullBleed = isCoachBuilderRoute(pathname);

  const initials =
    user.name
      ?.split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .slice(0, 2)
      .join("") ?? "م";

  const photo = avatarSrc(user);

  return (
    <TooltipProvider delayDuration={200}>
      {/* ================= Sidebar — Desktop ================= */}
      <aside
        aria-label="ناوبری اصلی پنل مربی"
        className={cn(
          "fixed inset-y-0 right-0 z-40 hidden flex-col md:flex",
          "border-l border-border/80 bg-card",
          "shadow-[0_0_0_1px_hsl(var(--border)/0.4),-8px_0_24px_-12px_rgba(0,0,0,0.12)]",
          "dark:bg-card/90 dark:shadow-none dark:backdrop-blur-xl",
          "motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-in-out",
          collapsed ? "w-19" : "w-64",
        )}
      >
        {/* Brand */}
        <div className="relative overflow-hidden border-b border-border/80">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400"
            aria-hidden
          />
          <div
            className={cn(
              "relative flex items-center gap-3",
              collapsed ? "justify-center p-3 pt-4" : "p-4 pt-5",
            )}
          >
            <Link
              href="/coach"
              className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/12 ring-1 ring-primary/15 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="داشبورد مربی"
            >
              <Image
                src="/images/logo-light.jpg"
                alt=""
                width={40}
                height={40}
                className="rounded-full"
                priority
              />
            </Link>
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-foreground">
                  پنل مربی
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  سپندتن · مدیریت هنرجو
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {/* Primary nav */}
        <nav
          className={cn(
            "min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain p-2.5",
            "scrollbar-thin [scrollbar-color:transparent_transparent]",
            "hover:[scrollbar-color:rgba(148,163,184,0.35)_transparent]",
            "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:bg-transparent",
            "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent",
            "hover:[&::-webkit-scrollbar-thumb]:bg-zinc-400/30",
          )}
        >
          {!collapsed ? (
            <p className="mb-1.5 px-3 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              کار اصلی
            </p>
          ) : (
            <div className="h-2" aria-hidden />
          )}

          {COACH_PRIMARY_NAV.map((item) => (
            <SidebarLink
              key={item.href}
              item={item}
              collapsed={collapsed}
              active={isCoachNavActive(pathname, item.href)}
            />
          ))}
        </nav>

        {/* Footer */}
        <div className="space-y-0.5 border-t border-border/80 p-2.5">
          <Link
            href="/account"
            title={collapsed ? "حساب کاربری" : undefined}
            className={cn(
              "mb-0.5 flex items-center gap-3 rounded-xl transition-colors",
              "hover:bg-accent/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              collapsed ? "justify-center px-1 py-2" : "px-2.5 py-2",
            )}
          >
            <Avatar className="size-9 shrink-0 border border-border/70 shadow-sm">
              {photo ? <AvatarImage src={photo} alt={user.name} /> : null}
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            {!collapsed ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium leading-tight">
                  {user.name}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  مربی تأییدشده
                </p>
              </div>
            ) : null}
          </Link>

          {!collapsed ? <Separator className="my-1.5 bg-border/70" /> : null}

          {!collapsed ? (
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              حساب
            </p>
          ) : null}

          {COACH_DESKTOP_FOOTER_NAV.map((item) => (
            <SidebarLink
              key={item.href}
              item={item}
              collapsed={collapsed}
              active={isCoachNavActive(pathname, item.href)}
            />
          ))}

          <LogoutDialog>
            <button
              type="button"
              title={collapsed ? "خروج" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl text-sm text-destructive transition-colors",
                "hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "dark:hover:bg-destructive/15",
                collapsed ? "justify-center px-2 py-2.5" : "px-3.5 py-2.5",
              )}
            >
              <LogOut className="size-4.5 shrink-0" aria-hidden />
              {!collapsed ? <span className="truncate">خروج</span> : null}
            </button>
          </LogoutDialog>
        </div>

        {/* Collapse toggle */}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "باز کردن منو" : "جمع کردن منو"}
          aria-pressed={collapsed}
          className={cn(
            "absolute -left-3 top-18 z-50 flex size-7 items-center justify-center rounded-full",
            "border border-border/80 bg-card text-muted-foreground shadow-md",
            "hover:border-primary/30 hover:bg-accent hover:text-foreground",
            "dark:bg-background dark:shadow-none dark:hover:border-white/20",
            "motion-safe:transition-all motion-safe:duration-200",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
        >
          {collapsed ? (
            <PanelRightOpen className="size-3.5" aria-hidden />
          ) : (
            <PanelRightClose className="size-3.5" aria-hidden />
          )}
        </button>
      </aside>

      {/* ================= Main ================= */}
      <main
        className={cn(
          "flex min-h-dvh min-w-0 flex-1 flex-col bg-muted/40 dark:bg-muted/30",
          isFullBleed
            ? "pb-0"
            : "pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-0",
          "motion-safe:transition-[margin] motion-safe:duration-300 motion-safe:ease-in-out",
          collapsed ? "md:mr-19" : "md:mr-64",
        )}
      >
        {isFullBleed ? (
          children
        ) : (
          <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-7">
            {children}
          </div>
        )}
      </main>
    </TooltipProvider>
  );
}

function SidebarLink({
  item,
  collapsed,
  active,
}: {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
}) {
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl text-sm transition-all",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        collapsed ? "justify-center px-2 py-2.5" : "px-3.5 py-2.5",
        active
          ? "bg-primary/10 font-semibold text-primary shadow-sm shadow-primary/5 ring-1 ring-inset ring-primary/25 dark:bg-primary/15 dark:ring-primary/20"
          : "text-muted-foreground hover:bg-accent/90 hover:text-foreground",
      )}
    >
      {active ? (
        <span
          className="absolute inset-e-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-s-full bg-primary"
          aria-hidden
        />
      ) : null}
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
          active
            ? "bg-primary/15 text-primary"
            : "bg-transparent text-muted-foreground group-hover:text-foreground",
          collapsed && "size-9",
        )}
      >
        <Icon className="size-4.5" aria-hidden />
      </span>
      {!collapsed ? (
        <span className="min-w-0 flex-1">
          <span className="block truncate leading-tight">{item.label}</span>
          {item.description && active ? (
            <span className="mt-0.5 block truncate text-[10px] font-normal text-primary/70">
              {item.description}
            </span>
          ) : null}
        </span>
      ) : null}
    </Link>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="left" className="text-xs">
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}
