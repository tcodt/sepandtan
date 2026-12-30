/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Renders public banners for admin-selected positions.
 * GET /banner/position?positions=… · click → POST /banner/click/{id}
 *
 * Uses <img> (not next/image) so CDN hosts work without remotePatterns misses.
 */

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  usePublicBanners,
  useTrackBannerClick,
} from "@/features/cms/banner/hooks/use-public-banners";
import type { BannerPosition, PublicBanner } from "@/features/cms/banner/types";
import { cn } from "@/lib/utils";

export type BannerLayout = "hero" | "strip" | "compact";

type Props = {
  positions: BannerPosition[];
  layout?: BannerLayout;
  className?: string;
  hideWhenEmpty?: boolean;
  preferMobileImage?: boolean;
};

function resolveBannerSrc(src: string): string {
  if (!src) return "";
  if (/^https?:\/\//i.test(src) || src.startsWith("data:")) return src;
  if (src.startsWith("/")) return src;
  const base =
    (typeof process !== "undefined" &&
      process.env.NEXT_PUBLIC_MEDIA_CDN_URL?.replace(/\/$/, "")) ||
    "https://c333224.parspack.net";
  return `${base}/${src.replace(/^\//, "")}`;
}

function isExternal(href: string) {
  return /^https?:\/\//i.test(href);
}

function aspectClass(layout: BannerLayout) {
  if (layout === "hero") return "aspect-[21/9] sm:aspect-[3/1]";
  if (layout === "compact") return "aspect-[5/2] sm:aspect-[4/1]";
  return "aspect-[2/1] sm:aspect-[5/2]";
}

function BannerSlide({
  banner,
  onOpen,
  layout,
  preferMobileImage,
}: {
  banner: PublicBanner;
  onOpen: (id: string) => void;
  layout: BannerLayout;
  preferMobileImage?: boolean;
}) {
  const href = banner.link?.trim() || null;
  const desktopSrc = resolveBannerSrc(banner.image);
  const mobileSrc = resolveBannerSrc(banner.imageMobile || banner.image);
  const ctaStyle =
    banner.ctaText && (banner.ctaColor || banner.ctaBg)
      ? {
          color: banner.ctaColor || undefined,
          backgroundColor: banner.ctaBg || undefined,
        }
      : undefined;

  const media = (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-border/50 bg-muted/30",
        aspectClass(layout),
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={desktopSrc}
        alt={banner.title}
        className={cn(
          "absolute inset-0 size-full object-cover",
          preferMobileImage && banner.imageMobile
            ? "hidden md:block"
            : undefined,
        )}
        loading="lazy"
        decoding="async"
      />
      {preferMobileImage && banner.imageMobile ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mobileSrc}
          alt=""
          className="absolute inset-0 size-full object-cover md:hidden"
          loading="lazy"
          decoding="async"
          aria-hidden
        />
      ) : null}
      <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/15 to-transparent" />
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 space-y-1.5 p-3 sm:space-y-2 sm:p-5 sm:px-12",
          layout === "compact" && "p-2.5 sm:p-3 sm:px-10",
        )}
      >
        <p
          className={cn(
            "font-bold text-white",
            layout === "compact"
              ? "text-sm sm:text-base"
              : "text-base sm:text-lg",
          )}
        >
          {banner.title}
        </p>
        {banner.subtitle && layout !== "compact" ? (
          <p className="line-clamp-2 text-xs text-white/90 sm:text-sm">
            {banner.subtitle}
          </p>
        ) : null}
        {banner.ctaText && href ? (
          <span
            className={cn(
              "inline-flex items-center rounded-xl px-3 font-semibold shadow-sm",
              layout === "compact"
                ? "h-7 text-[11px]"
                : "h-9 text-xs sm:h-10 sm:px-4 sm:text-sm",
            )}
            style={ctaStyle}
          >
            {banner.ctaText}
          </span>
        ) : null}
      </div>
    </div>
  );

  if (!href) {
    return <div className="block">{media}</div>;
  }

  if (isExternal(href)) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => onOpen(banner.id)}
      >
        {media}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => onOpen(banner.id)}
    >
      {media}
    </Link>
  );
}

