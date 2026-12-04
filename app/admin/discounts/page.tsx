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
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  Pencil,
  TicketPercent,
  X,
  Inbox,
  Filter,
  AlertTriangle,
  RotateCcw,
  Calendar,
  Banknote,
  Percent,
  Users,
} from "lucide-react";

import { DiscountFormDialog } from "@/components/admin/discounts/discount-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useAdminDiscounts,
  useCreateDiscount,
  useDeleteDiscount,
  useToggleDiscount,
  useUpdateDiscount,
} from "@/features/admin/discounts/hooks/use-admin-discounts";
import type {
  AdminDiscount,
  AdminDiscountsFilters,
  UpsertDiscountInput,
} from "@/features/admin/discounts/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const TYPE_FA: Record<string, string> = {
  PERCENTAGE: "درصدی",
  FIXED: "مبلغ ثابت",
};

const STATUS_FA: Record<string, string> = {
  PLATFORM: "پلتفرم",
  STORE: "فروشگاه",
  COMMISSION: "کمیسیون",
  PRODUCT: "محصول",
  COACH: "مربی",
  PLAN: "برنامه",
  ALL: "همه حوزه‌ها",
};

const STATUS_FILTERS = [
  "ALL",
  "PLATFORM",
  "STORE",
  "PRODUCT",
  "COACH",
  "PLAN",
  "COMMISSION",
] as const;

const ACTIVE_FILTERS = [
  { id: "ALL" as const, label: "همه" },
  { id: "true" as const, label: "فعال" },
  { id: "false" as const, label: "غیرفعال" },
];

const TYPE_FILTERS = [
  { id: "ALL" as const, label: "همه" },
  { id: "PERCENTAGE" as const, label: "درصدی" },
  { id: "FIXED" as const, label: "مبلغ ثابت" },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatDate(iso: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      dateStyle: "medium",
    });
  } catch {
    return "—";
  }
}

function formatNumberFa(v: string | number | undefined): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v ?? "۰");
  return n.toLocaleString("fa-IR");
}

