"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Instagram,
  LifeBuoy,
  LogIn,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Ticket,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useUserStore } from "@/lib/store/user-store";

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

/**
 * Public contact page — channels only.
 * Support tickets live under /support (auth).
 */
export default function ContactPage() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -end-20 top-0 size-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -start-16 bottom-0 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <MessageSquare className="size-3.5" aria-hidden />
              تماس با سپندتن
            </span>
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              ما اینجاییم تا کمکت کنیم
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              از طریق کانال‌های زیر با ما در ارتباط باش. برای پیگیری موضوع داخل
              اپ، از بخش پشتیبانی حسابت استفاده کن.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
        <ul className="grid gap-3 sm:grid-cols-2">
          {CHANNELS.map((c, i) => {
            const inner = (
              <Card className="h-full rounded-2xl border-border/70 transition-colors hover:border-primary/30">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <c.icon className="size-4" />
                    </span>
                    {c.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p
                    className="text-sm font-medium text-foreground"
                    dir={c.label === "ایمیل" ? "ltr" : undefined}
                  >
                    {c.value}
                  </p>
                </CardContent>
              </Card>
            );
            return (
              <motion.li
                key={c.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                {c.href ? (
                  <a
                    href={c.href}
                    target={c.href.startsWith("http") ? "_blank" : undefined}
                    rel={
                      c.href.startsWith("http")
                        ? "noopener noreferrer"
                        : undefined
                    }
                    className="block h-full"
                  >
                    {inner}
                  </a>
                ) : (
                  inner
                )}
              </motion.li>
            );
          })}
        </ul>

        <Card className="rounded-3xl border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <LifeBuoy className="size-4 text-primary" />
              پشتیبانی داخل اپ
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed sm:text-sm">
              تیکت‌های پشتیبانی، پیگیری و پاسخ‌دهی سریع‌تر دارند. برای استفاده
              از این بخش، وارد حساب خود شو و از بخش پشتیبانی استفاده کن.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 sm:flex-row">
            {isAuthenticated ? (
              <>
                <Button asChild className="h-11 flex-1 rounded-xl gap-2">
                  <Link href="/support">
                    <Ticket className="size-4" />
                    تیکت‌های من
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 flex-1 rounded-xl gap-2"
                >
                  <Link href="/support/new">
                    درخواست جدید
                    <ArrowLeft className="size-4" />
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild className="h-11 w-full rounded-xl gap-2">
                <Link href="/login?next=/support">
                  <LogIn className="size-4" />
                  ورود برای پشتیبانی داخل اپ
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
