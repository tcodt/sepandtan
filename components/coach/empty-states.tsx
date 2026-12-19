"use client";

/**
 * G2 — Unified coach empty states
 * Production Persian copy · no em-dash · no fake marketing
 */

import Link from "next/link";
import {
  Inbox,
  Users,
  FileText,
  LayoutDashboard,
  Plus,
  UserRound,
  Wallet,
  MessageSquareQuote,
  Trophy,
  CalendarClock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export type CoachEmptyType =
  | "requests"
  | "clients"
  | "plans"
  | "dashboard"
  | "profile"
  | "financial"
  | "reviews"
  | "achievements"
  | "availability"
  | "certifications";

type Props = {
  type: CoachEmptyType;
  className?: string;
};

const config: Record<
  CoachEmptyType,
  {
    icon: typeof Inbox;
    title: string;
    description: string;
    primary: { label: string; href: string } | null;
    secondary: { label: string; href: string } | null;
  }
> = {
  requests: {
    icon: Inbox,
    title: "هنوز درخواستی نیست",
    description: "وقتی هنرجو درخواست همکاری بفرستد، اینجا نمایش داده می‌شود.",
    primary: { label: "رفتن به داشبورد", href: "/coach" },
    secondary: null,
  },
  clients: {
    icon: Users,
    title: "هنرجویی ثبت نشده",
    description: "با پذیرش درخواست همکاری، هنرجویان اینجا فهرست می‌شوند.",
    primary: { label: "مشاهده درخواست‌ها", href: "/coach/requests" },
    secondary: { label: "داشبورد", href: "/coach" },
  },
  plans: {
    icon: FileText,
    title: "هنوز برنامه‌ای نساخته‌اید",
    description:
      "برنامه تمرینی یا غذایی بسازید، منتشر کنید و روی برنامه کاربر اسنپ‌شات بگذارید.",
    primary: { label: "ساخت برنامه جدید", href: "/coach/plans/new" },
    secondary: { label: "هنرجویان", href: "/coach/clients" },
  },
  dashboard: {
    icon: LayoutDashboard,
    title: "پنل مربی آماده است",
    description:
      "درخواست‌ها را مدیریت کنید، قالب برنامه بسازید و هنرجویان را پیگیری کنید.",
    primary: { label: "ساخت برنامه", href: "/coach/plans/new" },
    secondary: { label: "درخواست‌ها", href: "/coach/requests" },
  },
  profile: {
    icon: UserRound,
    title: "پروفایل مربی فعال نیست",
    description:
      "پس از تأیید درخواست مربیگری، پروفایل حرفه‌ای اینجا قابل ویرایش است.",
    primary: { label: "درخواست مربیگری", href: "/role/coach-apply?from=coach" },
    secondary: { label: "داشبورد", href: "/coach" },
  },
  financial: {
    icon: Wallet,
    title: "هنوز تراکنشی نیست",
    description:
      "پس از پرداخت هنرجویان، موجودی و تراکنش‌ها اینجا نمایش داده می‌شود.",
    primary: { label: "داشبورد", href: "/coach" },
    secondary: null,
  },
  reviews: {
    icon: MessageSquareQuote,
    title: "هنوز نظری ثبت نشده",
    description: "نظرات تأییدشدهٔ هنرجویان پس از ثبت اینجا دیده می‌شود.",
    primary: null,
    secondary: null,
  },
  achievements: {
    icon: Trophy,
    title: "دستاوردی ثبت نشده",
    description: "مدال، جام یا عنوان رسمی خود را اضافه کنید.",
    primary: null,
    secondary: null,
  },
  availability: {
    icon: CalendarClock,
    title: "بازه حضوری تعریف نشده",
    description: "روز و ساعت حضور برای نمایش به هنرجو را ثبت کنید.",
    primary: null,
    secondary: null,
  },
  certifications: {
    icon: FileText,
    title: "مدرکی ثبت نشده",
    description: "گواهی‌ها و مدارک حرفه‌ای را بارگذاری کنید.",
    primary: null,
    secondary: null,
  },
};

export function CoachEmptyState({ type, className }: Props) {
  const c = config[type];
  const Icon = c.icon;

  return (
    <Card
      className={`border-dashed border-border/70 bg-card/60 ${className ?? ""}`}
    >
      <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
          <Icon className="size-8 text-primary" aria-hidden />
        </div>
        <h3 className="mb-2 text-lg font-semibold">{c.title}</h3>
        <p className="mb-7 max-w-md text-sm leading-relaxed text-muted-foreground">
          {c.description}
        </p>
        {(c.primary || c.secondary) && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {c.primary ? (
              <Button asChild className="h-10 gap-2 rounded-xl px-5">
                <Link href={c.primary.href}>
                  {(type === "plans" || type === "dashboard") && (
                    <Plus className="size-4" />
                  )}
                  {c.primary.label}
                </Link>
              </Button>
            ) : null}
            {c.secondary ? (
              <Button
                asChild
                variant="outline"
                className="h-10 rounded-xl px-5"
              >
                <Link href={c.secondary.href}>{c.secondary.label}</Link>
              </Button>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