/* -------------------------------------------------------------------------- */
/* Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function ActiveFilterChip({
  label,
  onClear,
}: {
  label: string;
  onClear: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary">
      {label}
      <button
        type="button"
        onClick={onClear}
        className="rounded-full p-0.5 transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`پاک کردن ${label}`}
      >
        <X className="h-2.5 w-2.5" aria-hidden="true" />
      </button>
    </span>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 active:scale-95 motion-reduce:transform-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-xs"
          : "border-border bg-background/60 text-muted-foreground hover:border-foreground/25 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function UsageBar({ used, limit }: { used: number; limit: number }) {
  if (limit <= 0) {
    return (
      <span className="text-[11px] text-muted-foreground">
        استفاده: {formatNumberFa(used)} / نامحدود
      </span>
    );
  }
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const tone =
    pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className="flex items-center gap-2">
      <div className="h-1 w-16 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", tone)}
          style={{ width: `${pct}%` }}
          aria-hidden="true"
        />
      </div>
      <span className="text-[11px] tabular-nums text-muted-foreground">
        {formatNumberFa(used)} / {formatNumberFa(limit)}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminDiscountsPage() {
  const [page, setPage] = useState(1);
  const [codeInput, setCodeInput] = useState("");
  const code = useDebouncedValue(codeInput.trim(), 350);
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("ALL");
  const [activeFilter, setActiveFilter] = useState<"ALL" | "true" | "false">(
    "ALL",
  );
  const [typeFilter, setTypeFilter] = useState<"ALL" | "PERCENTAGE" | "FIXED">(
    "ALL",
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDiscount | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  const filters = useMemo<AdminDiscountsFilters>(
    () => ({
      page,
      limit: 20,
      order: "desc",
      code: code || undefined,
      status,
      type: typeFilter,
      isActive:
        activeFilter === "ALL" ? "ALL" : activeFilter === "true" ? true : false,
    }),
    [page, code, status, typeFilter, activeFilter],
  );

  const listQ = useAdminDiscounts(filters);
  const createMut = useCreateDiscount();
  const updateMut = useUpdateDiscount();
  const toggleMut = useToggleDiscount();
  const deleteMut = useDeleteDiscount();

  const items = useMemo(() => listQ.data?.data ?? [], [listQ.data?.data]);
  const pagination = listQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;

  const hasActiveFilters =
    Boolean(code) ||
    status !== "ALL" ||
    activeFilter !== "ALL" ||
    typeFilter !== "ALL";

  // ⌘K / Ctrl+K focuses search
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

  const resetFilters = useCallback(() => {
    setCodeInput("");
    setStatus("ALL");
    setActiveFilter("ALL");
    setTypeFilter("ALL");
    setPage(1);
  }, []);

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((d: AdminDiscount) => {
    setEditing(d);
    setFormOpen(true);
  }, []);

  const handleSubmit = useCallback(
    async (input: UpsertDiscountInput) => {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, input });
      } else {
        await createMut.mutateAsync(input);
      }
      setFormOpen(false);
      setEditing(null);
    },
    [editing, createMut, updateMut],
  );

  const targetDiscount = useMemo(
    () => items.find((item) => item.id === deleteId) ?? null,
    [items, deleteId],
  );

  const togglingId = toggleMut.isPending
    ? ((toggleMut.variables as string | undefined) ?? null)
    : null;
  const deletingId = deleteMut.isPending ? deleteId : null;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <TicketPercent className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                کدهای تخفیف
              </h1>
              {typeof pagination?.total === "number" && (
                <Badge
                  variant="secondary"
                  className="text-[11px] font-medium tabular-nums"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {formatNumberFa(pagination.total)} کد
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              مدیریت تخفیف پلتفرم، فروشگاه، کمیسیون و برنامه‌ها
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="به‌روزرسانی لیست"
            onClick={() => void listQ.refetch()}
            disabled={listQ.isFetching}
            className="h-9 px-2.5 transition-transform active:scale-[0.98] motion-reduce:transform-none"
          >
            <RefreshCw
              className={cn(
                "size-4 motion-reduce:animate-none",
                listQ.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="h-9 flex-1 gap-1.5 active:scale-[0.98] motion-reduce:transform-none sm:flex-initial"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>کد جدید</span>
          </Button>
        </div>
      </header>

      {/* Filters */}
      <section
        aria-label="فیلتر و جست‌وجو"
        className="space-y-3 rounded-2xl border border-border/70 bg-card/40 p-3 sm:p-4"
      >
        {/* Search + clear */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute inset-y-0 inset-s-3 my-auto h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <label htmlFor={searchId} className="sr-only">
              جستجوی کد تخفیف
            </label>
            <Input
              id={searchId}
              ref={searchRef}
              type="search"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && codeInput) setCodeInput("");
              }}
              placeholder="جستجوی کد تخفیف…"
              className="h-10 w-full ps-9 pe-16 font-mono text-sm placeholder:font-sans placeholder:text-xs"
            />
            <div className="absolute inset-y-0 inset-e-2 my-auto flex items-center gap-1">
              {codeInput ? (
                <button
                  type="button"
                  onClick={() => setCodeInput("")}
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

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-9 shrink-0 gap-1.5 self-start text-xs text-muted-foreground transition-colors hover:text-foreground active:scale-[0.98] sm:self-auto"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              پاک کردن فیلترها
            </Button>
          )}
        </div>

        {/* Status pills */}
        <div
          role="group"
          aria-label="فیلتر حوزه تخفیف"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden"
        >
          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
            حوزه:
          </span>
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((s) => (
              <FilterPill
                key={s}
                active={status === s}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
              >
                {STATUS_FA[s] ?? s}
              </FilterPill>
            ))}
          </div>
        </div>

        {/* Active + type pills */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div
            role="group"
            aria-label="فیلتر وضعیت"
            className="flex items-center gap-1.5"
          >
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
              وضعیت:
            </span>
            {ACTIVE_FILTERS.map((f) => (
              <FilterPill
                key={f.id}
                active={activeFilter === f.id}
                onClick={() => {
                  setActiveFilter(f.id);
                  setPage(1);
                }}
              >
                {f.label}
              </FilterPill>
            ))}
          </div>

          <span
            className="hidden h-4 w-px bg-border sm:inline-block"
            aria-hidden="true"
          />

          <div
            role="group"
            aria-label="فیلتر نوع تخفیف"
            className="flex items-center gap-1.5"
          >
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
              نوع:
            </span>
            {TYPE_FILTERS.map((t) => (
              <FilterPill
                key={t.id}
                active={typeFilter === t.id}
                onClick={() => {
                  setTypeFilter(t.id);
                  setPage(1);
                }}
              >
                {t.label}
              </FilterPill>
            ))}
          </div>
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/50 pt-2.5">
            <span className="text-[11px] text-muted-foreground">فیلترها:</span>
            {code && (
              <ActiveFilterChip
                label={`جستجو: ${code}`}
                onClear={() => {
                  setCodeInput("");
                  setPage(1);
                }}
              />
            )}
            {status !== "ALL" && (
              <ActiveFilterChip
                label={`حوزه: ${STATUS_FA[status] ?? status}`}
                onClear={() => {
                  setStatus("ALL");
                  setPage(1);
                }}
              />
            )}
            {activeFilter !== "ALL" && (
              <ActiveFilterChip
                label={`وضعیت: ${activeFilter === "true" ? "فعال" : "غیرفعال"}`}
                onClear={() => {
                  setActiveFilter("ALL");
                  setPage(1);
                }}
              />
            )}
            {typeFilter !== "ALL" && (
              <ActiveFilterChip
                label={`نوع: ${TYPE_FA[typeFilter] ?? typeFilter}`}
                onClear={() => {
                  setTypeFilter("ALL");
                  setPage(1);
                }}
              />
            )}
          </div>
        )}
      </section>

      {/* Result count */}
      <p
        className="text-xs text-muted-foreground"
        aria-live="polite"
        aria-atomic="true"
      >
        {listQ.isLoading
          ? "در حال بارگذاری…"
          : listQ.isError
            ? "—"
            : total === 0
              ? "بدون نتیجه"
              : `${formatNumberFa(total)} کد تخفیف${
                  hasActiveFilters ? " (با فیلتر)" : ""
                }`}
      </p>

      {/* Body */}
      <section aria-busy={listQ.isLoading || listQ.isFetching}>
        {listQ.isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="border-border/60">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton className="h-5 w-24 rounded-md" />
                    <Skeleton className="h-4 w-14 rounded-full" />
                    <Skeleton className="h-4 w-16 rounded-full" />
                    <Skeleton className="h-4 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-3 w-56" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : listQ.isError ? (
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
                  دریافت کدهای تخفیف ناموفق بود
                </p>
                <p className="mx-auto max-w-md text-xs text-muted-foreground">
                  {listQ.error instanceof Error
                    ? listQ.error.message
                    : "خطای ناشناخته"}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void listQ.refetch()}
                  disabled={listQ.isFetching}
                  className="gap-1.5"
                >
                  {listQ.isFetching ? (
                    <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                  ) : (
                    <RefreshCw className="size-4" />
                  )}
                  تلاش دوباره
                </Button>
                {hasActiveFilters && (
                  <Button size="sm" variant="ghost" onClick={resetFilters}>
                    پاک کردن فیلترها
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <Card className="border-dashed bg-muted/15">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
                {hasActiveFilters ? (
                  <Filter className="size-5" aria-hidden="true" />
                ) : (
                  <Inbox className="size-5" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {hasActiveFilters
                    ? "کدی با این فیلترها یافت نشد"
                    : "هنوز کد تخفیفی ثبت نشده است"}
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {hasActiveFilters
                    ? "می‌توانید فیلترها یا عبارت جستجو را تغییر دهید."
                    : "با ایجاد اولین کد تخفیف شروع کنید."}
                </p>
              </div>
              {hasActiveFilters ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                  className="gap-1.5"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  پاک کردن فیلترها
                </Button>
              ) : (
                <Button size="sm" onClick={openCreate} className="gap-1.5">
                  <Plus className="size-4" aria-hidden="true" />
                  ایجاد کد تخفیف
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <ul className="space-y-2.5">
            {items.map((d) => {
              const toggling = togglingId === d.id;
              const deleting = deletingId === d.id;
              const busy = toggling || deleting;
              const isPercentage = d.type === "PERCENTAGE";

              return (
                <li key={d.id} className="min-w-0">
                  <Card className="border-border/60 transition-colors duration-150 hover:border-border hover:shadow-sm motion-reduce:transition-none">
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-2">
                        {/* Code + badges */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            dir="ltr"
                            className="truncate rounded-md bg-muted px-2 py-0.5 font-mono text-sm font-bold tracking-wider text-foreground"
                          >
                            {d.code}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px] font-medium",
                              d.isActive
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                : "border-zinc-500/30 bg-muted/50 text-muted-foreground",
                            )}
                          >
                            {d.isActive ? "فعال" : "غیرفعال"}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className="text-[10px] font-normal"
                          >
                            {STATUS_FA[d.status] ?? d.status}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-[10px] font-normal"
                          >
                            {TYPE_FA[d.type] ?? d.type}
                          </Badge>
                        </div>

                        {/* Value + usage */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">
                            {isPercentage ? (
                              <Percent
                                className="size-3.5 text-primary"
                                aria-hidden="true"
                              />
                            ) : (
                              <Banknote
                                className="size-3.5 text-primary"
                                aria-hidden="true"
                              />
                            )}
                            {formatNumberFa(d.value)}
                            <span className="text-[10px] font-normal text-muted-foreground">
                              {isPercentage ? "٪" : "تومان"}
                            </span>
                          </span>
                          <UsageBar used={d.usedCount} limit={d.usageLimit} />
                        </div>

                        {/* Dates */}
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                          <Calendar
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {formatDate(d.startsAt)}
                          </span>
                          <span aria-hidden="true">←</span>
                          <span className="tabular-nums">
                            {formatDate(d.endsAt)}
                          </span>
                          {d.ownerName && (
                            <>
                              <span
                                className="text-muted-foreground/40"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                              <Users
                                className="size-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{d.ownerName}</span>
                            </>
                          )}
                        </p>

                        {d.description && (
                          <p className="line-clamp-2 wrap-break-word text-xs leading-relaxed text-muted-foreground">
                            {d.description}
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-border/50 pt-2.5 sm:border-t-0 sm:pt-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          aria-label={
                            d.isActive
                              ? `غیرفعال کردن ${d.code}`
                              : `فعال کردن ${d.code}`
                          }
                          onClick={() => toggleMut.mutate(d.id)}
                          className="h-8 gap-1.5 px-2.5 text-xs active:scale-[0.98] motion-reduce:transform-none"
                        >
                          {toggling ? (
                            <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
                          ) : (
                            <Power
                              className={cn(
                                "size-3.5",
                                d.isActive
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-muted-foreground",
                              )}
                              aria-hidden="true"
                            />
                          )}
                          <span className="hidden sm:inline">
                            {d.isActive ? "غیرفعال کن" : "فعال کن"}
                          </span>
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          aria-label={`ویرایش ${d.code}`}
                          onClick={() => openEdit(d)}
                          className="h-8 gap-1.5 px-2.5 text-xs active:scale-[0.98] motion-reduce:transform-none"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">ویرایش</span>
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          aria-label={`حذف ${d.code}`}
                          onClick={() => setDeleteId(d.id)}
                          className="h-8 gap-1.5 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive active:scale-[0.98] motion-reduce:transform-none"
                        >
                          {deleting ? (
                            <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
                          ) : (
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          )}
                          <span className="hidden sm:inline">حذف</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Pagination */}
      {!listQ.isLoading && !listQ.isError && totalPages > 1 && (
        <nav
          aria-label="صفحه‌بندی"
          className="flex items-center justify-center gap-2 pt-2"
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            disabled={page <= 1 || listQ.isFetching}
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
            {formatNumberFa(page)} / {formatNumberFa(totalPages)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            disabled={page >= totalPages || listQ.isFetching}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="صفحه بعد"
          >
            بعدی
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        </nav>
      )}

      {/* Create / Edit */}
      <DiscountFormDialog
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o);
          if (!o) setEditing(null);
        }}
        initial={editing}
        pending={createMut.isPending || updateMut.isPending}
        onSubmit={handleSubmit}
      />

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(deleteId)}
        onOpenChange={(o) => {
          if (!o && !deleteMut.isPending) setDeleteId(null);
        }}
      >
        <AlertDialogContent
          dir="rtl"
          className="max-w-[calc(100vw-1.5rem)] sm:max-w-md"
        >
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              حذف کد تخفیف
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-2">
              <span className="block">
                این عمل قابل بازگشت نیست. آیا از حذف این کد تخفیف اطمینان دارید؟
              </span>
              {targetDiscount && (
                <span className="block rounded-md border border-border bg-muted/40 px-2.5 py-2 text-[11px] text-muted-foreground">
                  کد:{" "}
                  <span
                    dir="ltr"
                    className="font-mono font-semibold text-foreground"
                  >
                    {targetDiscount.code}
                  </span>
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel
              disabled={deleteMut.isPending}
              className="active:scale-[0.98] motion-reduce:transform-none"
            >
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteId) return;
                deleteMut.mutate(deleteId, {
                  onSuccess: () => setDeleteId(null),
                });
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-[0.98] motion-reduce:transform-none"
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <Trash2 className="me-2 h-4 w-4" aria-hidden="true" />
              )}
              حذف قطعی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
