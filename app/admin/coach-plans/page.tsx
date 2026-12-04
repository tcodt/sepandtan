/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Apple,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  RefreshCw,
  Search,
  Star,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminDietPlans,
  useAdminWorkoutPlans,
} from "@/features/admin/coach-plans/hooks/use-admin-coach-plans";
import type {
  AdminCoachPlanSummary,
  AdminCoachPlansFilters,
} from "@/features/admin/coach-plans/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";

type Tab = "workout" | "diet";

const PUBLISH_CHIPS: {
  id: "ALL" | "true" | "false";
  label: string;
}[] = [
  { id: "ALL", label: "همه" },
  { id: "true", label: "منتشرشده" },
  { id: "false", label: "پیش‌نویس" },
];

const SOURCE_CHIPS: {
  id: "ALL" | "COACH" | "SITE" | "AI";
  label: string;
}[] = [
  { id: "ALL", label: "همه منابع" },
  { id: "COACH", label: "مربی" },
  { id: "SITE", label: "سایت" },
  { id: "AI", label: "هوش مصنوعی" },
];

function formatMoney(n: number): string {
  return n.toLocaleString("fa-IR");
}

function formatDate(iso: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
      new Date(iso),
    );
  } catch {
    return "";
  }
}

function Cover({ src, kind }: { src: string | null; kind: Tab }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span
        className={cn(
          "flex size-14 shrink-0 items-center justify-center rounded-xl",
          kind === "workout"
            ? "bg-sky-500/10 text-sky-600 dark:text-sky-400"
            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        )}
        aria-hidden
      >
        {kind === "workout" ? (
          <Dumbbell className="size-6" />
        ) : (
          <Apple className="size-6" />
        )}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="size-14 shrink-0 rounded-xl border border-border/40 object-cover bg-muted"
      onError={() => setBroken(true)}
    />
  );
}

