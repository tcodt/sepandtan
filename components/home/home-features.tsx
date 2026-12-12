"use client";

import { motion } from "framer-motion";
import {
  Activity,
  Apple,
  Brain,
  LineChart,
  Sparkles,
  Users,
} from "lucide-react";

const FEATURES = [
  {
    icon: Brain,
    title: "برنامه هوشمند مخصوص تو",
    description:
      "با شناخت هدف، بدن و امکاناتت، مسیر تمرین و تغذیه را طوری می‌چینیم که واقعاً قابل اجرا باشد.",
    accent: "from-primary/20 to-primary/5",
  },
  {
    icon: Activity,
    title: "تمرین شفاف و انگیزه‌بخش",
    description:
      "جلسات و حرکات را واضح می‌بینی، پیشرفت را حس می‌کنی و هر روز یک قدم جلوتر می‌روی.",
    accent: "from-emerald-500/20 to-emerald-500/5",
  },
  {
    icon: Apple,
    title: "تغذیه هماهنگ با زندگی واقعی",
    description:
      "وعده‌ها و پیگیری تغذیه کنار تمرین معنا پیدا می‌کند؛ نه برنامه جدا و فراموش‌شدنی.",
    accent: "from-orange-500/20 to-orange-500/5",
  },
  {
    icon: LineChart,
    title: "پیشرفتی که دیده می‌شود",
    description:
      "وزن، روند و دستاوردهایت در یک نگاه؛ تا بدانی تلاشت کجا اثر گذاشته است.",
    accent: "from-sky-500/20 to-sky-500/5",
  },
  {
    icon: Users,
    title: "مربی و جامعه ورزشکاران",
    description:
      "از مربیان سپندتن الهام بگیر و اگر بخواهی، مسیر حرفه‌ای‌تری را با مربی ادامه بده.",
    accent: "from-violet-500/20 to-violet-500/5",
  },
  {
    icon: Sparkles,
    title: "تجربه‌ای که حس خوب می‌دهد",
    description:
      "طراحی فارسی، روان و دلنشین، تا هر بار باز کردن اپ، حس شروع دوباره و انرژی تازه داشته باشی.",
    accent: "from-fuchsia-500/20 to-fuchsia-500/5",
  },
] as const;

export function HomeFeatures() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
          امکانات سپندتن
        </p>
        <h2
          id="features-heading"
          className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          چرا ورزشکارها سپندتن را دوست دارند؟
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          همه‌چیز برای این طراحی شده که شروع کنی، ادامه بدهی و نتیجه‌ات را حس
          کنی، با تجربه‌ای که به زبان و زندگی تو نزدیک است.
        </p>
      </div>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <motion.li
            key={f.title}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.35, delay: i * 0.05 }}
            whileHover={{ y: -4 }}
            className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card p-5 shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/5"
          >
            <div
              className={`pointer-events-none absolute -inset-e-6 -top-6 size-28 rounded-full bg-linear-to-br ${f.accent} blur-2xl transition-opacity group-hover:opacity-100 opacity-70`}
              aria-hidden
            />
            <span className="relative mb-4 flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15 transition-transform group-hover:scale-105">
              <f.icon className="size-5" aria-hidden />
            </span>
            <h3 className="relative text-sm font-bold text-foreground sm:text-[15px]">
              {f.title}
            </h3>
            <p className="relative mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
              {f.description}
            </p>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
