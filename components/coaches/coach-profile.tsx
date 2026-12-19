"use client";

/**
 * F1 — Public coach profile (real catalog data via legacy Coach + optional detail)
 */

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Star,
  BadgeCheck,
  MapPin,
  Clock,
  ChevronRight,
  MessageSquare,
  Sparkles,
  User,
  CameraOff,
  Instagram,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Coach } from "@/lib/types/coach";
import type { CoachDetail } from "@/features/coaches/types";
import { RequestCollaborationSheet } from "./request-collaboration-sheet";
import { PublicCoachAchievements } from "@/components/coaches/public-coach-achievements";

type Props = {
  coach: Coach;
  /** Optional rich catalog detail (swagger CoachDetail) */
  detail?: CoachDetail | null;
};

function formatPrice(n: number) {
  return `${n.toLocaleString("fa-IR")} تومان`;
}

function getGradientByName(name: string) {
  const colors = [
    "from-blue-500/30 to-blue-600/10",
    "from-purple-500/30 to-purple-600/10",
    "from-pink-500/30 to-pink-600/10",
    "from-green-500/30 to-green-600/10",
    "from-orange-500/30 to-orange-600/10",
    "from-red-500/30 to-red-600/10",
    "from-teal-500/30 to-teal-600/10",
    "from-indigo-500/30 to-indigo-600/10",
  ];
  return colors[name.length % colors.length]!;
}

function getAvatarColor(name: string) {
  const colors = [
    "bg-blue-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-green-500",
    "bg-orange-500",
    "bg-red-500",
    "bg-teal-500",
    "bg-indigo-500",
  ];
  return colors[name.length % colors.length]!;
}

