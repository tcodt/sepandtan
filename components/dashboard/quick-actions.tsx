"use client";

import Link from "next/link";
import { Play, Bot, Apple, Scale, ClipboardList, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

type Action = {
  href: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  primary?: boolean;
};

type Props = {
  hasPlan?: boolean;
  className?: string;
};

export function QuickActions({ hasPlan = true, className }: Props) {
  const actions: Action[] = [
    hasPlan
      ? {
          href: "/workout/today",
          label: "تمرین امروز",
          description: "شروع یا ادامه جلسه",
          icon: Play,
          primary: true,
        }
      : {
          href: "/#plans",
          label: "انتخاب پلن",
          description: "اولین قدم مسیر تناسب",
          icon: Sparkles,
          primary: true,
        },
    {
      href: "/nutrition",
      label: "رژیم امروز",
      description: "وعده‌ها و کالری",
      icon: Apple,
    },
    {
      href: "/dashboard#weight",
      label: "ثبت وزن",
      description: "پیگیری پیشرفت",
      icon: Scale,
    },
    {
      href: "/ai",
      label: "مربی AI",
      description: "سؤال و راهنمایی",
      icon: Bot,
    },
    {
      href: "/plans",
      label: "برنامه‌ها",
      description: "مشاهده و مدیریت",
      icon: ClipboardList,
    },
  ];

  return (
    <section
      dir="rtl"
      aria-label="اقدامات سریع"
      className={cn("space-y-2.5", className)}
    >
      <div className="flex items-end justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            اقدامات سریع
          </h2>
          <p className="text-[11px] text-muted-foreground">
            میانبرهای روزانه برای ادامه مسیر
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href + action.label}
              href={action.href}
              className={cn(
                "group flex flex-col gap-2.5 rounded-2xl border p-3 transition-all sm:p-3.5",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                action.primary
                  ? "border-primary/35 bg-primary/10 hover:bg-primary/15"
                  : "border-border bg-card/90 hover:border-primary/25 hover:bg-card dark:bg-card/70",
              )}
            >
              <div
                className={cn(
                  "flex size-10 items-center justify-center rounded-xl transition-colors",
                  action.primary
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground group-hover:text-foreground",
                )}
              >
                <Icon className="size-4.5" aria-hidden />
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-sm font-medium leading-snug",
                    action.primary ? "text-primary" : "text-foreground",
                  )}
                >
                  {action.label}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                  {action.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
