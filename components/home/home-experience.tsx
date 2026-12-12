"use client";

import { motion } from "framer-motion";
import { Camera, MessageCircleHeart, Trophy } from "lucide-react";

const ITEMS = [
  {
    icon: Trophy,
    title: "لحظه‌های قهرمانی خودت",
    text: "هر رکورد کوچک، هر هفته منظم، بخشی از داستان توست. سپندتن کمک می‌کند این مسیر را ببینی و جشن بگیری.",
  },
  {
    icon: Camera,
    title: "گالری ورزشکاران هفته",
    text: "عکس پیشرفتت را بفرست؛ منتخب‌ها در گالری تعاملی صفحه اصلی می‌درخشند و به بقیه انرژی می‌دهند.",
  },
  {
    icon: MessageCircleHeart,
    title: "حس تعلق به یک مسیر مشترک",
    text: "تنها نیستی. کنار کسانی هستی که مثل تو برای نسخهٔ بهتر خودشان تلاش می‌کنند.",
  },
] as const;

export function HomeExperience() {
  return (
    <section
      aria-labelledby="experience-heading"
      className="border-y border-border/50 bg-linear-to-b from-muted/40 via-background to-muted/30"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="experience-heading"
            className="text-2xl font-bold tracking-tight sm:text-3xl"
          >
            تجربه‌ای فراتر از یک برنامه خشک
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            سپندتن فقط لیست تمرین نیست؛ فضایی است برای پیشرفت، دیده شدن و ماندن
            در مسیر.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {ITEMS.map((item, i) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="rounded-3xl border border-border/60 bg-card/90 p-6 shadow-sm backdrop-blur-sm"
            >
              <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <item.icon className="size-6" aria-hidden />
              </span>
              <h3 className="text-base font-bold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.text}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