function PlanCard({ item }: { item: AdminCoachPlanSummary }) {
  const hasDiscount =
    item.discountPrice != null &&
    item.discountPrice > 0 &&
    item.discountPrice < item.price;

  return (
    <article className="rounded-2xl border border-border/70 bg-card transition-colors hover:border-border">
      <div className="flex gap-3 p-4">
        <Cover src={item.coverImage} kind={item.kind} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-sm font-semibold leading-snug sm:text-base">
              {item.title}
            </h2>
            <Badge
              variant="outline"
              className={cn(
                "h-5 shrink-0 text-[10px] font-medium",
                item.isPublished
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-zinc-500/25 text-muted-foreground",
              )}
            >
              {item.isPublished ? "منتشرشده" : "پیش‌نویس"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
            {item.coachName ? <span>{item.coachName}</span> : null}
            {item.source ? (
              <>
                {item.coachName ? <span aria-hidden>·</span> : null}
                <span>
                  {item.source === "COACH"
                    ? "مربی"
                    : item.source === "AI"
                      ? "AI"
                      : item.source === "SITE"
                        ? "سایت"
                        : item.source}
                </span>
              </>
            ) : null}
            {item.durationWeeks != null ? (
              <>
                <span aria-hidden>·</span>
                <span>{item.durationWeeks.toLocaleString("fa-IR")} هفته</span>
              </>
            ) : null}
            {item.trainingDaysPerWeek != null && item.kind === "workout" ? (
              <>
                <span aria-hidden>·</span>
                <span>
                  {item.trainingDaysPerWeek.toLocaleString("fa-IR")} روز/هفته
                </span>
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <div className="flex items-baseline gap-1.5">
              {hasDiscount ? (
                <>
                  <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatMoney(item.discountPrice!)}
                  </span>
                  <span className="text-[11px] tabular-nums text-muted-foreground line-through">
                    {formatMoney(item.price)}
                  </span>
                </>
              ) : (
                <span className="text-sm font-bold tabular-nums">
                  {formatMoney(item.price)}
                  <span className="ms-1 text-[10px] font-normal text-muted-foreground">
                    تومان
                  </span>
                </span>
              )}
            </div>
            {item.countRating > 0 ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Star
                  className="size-3 fill-amber-400 text-amber-400"
                  aria-hidden
                />
                {item.avgRating.toLocaleString("fa-IR", {
                  maximumFractionDigits: 1,
                })}
                <span>({item.countRating.toLocaleString("fa-IR")})</span>
              </span>
            ) : null}
            {item.createdAt ? (
              <span className="text-[11px] text-muted-foreground">
                {formatDate(item.createdAt)}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function AdminCoachPlansPage() {
  const [tab, setTab] = useState<Tab>("workout");
  const [page, setPage] = useState(1);
  const [titleInput, setTitleInput] = useState("");
  const title = useDebouncedValue(titleInput.trim(), 350);
  const [publish, setPublish] = useState<"ALL" | "true" | "false">("ALL");
  const [source, setSource] = useState<"ALL" | "COACH" | "SITE" | "AI">("ALL");

  useEffect(() => {
    setPage(1);
  }, [tab, title, publish, source]);

  const filters = useMemo<AdminCoachPlansFilters>(
    () => ({
      page,
      limit: 20,
      order: "desc",
      sortBy: "newest",
      title: title || undefined,
      isPublished:
        publish === "ALL" ? "ALL" : publish === "true" ? true : false,
      source,
    }),
    [page, title, publish, source],
  );

  const workoutQ = useAdminWorkoutPlans(filters);
  const dietQ = useAdminDietPlans(filters);
  const activeQ = tab === "workout" ? workoutQ : dietQ;

  const items = activeQ.data?.data ?? [];
  const pagination = activeQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ClipboardList className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              برنامه‌های مربیان
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              مشاهده برنامه‌های تمرینی و غذایی ساخته‌شده توسط مربیان، انتشار و
              ویرایش محتوا در پنل مربی انجام می‌شود.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0 self-start"
          onClick={() => void activeQ.refetch()}
          disabled={activeQ.isFetching}
          aria-label="بروزرسانی"
        >
          <RefreshCw
            className={cn("size-4", activeQ.isFetching && "animate-spin")}
          />
        </Button>
      </header>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-border/70 bg-muted/30 p-1">
        {(
          [
            { id: "workout" as const, label: "تمرینی", icon: Dumbbell },
            { id: "diet" as const, label: "غذایی", icon: Apple },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              tab === id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          placeholder="جست‌وجوی عنوان برنامه…"
          className="h-11 ps-10"
          aria-label="جست‌وجوی عنوان"
        />
        {titleInput ? (
          <button
            type="button"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => setTitleInput("")}
            aria-label="پاک کردن"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden">
          {PUBLISH_CHIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPublish(c.id)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                publish === c.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden">
          {SOURCE_CHIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSource(c.id)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                source === c.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {!activeQ.isLoading && !activeQ.isError && total > 0 ? (
        <p className="text-xs text-muted-foreground">
          {total.toLocaleString("fa-IR")} برنامه
        </p>
      ) : null}

      {activeQ.isLoading ? (
        <div className="space-y-2.5" aria-busy="true">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-22 w-full rounded-2xl" />
          ))}
        </div>
      ) : activeQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت برنامه‌ها ممکن نشد
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {activeQ.error instanceof Error
                ? activeQ.error.message
                : "لطفاً دوباره تلاش کنید."}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void activeQ.refetch()}
            >
              <RefreshCw className="me-1.5 size-3.5" aria-hidden />
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-border/80">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              {tab === "workout" ? (
                <Dumbbell className="size-7" aria-hidden />
              ) : (
                <Apple className="size-7" aria-hidden />
              )}
            </span>
            <p className="text-sm font-semibold">برنامه‌ای یافت نشد</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              با فیلتر فعلی موردی وجود ندارد.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2.5" aria-label="فهرست برنامه‌ها">
          {items.map((item) => (
            <li key={item.id}>
              <PlanCard item={item} />
            </li>
          ))}
        </ul>
      )}

      {!activeQ.isLoading && !activeQ.isError && totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="صفحه قبل"
          >
            <ChevronRight className="size-4" />
          </Button>
          <span className="text-sm tabular-nums text-muted-foreground">
            {page.toLocaleString("fa-IR")} /{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="صفحه بعد"
          >
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
