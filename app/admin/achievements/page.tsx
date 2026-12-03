"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  X,
  AlertTriangle,
  Inbox,
  Filter,
  Loader2,
} from "lucide-react";

import { AchievementList } from "@/components/admin/achievements/achievement-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminAchievements,
  useVerifyAchievement,
} from "@/features/admin/achievements/hooks/use-admin-achievements";
import type { AdminAchievementsFilters } from "@/features/admin/achievements/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";

const VERIFIED_FILTERS: {
  id: NonNullable<AdminAchievementsFilters["verified"]>;
  label: string;
}[] = [
  { id: "ALL", label: "همه" },
  { id: "UNVERIFIED", label: "در انتظار" },
  { id: "VERIFIED", label: "تأییدشده" },
];

const VERIFIED_LABEL: Record<
  NonNullable<AdminAchievementsFilters["verified"]>,
  string
> = {
  ALL: "همه",
  VERIFIED: "تأییدشده",
  UNVERIFIED: "در انتظار",
};

export default function AdminAchievementsPage() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);
  const [verified, setVerified] =
    useState<NonNullable<AdminAchievementsFilters["verified"]>>("ALL");
  const [page, setPage] = useState(1);

  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  const filters = useMemo<AdminAchievementsFilters>(
    () => ({
      page,
      limit: 20,
      order: "desc",
      search: search || undefined,
      verified,
    }),
    [page, search, verified],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminAchievements(filters);
  const verifyMutation = useVerifyAchievement();

  const items = data?.data ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;
  const hasFilter = verified !== "ALL" || !!search;

  // Reset page when the debounced search changes (not the raw input).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [search, verified]);

  // ⌘K / Ctrl+K focuses search.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setVerified("ALL");
    setPage(1);
  }, []);

  const verifyingId = verifyMutation.isPending
    ? (verifyMutation.variables?.id ?? null)
    : null;

  const displayError = error instanceof Error ? error.message : "خطای ناشناخته";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Award className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              دستاوردهای مربی
            </h1>
            <p className="text-xs text-muted-foreground">
              بررسی و تأیید افتخارات ارسال‌شده توسط مربی‌ها
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 self-start sm:self-auto"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5 motion-reduce:animate-none",
              isFetching && "animate-spin",
            )}
            aria-hidden="true"
          />
          {isFetching ? "در حال بروزرسانی…" : "بروزرسانی"}
        </Button>
      </header>

      {/* Search + clear filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute inset-y-0 inset-s-3 my-auto h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor={searchId} className="sr-only">
            جستجوی دستاورد
          </label>
          <Input
            id={searchId}
            ref={searchRef}
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchInput) {
                setSearchInput("");
              }
            }}
            placeholder="عنوان، صادرکننده، رویداد یا نام مربی…"
            className="h-10 ps-10 pe-16"
          />
          <div className="absolute inset-y-0 inset-e-2 my-auto flex items-center gap-1">
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="پاک کردن جستجو"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="hidden select-none rounded border border-border bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>
            )}
          </div>
        </div>
        {hasFilter && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="h-9 self-start gap-1.5 sm:self-auto"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            پاک کردن فیلترها
          </Button>
        )}
      </div>

      {/* Filter pills */}
      <div
        role="group"
        aria-label="فیلتر وضعیت تأیید"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        {VERIFIED_FILTERS.map((f) => {
          const active = verified === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setVerified(f.id)}
              aria-pressed={active}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Active filter chips */}
      {hasFilter && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">فیلترها:</span>
          {verified !== "ALL" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary">
              وضعیت: {VERIFIED_LABEL[verified]}
              <button
                type="button"
                onClick={() => setVerified("ALL")}
                className="rounded-full p-0.5 transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="پاک کردن فیلتر وضعیت"
              >
                <X className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            </span>
          )}
          {search && (
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary">
              جستجو: {search}
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="rounded-full p-0.5 transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="پاک کردن جستجو"
              >
                <X className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Result count */}
      <p
        className="text-xs text-muted-foreground"
        aria-live="polite"
        aria-atomic="true"
      >
        {isLoading
          ? "در حال بارگذاری…"
          : isError
            ? "—"
            : total === 0
              ? "بدون نتیجه"
              : `${total.toLocaleString("fa-IR")} دستاورد${
                  hasFilter ? " (با فیلتر)" : ""
                }`}
      </p>

      {/* Body */}
      <section aria-label="لیست دستاوردها" aria-busy={isLoading || isFetching}>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="border-border/60">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-56" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-8 w-20 rounded-md" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                <AlertTriangle
                  className="h-5 w-5 text-destructive"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  دریافت دستاوردها ناموفق بود
                </p>
                <p className="mx-auto max-w-md text-xs text-muted-foreground">
                  {displayError}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void refetch()}
                  disabled={isFetching}
                >
                  {isFetching ? (
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="me-2 h-4 w-4" />
                  )}
                  تلاش دوباره
                </Button>
                {hasFilter && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={clearFilters}
                  >
                    پاک کردن فیلترها
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <Card className="border-dashed bg-muted/20 shadow-none">
            <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background ring-1 ring-border">
                {hasFilter ? (
                  <Filter
                    className="h-5 w-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                ) : (
                  <Inbox
                    className="h-5 w-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {hasFilter
                    ? "دستاوردی با این فیلترها یافت نشد"
                    : "هنوز دستاوردی ثبت نشده است"}
                </p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  {hasFilter
                    ? "می‌توانید فیلترها یا عبارت جستجو را تغییر دهید."
                    : "پس از ثبت اولین دستاورد توسط مربی‌ها، اینجا نمایش داده می‌شود."}
                </p>
              </div>
              {hasFilter && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={clearFilters}
                  className="gap-1.5"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  پاک کردن فیلترها
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <AchievementList
            items={items}
            verifyingId={verifyingId}
            onVerify={(id, next) => {
              verifyMutation.mutate({ id, isVerified: next });
            }}
          />
        )}
      </section>

      {/* Pagination */}
      {!isLoading && !isError && totalPages > 1 && (
        <nav
          aria-label="صفحه‌بندی دستاوردها"
          className="flex items-center justify-center gap-2 pt-2"
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            disabled={page <= 1 || isFetching}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="صفحه قبل"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            قبلی
          </Button>
          <span
            className="min-w-20 rounded-md bg-muted/50 px-2 py-1 text-center text-xs font-medium tabular-nums text-foreground"
            aria-current="page"
          >
            {page.toLocaleString("fa-IR")} /{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            disabled={page >= totalPages || isFetching}
            onClick={() => setPage((p) => p + 1)}
            aria-label="صفحه بعد"
          >
            بعدی
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        </nav>
      )}
    </div>
  );
}
