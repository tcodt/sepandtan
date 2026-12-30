"use client";

/**
 * Public contact — channels from public Settings (same contract as Footer).
 * Support tickets live under /support (auth).
 */

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  LifeBuoy,
  LogIn,
  MessageSquare,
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
import { buildContactChannels } from "@/features/cms/settings/channels";
import { useSiteSettings } from "@/features/cms/settings/hooks/use-site-settings";
import { useUserStore } from "@/lib/store/user-store";

export default function ContactPage() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const { contact, brand, isLoading } = useSiteSettings();
  const channels = buildContactChannels(contact);

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-20 top-0 size-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -inset-s-16 bottom-0 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <MessageSquare className="size-3.5" aria-hidden />
              تماس با {brand.brandName}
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
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-border/50 bg-muted/30"
              />
            ))}
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {channels.map((c, i) => {
              const Icon = c.icon;
              const inner = (
                <Card className="h-full rounded-2xl border-border/70 transition-colors hover:border-primary/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      {c.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p
                      className="text-sm font-medium text-foreground"
                      dir={c.dir}
                    >
                      {c.value}
                    </p>
                  </CardContent>
                </Card>
              );
              return (
                <motion.li
                  key={c.id}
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
        )}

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
                <Button asChild className="h-11 flex-1 gap-2 rounded-xl">
                  <Link href="/support">
                    <Ticket className="size-4" />
                    تیکت‌های من
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 flex-1 gap-2 rounded-xl"
                >
                  <Link href="/support/new">
                    درخواست جدید
                    <ArrowLeft className="size-4" />
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild className="h-11 w-full gap-2 rounded-xl">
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
