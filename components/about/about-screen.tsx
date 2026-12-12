"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Brain,
  Heart,
  LayoutDashboard,
  Leaf,
  Shield,
  Sparkles,
  Target,
  Users,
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
import {
  getHomePathForRole,
  needsOnboarding,
} from "@/features/onboarding/utils";

const VALUES = [
  {
    icon: Brain,
    title: "شخصی‌سازی واقعی",
    description:
      "برنامه بر اساس هدف، بدن و امکانات تو شکل می‌گیرد؛ نه یک قالب یکسان برای همه.",
  },
  {
    icon: Target,
    title: "مسیر روشن",
    description:
      "تمرین و تغذیه در یک جریان قابل‌فهم کنار هم قرار می‌گیرند تا بدانی هر روز چه کار کنی.",
  },
  {
    icon: Heart,
    title: "پایداری و سلامت",
    description:
      "تمرکز روی عادتی است که می‌توانی ادامه بدهی، نه وعدهٔ سریع و ناپایدار.",
  },
  {
    icon: Users,
    title: "همراهی در مسیر",
    description:
      "از ساخت حساب تا پیشرفت روزانه، سپندتن برای ماندن در مسیر طراحی شده است.",
  },
  {
    icon: Shield,
    title: "اعتماد و شفافیت",
    description:
      "تجربهٔ کاربری صادقانه؛ بدون ادعاهای بی‌پایه دربارهٔ آمار یا نتیجه‌های تضمینی.",
  },
  {
    icon: Leaf,
    title: "ساده و انسانی",
    description:
      "رابط فارسی، آرام و خوانا، تا باز کردن اپ حس سنگینی یا سردرگمی ندهد.",
  },
] as const;

const PILLARS = [
  {
    title: "تمرین",
    text: "جلسات و حرکات قابل اجرا، متناسب با سطح و تجهیزات در دسترس.",
    accent: "from-primary/20 to-primary/5",
  },
  {
    title: "تغذیه",
    text: "پیگیری وعده‌ها کنار برنامهٔ تمرین، برای هماهنگی واقعی عادت‌ها.",
    accent: "from-emerald-500/20 to-emerald-500/5",
  },
  {
    title: "پیشرفت",
    text: "ثبت وزن و روند تا ببینی تلاشت کجا اثر گذاشته است.",
    accent: "from-orange-500/20 to-orange-500/5",
  },
] as const;

function usePrimaryCta() {
  const user = useUserStore((s) => s.user);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  if (!isAuthenticated || !user) {
    return {
      href: "/register",
      label: "شروع با سپندتن",
      icon: Sparkles,
    };
  }
  if (needsOnboarding(user)) {
    return {
      href: "/onboarding",
      label: "ادامه ساخت برنامه",
      icon: Target,
    };
  }
  return {
    href: getHomePathForRole(user.role),
    label: "ادامه در پنل من",
    icon: LayoutDashboard,
  };
}

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" as const },
};