export function CoachProfile({ coach, detail }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [heroImageError, setHeroImageError] = useState(false);
  const [avatarImageError, setAvatarImageError] = useState(false);
  const [heroImageLoading, setHeroImageLoading] = useState(true);
  const [avatarImageLoading, setAvatarImageLoading] = useState(true);

  const headline = detail?.headline ?? null;
  const instagram = detail?.instagram ?? null;
  const accepting = detail?.isAcceptingClients ?? coach.isActive;
  const showPlanPrice = coach.pricePerPlan > 0;
  const showConsultPrice = coach.pricePerConsultation > 0;
  const showPricing = showPlanPrice || showConsultPrice;

  return (
    <>
      <div dir="rtl" className="min-h-screen bg-muted/50 pb-28">
        <div className="relative w-full aspect-16/10 max-h-70 overflow-hidden bg-muted sm:aspect-21/9 sm:max-h-80">
          {coach.avatarUrl && !heroImageError ? (
            <>
              {heroImageLoading ? (
                <div className="absolute inset-0 flex animate-pulse items-center justify-center bg-muted">
                  <User className="size-16 text-muted-foreground/30" />
                </div>
              ) : null}
              <Image
                src={coach.avatarUrl}
                alt={coach.name}
                fill
                className={cn(
                  "object-cover transition-all duration-700",
                  heroImageLoading
                    ? "scale-110 opacity-0"
                    : "scale-100 opacity-100",
                )}
                sizes="100vw"
                priority
                onError={() => setHeroImageError(true)}
                onLoad={() => setHeroImageLoading(false)}
              />
            </>
          ) : (
            <div
              className={cn(
                "absolute inset-0 flex flex-col items-center justify-center bg-linear-to-br",
                getGradientByName(coach.name),
              )}
            >
              <div
                className={cn(
                  "flex size-24 items-center justify-center rounded-full shadow-lg ring-4 ring-white/30 sm:size-32",
                  getAvatarColor(coach.name),
                )}
              >
                <span className="text-4xl font-bold text-white sm:text-6xl">
                  {coach.name.charAt(0)}
                </span>
              </div>
              <p className="mt-3 text-sm font-medium text-white/90 sm:text-base">
                {coach.name}
              </p>
              {heroImageError ? (
                <div className="absolute bottom-4 inset-e-4">
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-3 py-1 text-xs text-white/80 backdrop-blur-sm">
                    <CameraOff className="size-3.5" />
                    تصویر در دسترس نیست
                  </span>
                </div>
              ) : null}
            </div>
          )}

          <div className="absolute inset-0 bg-linear-to-t from-background via-background/20 to-transparent" />

          <Link
            href="/coaches"
            className="absolute top-4 inset-e-4 z-10 flex size-10 items-center justify-center rounded-full border border-border/50 bg-background/80 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-background"
            aria-label="بازگشت به لیست مربیان"
          >
            <ChevronRight className="size-5" />
          </Link>
        </div>

        <div className="relative z-10 mx-auto -mt-14 max-w-lg space-y-5 px-4 sm:max-w-2xl sm:px-6">
          <Card className="border-border/50 bg-card/90 shadow-lg backdrop-blur-md">
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-muted shadow-md ring-2 ring-background sm:size-20">
                  {coach.avatarUrl && !avatarImageError ? (
                    <>
                      {avatarImageLoading ? (
                        <div className="absolute inset-0 flex animate-pulse items-center justify-center bg-muted">
                          <User className="size-6 text-muted-foreground/30" />
                        </div>
                      ) : null}
                      <Image
                        src={coach.avatarUrl}
                        alt={coach.name}
                        fill
                        className={cn(
                          "object-cover transition-all duration-500",
                          avatarImageLoading
                            ? "scale-110 opacity-0"
                            : "scale-100 opacity-100",
                        )}
                        sizes="80px"
                        onError={() => setAvatarImageError(true)}
                        onLoad={() => setAvatarImageLoading(false)}
                      />
                    </>
                  ) : (
                    <div
                      className={cn(
                        "flex size-full items-center justify-center text-2xl font-bold text-white",
                        getAvatarColor(coach.name),
                      )}
                    >
                      {coach.name.charAt(0)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h1 className="text-lg font-bold text-foreground sm:text-xl">
                      {coach.name}
                    </h1>
                    {coach.verified ? (
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary">
                        <BadgeCheck className="size-4" />
                        تأییدشده
                      </span>
                    ) : null}
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px]",
                        accepting
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                          : "border-border text-muted-foreground",
                      )}
                    >
                      {accepting ? "پذیرش هنرجو" : "ظرفیت تکمیل"}
                    </Badge>
                  </div>

                  {headline ? (
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      {headline}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      {coach.rating.toLocaleString("fa-IR")}
                      <span className="font-normal text-muted-foreground">
                        ({coach.reviewCount.toLocaleString("fa-IR")} نظر)
                      </span>
                    </span>
                    {coach.city ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" />
                        {coach.city}
                      </span>
                    ) : null}
                    {coach.experienceYears > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {coach.experienceYears.toLocaleString("fa-IR")} سال
                        تجربه
                      </span>
                    ) : null}
                    {instagram ? (
                      <span
                        className="inline-flex items-center gap-1"
                        dir="ltr"
                      >
                        <Instagram className="size-3.5" />@
                        {instagram.replace(/^@+/, "")}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {coach.specialties.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {coach.specialties.map((s) => (
                    <Badge
                      key={s}
                      variant="secondary"
                      className="rounded-full px-2.5 py-0.5 text-xs font-normal"
                    >
                      {s}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {coach.bio ? (
            <section className="space-y-2">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-primary" />
                درباره مربی
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {coach.bio}
              </p>
            </section>
          ) : null}

          <PublicCoachAchievements coachId={coach.id} />

          {coach.samplePlans && coach.samplePlans.length > 0 ? (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-foreground">
                نمونه برنامه‌ها
              </h2>
              <div className="flex flex-wrap gap-2">
                {coach.samplePlans.map((plan) => (
                  <span
                    key={plan}
                    className="inline-flex items-center rounded-xl border border-border/60 bg-card/60 px-3 py-2 text-xs text-foreground"
                  >
                    {plan}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {showPricing ? (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-foreground">قیمت‌ها</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {showPlanPrice ? (
                  <Card className="border-border/50 bg-card/70 backdrop-blur-sm">
                    <CardContent className="p-4">
                      <p className="mb-1 text-xs text-muted-foreground">
                        برنامه تمرینی / غذایی
                      </p>
                      <p className="text-base font-bold tabular-nums text-foreground">
                        {formatPrice(coach.pricePerPlan)}
                      </p>
                    </CardContent>
                  </Card>
                ) : null}
                {showConsultPrice ? (
                  <Card className="border-border/50 bg-card/70 backdrop-blur-sm">
                    <CardContent className="p-4">
                      <p className="mb-1 text-xs text-muted-foreground">
                        مشاوره یک‌جلسه‌ای
                      </p>
                      <p className="text-base font-bold tabular-nums text-foreground">
                        {formatPrice(coach.pricePerConsultation)}
                      </p>
                    </CardContent>
                  </Card>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40",
          "border-t border-border/60 bg-background/90 backdrop-blur-lg",
          "px-4 py-3 sm:py-4",
          "safe-area-pb",
        )}
      >
        <div className="mx-auto flex max-w-lg gap-3 sm:max-w-2xl">
          <Button
            size="lg"
            className="h-12 flex-1 gap-2 text-base font-semibold shadow-lg shadow-primary/20"
            disabled={!accepting}
            onClick={() => setSheetOpen(true)}
          >
            <MessageSquare className="size-5" />
            {accepting ? "درخواست همکاری" : "پذیرش غیرفعال"}
          </Button>
        </div>
      </div>

      <RequestCollaborationSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        coach={coach}
      />
    </>
  );
}
