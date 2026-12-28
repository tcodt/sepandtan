"use client";

/**
 * Coach catalog grid — GET /catalog/coach via usePublicCoaches
 */

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Users,
  Sparkles,
  Scale,
  Armchair,
  User,
  Salad,
  Home,
  Flower2,
  Dumbbell,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { CoachCard } from "@/components/coaches/coach-card";
import { usePublicCoaches } from "@/features/coaches/hooks";
import { toLegacyCoach } from "@/features/coaches/adapters";
import type { CoachListItem } from "@/features/coaches/types";
import type { Coach } from "@/lib/types/coach";
import { getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const FILTERS = [
  { id: "all", label: "همه", icon: Sparkles },
  { id: "کاهش وزن", label: "کاهش وزن", icon: Scale },
  { id: "عضله‌سازی", label: "عضله‌سازی", icon: Armchair },
  { id: "تناسب بانوان", label: "تناسب بانوان", icon: User },
  { id: "تغذیه ورزشی", label: "تغذیه", icon: Salad },
  { id: "تمرین خانگی", label: "خانگی", icon: Home },
  { id: "یوگا", label: "یوگا / پیلاتس", icon: Flower2 },
  { id: "قدرت", label: "قدرت", icon: Dumbbell },
] as const;

export type CoachCardModel = Coach & { slug?: string | null };

function toCardModel(item: CoachListItem): CoachCardModel {
  const legacy = toLegacyCoach(item);
  return { ...legacy, slug: item.slug };
}

function CoachCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/50 bg-card/50">
      <Skeleton className="aspect-4/3 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-full" />
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function CoachesList() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const debounced = useDebouncedValue(query.trim(), 300);
  const listQ = usePublicCoaches(debounced || undefined);

  const filtersContainerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const coaches = useMemo(
    () => (listQ.data ?? []).map(toCardModel),
    [listQ.data],
  );

  const filtered = useMemo(() => {
    if (filter === "all") return coaches;
    const key = filter.toLowerCase();
    return coaches.filter((c) =>
      c.specialties.some(
        (s) => s.toLowerCase().includes(key) || key.includes(s.toLowerCase()),
      ),
    );
  }, [coaches, filter]);

  const checkScroll = () => {
    const container = filtersContainerRef.current;
    if (!container) return;
    const { scrollLeft, scrollWidth, clientWidth } = container;
    const left = Math.abs(scrollLeft);
    setShowLeftArrow(left > 10);
    setShowRightArrow(left < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    const container = filtersContainerRef.current;
    if (!container) return;
    checkScroll();
    container.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", checkScroll);
    return () => {
      container.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [filtered.length]);

  const scrollFilters = (direction: "left" | "right") => {
    const container = filtersContainerRef.current;
    if (!container) return;
    const amount = container.clientWidth * 0.6;
    container.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  if (listQ.isLoading) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <Skeleton className="h-11 w-full rounded-xl" />
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-20 shrink-0 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <CoachCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (listQ.isError) {
    return (
      <EmptyState
        icon={<Users className="size-6" />}
        title="بارگذاری مربیان ناموفق بود"
        description={getErrorMessage(listQ.error, "لطفاً دوباره تلاش کن.")}
        actionLabel="تلاش مجدد"
        onAction={() => void listQ.refetch()}
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5 lg:space-y-6">
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute inset-e-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام یا تخصص مربی…"
            className="h-11 rounded-xl pe-10"
            aria-label="جستجوی مربی"
          />
        </div>
      </div>

      <div className="relative">
        {showRightArrow ? (
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="absolute inset-s-0 top-1/2 z-10 size-8 -translate-y-1/2 rounded-full shadow-sm"
            onClick={() => scrollFilters("right")}
            aria-label="فیلترهای قبلی"
          >
            <ChevronRight className="size-4" />
          </Button>
        ) : null}
        {showLeftArrow ? (
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="absolute inset-e-0 top-1/2 z-10 size-8 -translate-y-1/2 rounded-full shadow-sm"
            onClick={() => scrollFilters("left")}
            aria-label="فیلترهای بعدی"
          >
            <ChevronLeft className="size-4" />
          </Button>
        ) : null}

        <div
          ref={filtersContainerRef}
          className="flex gap-2 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
        >
          {FILTERS.map(({ id, label, icon: Icon }) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/70 bg-card text-muted-foreground hover:bg-muted/60",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title="مربی‌ای پیدا نشد"
          description="عبارت جستجو یا فیلتر را تغییر بده."
          actionLabel="پاک کردن فیلتر"
          onAction={() => {
            setQuery("");
            setFilter("all");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((coach) => (
            <CoachCard key={coach.id} coach={coach} />
          ))}
        </div>
      )}
    </div>
  );
}