export function PositionBanners({
  positions,
  layout = "strip",
  className,
  hideWhenEmpty = true,
  preferMobileImage = true,
}: Props) {
  const { data, isLoading, isError, isFetching } = usePublicBanners(positions);
  const track = useTrackBannerClick();
  const banners = data ?? [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = window.setInterval(() => {
      setIndex((i) => (i + 1) % banners.length);
    }, 6000);
    return () => window.clearInterval(t);
  }, [banners.length]);

  useEffect(() => {
    if (index >= banners.length) setIndex(0);
  }, [banners.length, index]);

  const onOpen = useCallback(
    (id: string) => {
      track.mutate(id);
    },
    [track],
  );

  if (isLoading || isFetching) {
    if (hideWhenEmpty) {
      return (
        <div
          className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}
          aria-hidden
        >
          <div
            className={cn(
              "animate-pulse rounded-2xl bg-muted/40",
              aspectClass(layout),
            )}
          />
        </div>
      );
    }
    return null;
  }

  if (isError || banners.length === 0) {
    return null;
  }

  const current = banners[index] ?? banners[0];
  const maxW = layout === "compact" ? "max-w-4xl" : "max-w-6xl";
  const goPrev = () =>
    setIndex((i) => (i - 1 + banners.length) % banners.length);
  const goNext = () => setIndex((i) => (i + 1) % banners.length);

  return (
    <section
      aria-label="بنرهای تبلیغاتی"
      className={cn("mx-auto w-full px-4 sm:px-6", maxW, className)}
    >
      <div className="relative">
        <BannerSlide
          key={current.id}
          banner={current}
          onOpen={onOpen}
          layout={layout}
          preferMobileImage={preferMobileImage}
        />

        {banners.length > 1 ? (
          <>
            {/* Overlay arrows — only from sm: up, where there's room beside the text */}
            <div className="pointer-events-none absolute inset-y-0 inset-s-2 hidden items-center sm:flex sm:inset-s-3">
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="pointer-events-auto size-9 rounded-full border border-border/60 bg-background/90 shadow-sm backdrop-blur"
                aria-label="بنر قبلی"
                onClick={goPrev}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
            <div className="pointer-events-none absolute inset-y-0 inset-e-2 hidden items-center sm:flex sm:inset-e-3">
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="pointer-events-auto size-9 rounded-full border border-border/60 bg-background/90 shadow-sm backdrop-blur"
                aria-label="بنر بعدی"
                onClick={goNext}
              >
                <ChevronLeft className="size-4" />
              </Button>
            </div>

            {/* Mobile controls: prev · dots · next, in a row below the slide */}
            <div className="mt-2.5 flex items-center justify-center gap-2 sm:hidden">
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="size-8 rounded-full border border-border/60 bg-background/90 shadow-sm"
                aria-label="بنر قبلی"
                onClick={goPrev}
              >
                <ChevronRight className="size-4" />
              </Button>
              <div className="flex items-center justify-center gap-1.5">
                {banners.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`بنر ${i + 1}`}
                    aria-current={i === index}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      i === index
                        ? "w-6 bg-primary"
                        : "w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground/70",
                    )}
                    onClick={() => setIndex(i)}
                  />
                ))}
              </div>
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="size-8 rounded-full border border-border/60 bg-background/90 shadow-sm"
                aria-label="بنر بعدی"
                onClick={goNext}
              >
                <ChevronLeft className="size-4" />
              </Button>
            </div>

            {/* Desktop dots — unchanged, below the slide */}
            <div className="mt-2.5 hidden items-center justify-center gap-1.5 sm:flex">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`بنر ${i + 1}`}
                  aria-current={i === index}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    i === index
                      ? "w-6 bg-primary"
                      : "w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground/70",
                  )}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}

export const BANNER_SLOTS = {
  home: ["HOME", "ALL"] as BannerPosition[],
  store: ["PRODUCT", "STORES", "OFF", "ALL"] as BannerPosition[],
  coaches: ["COACH", "ALL"] as BannerPosition[],
  plans: ["PLAN", "ALL"] as BannerPosition[],
  mobileOnly: ["MOBILE"] as BannerPosition[],
  sidebar: ["SIDEBAR"] as BannerPosition[],
} as const;
