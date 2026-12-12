"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Brain,
  Flame,
  HeartPulse,
  Sparkles,
  Target,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store/user-store";
import {
  getHomePathForRole,
  needsOnboarding,
} from "@/features/onboarding/utils";

export function HomeHero() {
  const user = useUserStore((s) => s.user);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const primary = (() => {
    if (!isAuthenticated || !user) {
      return { href: "/register", label: "شروع مسیر من" };
    }
    if (needsOnboarding(user)) {
      return { href: "/onboarding", label: "ادامه ساخت برنامه" };
    }
    return {
      href: getHomePathForRole(user.role),
      label: "ادامه در سپندتن",
    };
  })();

  const secondary =
    isAuthenticated && user
      ? { href: "/coaches", label: "مشاهده مربیان" }
      : { href: "/login", label: "ورود به حساب" };

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border/40"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -inset-s-28 -top-10 size-128 rounded-full bg-primary/20 blur-3xl dark:bg-primary/25" />
        <div className="absolute -inset-e-24 top-1/3 size-104 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute bottom-0 inset-s-1/3 size-64 rounded-full bg-orange-400/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="space-y-7 text-center lg:text-start"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm shadow-primary/10">
            <Sparkles className="size-3.5" aria-hidden />
            سپندتن · تناسب‌اندام هوشمند
          </span>

          <div className="space-y-4">
            <h1
              id="hero-heading"
              className="text-balance text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl"
            >
              بدنت را بشناس،
              <span className="mt-1 block bg-linear-to-l from-primary via-emerald-600 to-orange-500 bg-clip-text text-transparent dark:via-emerald-400">
                برنامه‌ات را بساز
              </span>
            </h1>
            <p className="mx-auto max-w-xl text-pretty text-[15px] leading-relaxed text-muted-foreground sm:text-base lg:mx-0">
              سپندتن همراه هوشمند تو برای تمرین، تغذیه و پیشرفت است. برنامه
              شخصی‌سازی‌شده، پیگیری روزانه و الهام از ورزشکارانی مثل خودت،
              همه‌چیز در یک تجربه روان و فارسی.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
            {[
              { icon: Target, label: "هدف‌محور" },
              { icon: Brain, label: "هوشمند" },
              { icon: HeartPulse, label: "پیگیری واقعی" },
              { icon: Flame, label: "انگیزه‌بخش" },
            ].map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/80 px-3 py-1.5 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-sm"
              >
                <item.icon className="size-3.5 text-primary" aria-hidden />
                {item.label}
              </span>
            ))}
          </div>

          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Button
              asChild
              size="lg"
              className="h-12 w-full rounded-2xl text-sm font-semibold shadow-lg shadow-primary/20 sm:w-auto"
            >
              <Link href={primary.href} className="gap-2">
                {primary.label}
                <ArrowLeft className="size-4" aria-hidden />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full rounded-2xl border-border/80 bg-card/50 text-sm backdrop-blur-sm sm:w-auto"
            >
              <Link href={secondary.href}>{secondary.label}</Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="relative mx-auto w-full max-w-md lg:max-w-lg"
        >
          <div className="relative overflow-hidden rounded-[1.75rem] border border-border/60 bg-card shadow-2xl shadow-primary/10">
            <div className="h-1.5 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
            <div className="relative aspect-4/5 sm:aspect-5/4 lg:aspect-4/5">
              <Image
                src="/images/man.png"
                alt="ورزشکار در حال پیشرفت با سپندتن"
                fill
                priority
                className="object-cover object-top"
                sizes="(max-width: 1024px) 90vw, 480px"
              />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-background via-background/70 to-transparent p-5 pt-24">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "برنامه", label: "شخصی" },
                    { value: "هر روز", label: "پیشرفت" },
                    { value: "جامعه", label: "ورزشکاران" },
                  ].map((s) => (
                    <motion.div
                      key={s.label}
                      whileHover={{ y: -2 }}
                      className="rounded-2xl border border-border/50 bg-card/95 px-2 py-2.5 text-center shadow-sm backdrop-blur-md"
                    >
                      <p className="text-xs font-bold text-primary sm:text-sm">
                        {s.value}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {s.label}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -inset-s-2 top-8 hidden rounded-2xl border border-border/60 bg-card/95 px-3 py-2 shadow-lg backdrop-blur-md sm:flex sm:items-center sm:gap-2"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
              <Flame className="size-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-foreground">
                انگیزه روزانه
              </p>
              <p className="text-[10px] text-muted-foreground">
                همراهت می‌مانیم
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
