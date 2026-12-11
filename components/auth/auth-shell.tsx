"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Activity,
  Brain,
  Dumbbell,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, A11y, FreeMode } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";

import { ModeToggle } from "@/components/common/mode-toggle";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = [
  {
    icon: Brain,
    title: "برنامه هوشمند",
    desc: "تمرین و تغذیه متناسب با هدف و سطح تو",
  },
  {
    icon: HeartPulse,
    title: "پیگیری روزانه",
    desc: "وزن، وعده و تمرین را یکجا ثبت کن",
  },
  {
    icon: Users,
    title: "مربی اختصاصی",
    desc: "در صورت نیاز با مربی واقعی پیش برو",
  },
] as const;

const STATS = [
  { label: "هدف‌محور", value: "AI" },
  { label: "پشتیبانی", value: "۲۴/۷" },
  { label: "امنیت داده", value: "✓" },
] as const;

type Props = {
  children: React.ReactNode;
  /** login | register — copy varies slightly */
  variant?: "login" | "register";
  className?: string;
};

/**
 * Shared auth experience: brand story + form slot.
 * Desktop: split panel. Mobile: stacked hero + form.
 */
export function AuthShell({ children, variant = "login", className }: Props) {
  const headline =
    variant === "register"
      ? "مسیر تناسب‌اندامت از اینجا شروع می‌شود"
      : "دوباره به برنامه خودت برگرد";
  const sub =
    variant === "register"
      ? "سپندتن پلتفرم هوشمند تمرین، تغذیه و مربیگری است، نه فقط یک اپ ساده."
      : "همان برنامه، همان پیشرفت، همان مربی. فقط یک ورود تا ادامه مسیر.";

  return (
    <div
      dir="rtl"
      className={cn(
        "relative flex min-h-dvh flex-col overflow-hidden bg-background",
        className,
      )}
    >
      {/* Ambient background */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
      >
        <div className="absolute -inset-s-24 top-0 size-112 rounded-full bg-primary/15 blur-3xl dark:bg-primary/20" />
        <div className="absolute -inset-e-20 bottom-0 size-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute inset-s-1/2 top-1/3 size-64 -translate-x-1/2 rounded-full bg-orange-500/5 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.035] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* Top bar */}
      <header className="relative z-20 flex items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="relative size-10 overflow-hidden rounded-xl shadow-sm ring-1 ring-border/60 transition group-hover:ring-primary/40">
            <Image
              src="/images/logo-light.jpg"
              alt="سپندتن"
              width={40}
              height={40}
              className="size-full object-cover"
              priority
            />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-foreground">
              سپندتن
            </p>
            <p className="hidden text-[11px] text-muted-foreground sm:block">
              تناسب‌اندام هوشمند
            </p>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden rounded-lg px-3 py-1.5 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground sm:inline-flex"
          >
            بازگشت به سایت
          </Link>
          <ModeToggle />
        </div>
      </header>

      {/* Body */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-8 pt-2 sm:px-6 lg:flex-row lg:items-stretch lg:gap-10 lg:px-10 lg:pb-12 lg:pt-4">
        {/* Brand panel */}
        <aside className="flex flex-col justify-between lg:w-[46%] lg:py-4">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="space-y-5"
          >
            {/* Mobile compact badge strip */}
            <div className="flex flex-wrap items-center gap-2 lg:hidden">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                <Sparkles className="size-3.5" aria-hidden />
                پلتفرم هوشمند تناسب‌اندام
              </span>
            </div>

            <div className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Dumbbell className="size-3.5" aria-hidden />
              سپندتن · AI Fitness
            </div>

            <div className="space-y-3">
              <h1 className="text-balance text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {headline}
              </h1>
              <p className="max-w-md text-pretty text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                {sub}
              </p>
            </div>

            {/* Highlights — desktop full list */}
            <ul className="hidden space-y-3 lg:block">
              {HIGHLIGHTS.map((item) => (
                <li
                  key={item.title}
                  className="flex gap-3 rounded-2xl border border-border/60 bg-card/50 p-3 backdrop-blur-sm"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <item.icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            {/* Highlights — mobile Swiper carousel */}
            <div className="lg:hidden">
              <Swiper
                modules={[Pagination, A11y, FreeMode]}
                slidesPerView={1.15}
                spaceBetween={10}
                freeMode={{
                  enabled: true,
                  sticky: true,
                  momentumBounce: false,
                }}
                pagination={{
                  clickable: true,
                  bulletActiveClass: "swiper-pagination-bullet-active!",
                }}
                a11y={{
                  enabled: true,
                  prevSlideMessage: "اسلاید قبلی",
                  nextSlideMessage: "اسلاید بعدی",
                }}
                dir="rtl"
                className="highlights-swiper! pb-8!"
              >
                {HIGHLIGHTS.map((item) => (
                  <SwiperSlide key={item.title} className="h-auto!">
                    <div className="h-full rounded-2xl border border-border/70 bg-card/70 p-3.5 backdrop-blur-sm">
                      <span className="mb-2 flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <item.icon className="size-4" aria-hidden />
                      </span>
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border border-border/50 bg-muted/40 px-2 py-3 text-center backdrop-blur-sm"
                >
                  <p className="text-base font-bold tabular-nums text-foreground sm:text-lg">
                    {s.value}
                  </p>
                  <p className="text-[10px] text-muted-foreground sm:text-[11px]">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          <p className="mt-6 hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
            <ShieldCheck className="size-3.5 shrink-0 text-emerald-600" />
            اطلاعات تو محفوظ است. می‌توانی هر زمان حساب را مدیریت کنی.
          </p>
        </aside>

        {/* Form panel */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
          className="flex flex-1 flex-col justify-center lg:max-w-md lg:ms-auto"
        >
          <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-5 shadow-xl shadow-black/5 backdrop-blur-md dark:shadow-black/30 sm:p-7">
            {/* subtle top accent */}
            <div
              className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400"
              aria-hidden
            />
            {children}
          </div>

          <p className="mt-4 text-center text-[11px] text-muted-foreground lg:hidden">
            <ShieldCheck className="me-1 inline size-3 text-emerald-600" />
            ورود امن · سپندتن
          </p>
        </motion.section>
      </div>
    </div>
  );
}

// /** Small visual step indicator for register */
// export function AuthSteps({ current }: { current: 1 | 2 }) {
//   return (
//     <div className="mb-4 flex items-center gap-2" aria-hidden>
//       <span
//         className={cn(
//           "flex size-6 items-center justify-center rounded-full text-[11px] font-bold",
//           current >= 1
//             ? "bg-primary text-primary-foreground"
//             : "bg-muted text-muted-foreground",
//         )}
//       >
//         ۱
//       </span>
//       <span className="h-px flex-1 bg-border" />
//       <span
//         className={cn(
//           "flex size-6 items-center justify-center rounded-full text-[11px] font-bold",
//           current >= 2
//             ? "bg-primary text-primary-foreground"
//             : "bg-muted text-muted-foreground",
//         )}
//       >
//         ۲
//       </span>
//       <span className="text-[11px] text-muted-foreground">حساب → شروع</span>
//     </div>
//   );
// }

export function AuthFeatureChip({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5 text-[10px] text-muted-foreground">
      <Icon className="size-3" />
      {children}
    </span>
  );
}

export { Activity, Target };
