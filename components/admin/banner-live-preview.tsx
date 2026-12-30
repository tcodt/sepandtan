"use client";

/**
 * Live demo of banner as admin edits form fields (useWatch — no form.watch).
 */

import Image from "next/image";
import { useMemo } from "react";
import { ImageIcon, Monitor, Smartphone } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatJalaliFa } from "@/lib/jalali";
import {
  BANNER_POSITION_LABELS,
  type BannerPosition,
} from "@/features/admin/banners/types";

export type BannerPreviewValues = {
  title: string;
  image: string;
  imageMobile: string;
  subtitle: string;
  link: string;
  ctaText: string;
  ctaColor: string;
  ctaBg: string;
  campaign: string;
  position: string[];
  isActive: boolean;
  startsAt: string;
  endsAt: string;
};

function resolveSrc(src: string): string {
  if (!src?.trim()) return "";
  if (
    /^https?:\/\//i.test(src) ||
    src.startsWith("data:") ||
    src.startsWith("/")
  ) {
    return src.trim();
  }
  const base =
    process.env.NEXT_PUBLIC_MEDIA_CDN_URL?.replace(/\/$/, "") ||
    "https://c333224.parspack.net";
  return `${base}/${src.replace(/^\//, "")}`;
}

type Props = {
  values: BannerPreviewValues;
  className?: string;
};

export function BannerLivePreview({ values, className }: Props) {
  const desktop = resolveSrc(values.image);
  const mobile = resolveSrc(values.imageMobile) || desktop;
  const hasImage = Boolean(desktop);

  const positions = useMemo(() => {
    return (values.position ?? [])
      .map((p) => BANNER_POSITION_LABELS[p as BannerPosition] ?? p)
      .filter(Boolean);
  }, [values.position]);

  const windowLabel = useMemo(() => {
    const s = values.startsAt?.trim()
      ? formatJalaliFa(values.startsAt)
      : "بدون شروع";
    const e = values.endsAt?.trim()
      ? formatJalaliFa(values.endsAt)
      : "بدون پایان";
    return `${s} ← ${e}`;
  }, [values.startsAt, values.endsAt]);

  const ctaStyle =
    values.ctaText && (values.ctaColor || values.ctaBg)
      ? {
          color: values.ctaColor || "#fff",
          backgroundColor: values.ctaBg || "#0f172a",
        }
      : undefined;

  return (
    <div
      className={cn(
        "space-y-3 rounded-2xl border border-border/70 bg-muted/20 p-3 sm:p-4",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">پیش‌نمایش زنده</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-medium",
              values.isActive
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                : "bg-muted text-muted-foreground",
            )}
          >
            {values.isActive ? "فعال" : "غیرفعال"}
          </span>
          {values.campaign?.trim() ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
              {values.campaign}
            </span>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Monitor className="size-3.5" aria-hidden />
          دسکتاپ
        </p>
        <div className="relative aspect-21/9 w-full overflow-hidden rounded-xl border border-border/60 bg-background">
          {hasImage ? (
            <Image
              src={desktop}
              alt={values.title || "پیش‌نمایش بنر"}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 480px"
              unoptimized
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <ImageIcon className="size-8 opacity-50" />
              <span className="text-xs">تصویر دسکتاپ را آپلود کنید</span>
            </div>
          )}
          {hasImage ? (
            <>
              <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 space-y-1 p-3">
                <p className="line-clamp-1 text-sm font-bold text-white">
                  {values.title?.trim() || "عنوان بنر"}
                </p>
                {values.subtitle?.trim() ? (
                  <p className="line-clamp-2 text-[11px] text-white/90">
                    {values.subtitle}
                  </p>
                ) : null}
                {values.ctaText?.trim() ? (
                  <span
                    className="inline-flex h-7 items-center rounded-lg px-2.5 text-[11px] font-semibold"
                    style={ctaStyle}
                  >
                    {values.ctaText}
                  </span>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Smartphone className="size-3.5" aria-hidden />
          موبایل
          {!values.imageMobile?.trim() && hasImage ? (
            <span className="text-[10px]">(همان دسکتاپ)</span>
          ) : null}
        </p>
        <div className="mx-auto w-full max-w-55">
          <div className="relative aspect-4/5 overflow-hidden rounded-2xl border border-border/60 bg-background shadow-sm">
            {hasImage ? (
              <Image
                src={mobile}
                alt=""
                fill
                className="object-cover"
                sizes="220px"
                unoptimized
                aria-hidden
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <ImageIcon className="size-6 opacity-40" />
              </div>
            )}
            {hasImage ? (
              <>
                <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 space-y-1 p-2.5">
                  <p className="line-clamp-2 text-xs font-bold text-white">
                    {values.title?.trim() || "عنوان بنر"}
                  </p>
                  {values.ctaText?.trim() ? (
                    <span
                      className="inline-flex h-6 items-center rounded-md px-2 text-[10px] font-semibold"
                      style={ctaStyle}
                    >
                      {values.ctaText}
                    </span>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div className="space-y-1 border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
        <p>
          <span className="text-foreground/80">موقعیت: </span>
          {positions.length ? positions.join(" · ") : "انتخاب نشده"}
        </p>
        <p dir="ltr" className="text-start">
          <span className="text-foreground/80">بازه: </span>
          {windowLabel}
        </p>
        {values.link?.trim() ? (
          <p className="truncate font-mono text-[10px]" dir="ltr">
            {values.link}
          </p>
        ) : null}
      </div>
    </div>
  );
}