export function AboutScreen() {
  const primary = usePrimaryCta();
  const PrimaryIcon = primary.icon;
  const isGuest = primary.href === "/register";

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-24 top-0 size-80 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -inset-s-20 bottom-0 size-64 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute inset-s-1/2 top-1/3 size-48 -translate-x-1/2 rounded-full bg-orange-400/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm shadow-primary/10">
              <Sparkles className="size-3.5" aria-hidden />
              درباره سپندتن
            </span>

            <h1 className="text-balance text-3xl font-bold leading-snug tracking-tight text-foreground sm:text-4xl md:text-5xl">
              تناسب‌اندام هوشمند
              <span className="mt-2 block bg-linear-to-l from-primary via-emerald-600 to-orange-500 bg-clip-text text-transparent dark:via-emerald-400">
                برای زندگی واقعی تو
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
              سپندتن پلتفرمی است برای ساخت و پیگیری برنامهٔ تمرین و تغذیه، با
              تمرکز روی شخصی‌سازی، وضوح مسیر و تجربه‌ای که به زبان و روزمرّهٔ
              فارسی‌زبانان نزدیک باشد.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-11 rounded-xl gap-2 px-6 shadow-lg shadow-primary/20"
              >
                <Link href={primary.href}>
                  <PrimaryIcon className="size-4" aria-hidden />
                  {primary.label}
                  <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 rounded-xl px-6"
              >
                <Link href="/contact">ارتباط با ما</Link>
              </Button>
            </div>
            {isGuest ? (
              <p className="mt-3 text-[11px] text-muted-foreground">
                حساب داری؟{" "}
                <Link
                  href="/login"
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  ورود
                </Link>
              </p>
            ) : null}
          </motion.div>
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-16">
        <motion.div {...fadeUp} transition={{ duration: 0.4 }}>
          <h2 className="text-center text-xl font-bold tracking-tight sm:text-2xl">
            چرا سپندتن؟
          </h2>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            <p>
              بسیاری از برنامه‌های آماده یا با زندگی روزمره جور درنمی‌آیند یا
              بعد از چند روز فراموش می‌شوند. سپندتن برای این طراحی شده که از
              همان ابتدا بداند هدف تو چیست، و مسیر تمرین و تغذیه را طوری بچیند
              که قابل ادامه باشد.
            </p>
            <p>
              چه در خانه تمرین کنی و چه در باشگاه، ایدهٔ ما ساده است: ابزار
              شفاف، پیگیری معنادار، و فضایی که حس کند برای تو ساخته شده، نه یک
              لیست خشک از تمرین‌های عمومی.
            </p>
          </div>
        </motion.div>
      </section>

      {/* Pillars */}
      <section className="border-y border-border/50 bg-muted/25">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <motion.h2
            {...fadeUp}
            className="text-center text-xl font-bold tracking-tight sm:text-2xl"
          >
            سه رکن تجربهٔ سپندتن
          </motion.h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {PILLARS.map((item, i) => (
              <motion.li
                key={item.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.35 }}
                whileHover={{ y: -4 }}
                className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card/90 p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div
                  className={`pointer-events-none absolute -inset-e-8 -top-8 size-28 rounded-full bg-linear-to-br ${item.accent} opacity-80 blur-2xl transition-opacity group-hover:opacity-100`}
                  aria-hidden
                />
                <p className="relative text-sm font-bold text-primary">
                  {item.title}
                </p>
                <p className="relative mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                  {item.text}
                </p>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* Values */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <motion.div {...fadeUp} className="mx-auto max-w-xl text-center">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            ارزش‌هایی که روی محصول می‌بینیم
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            این‌ها فقط شعار نیستند؛ در طراحی جریان آنبوردینگ، داشبورد و پشتیبانی
            دنبال می‌شوند.
          </p>
        </motion.div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VALUES.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.li
                key={item.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ delay: i * 0.05, duration: 0.35 }}
                whileHover={{ y: -3 }}
              >
                <Card className="h-full rounded-3xl border-border/70 bg-card/80 shadow-sm transition-shadow hover:border-primary/30 hover:shadow-md">
                  <CardHeader className="pb-2">
                    <span className="mb-2 flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform group-hover:scale-105">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-xs leading-relaxed sm:text-[13px]">
                      {item.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.li>
            );
          })}
        </ul>
      </section>

      {/* Mission + auth-aware CTA */}
      <section className="border-t border-border/50 bg-linear-to-l from-primary/10 via-emerald-500/5 to-orange-400/10">
        <div className="mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
          >
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              مأموریت ما
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              کمک به فارسی‌زبانان برای ساختن عادت تمرین و تغذیهٔ پایدار، با
              ابزار هوشمند، تجربهٔ انسانی، و احترام به محدودیت‌ها و امکانات
              واقعی هر نفر.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                asChild
                className="h-11 rounded-xl gap-2 shadow-md shadow-primary/15"
              >
                <Link href={primary.href}>
                  <PrimaryIcon className="size-4" aria-hidden />
                  {isGuest ? "عضویت در سپندتن" : primary.label}
                  <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 rounded-xl">
                <Link href="/">بازگشت به صفحهٔ اصلی</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
