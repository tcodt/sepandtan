"use client";

import Link from "next/link";
import { LogOut, Settings, Flame, Home } from "lucide-react";

import { useUserStore } from "@/lib/store/user-store";
import { ModeToggle } from "@/components/common/mode-toggle";
import { Button } from "@/components/ui/button";
import { LogoutDialog } from "../common/logout-dialog";

export function DashboardHeader() {
  const user = useUserStore((s) => s.user);
  const firstName = user?.name?.trim().split(/\s+/)[0] || "ورزشکار";

  return (
    <header
      dir="rtl"
      className="sticky top-0 z-30 border-b border-border/80 bg-card/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link
          href="/account"
          className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10">
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt=""
                className="size-9 object-cover"
              />
            ) : (
              <Flame className="size-5 text-primary" aria-hidden />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-none text-foreground">
              سلام {firstName}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              داشبورد روزانه · تمرین و رژیم
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="size-9 rounded-full"
            aria-label="صفحه اصلی"
          >
            <Link href="/">
              <Home className="size-4" />
            </Link>
          </Button>
          <ModeToggle />
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="size-9 rounded-full"
            aria-label="تنظیمات"
          >
            <Link href="/settings">
              <Settings className="size-4" />
            </Link>
          </Button>
          <LogoutDialog>
            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-1.5 rounded-xl px-2 text-destructive hover:text-destructive"
            >
              <LogOut className="size-4" />
              <span className="hidden text-xs sm:inline">خروج</span>
            </Button>
          </LogoutDialog>
        </div>
      </div>
    </header>
  );
}
