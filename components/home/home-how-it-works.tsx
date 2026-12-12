"use client";

import { motion } from "framer-motion";

const STEPS = [
  {
    step: "۰۱",
    title: "وارد دنیای سپندتن شو",
    description:
      "حساب بساز و با چند کلیک به جمع ورزشکارهای در حال پیشرفت بپیوند.",
  },
  {
    step: "۰۲",
    title: "خودت را معرفی کن",
    description:
      "هدف، بدن و سبک تمرینت را بگو تا برنامه دقیقاً برای تو شکل بگیرد.",
  },
  {
    step: "۰۳",
    title: "هر روز یک قدم",
    description:
      "تمرین و تغذیه را دنبال کن، ثبت کن و ببین چطور آرام‌آرام قوی‌تر می‌شوی.",
  },
  {
    step: "۰۴",
    title: "درخشش در جامعه",
    description:
      "پیشرفتت را ثبت کن؛ شاید عکس تو در گالری ورزشکاران هفته بدرخشد.",
  },
] as const;

export function HomeHowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-heading"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-2 text-xs font-semibold text-primary">مسیر ساده</p>
        <h2
          id="how-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          از امروز تا نسخهٔ بهتر تو
        </h2>
        <p className="mt-3 text-sm text-muted-foreground">
          چهار گام روشن، بدون سردرگمی، با حس پیشرفت از همان روز اول.
        </p>
      </div>

      <ol className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <motion.li
            key={s.step}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06 }}
            className="relative rounded-3xl border border-border/70 bg-card p-5 pt-6 shadow-sm"
          >
            <span className="mb-3 block text-2xl font-black tabular-nums text-primary/30">
              {s.step}
            </span>
            <h3 className="text-sm font-bold text-foreground">{s.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
              {s.description}
            </p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
