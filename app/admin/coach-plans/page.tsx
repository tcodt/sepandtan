"use client";

import { useMemo, useState } from "react";
import {
  Apple,
  ClipboardList,
  Dumbbell,
  Loader2,
  RefreshCw,
  Star,
  AlertTriangle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAdminDietPlans,
  useAdminWorkoutPlans,
} from "@/features/admin/coach-plans/hooks/use-admin-coach-plans";
import type {
  AdminCoachPlanSummary,
  AdminCoachPlansFilters,
} from "@/features/admin/coach-plans/types";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

type Tab = "workout" | "diet";

function formatMoney(n: number): string {
  return n.toLocaleString("fa-IR");
}

function formatDate(iso: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const SOURCE_LABEL: Record<string, string> = {
  COACH: "مربی",
  SITE: "سایت",
  AI: "هوش مصنوعی",
};

const col = createDataTableColumnHelper<AdminCoachPlanSummary>();

export default function AdminCoachPlansPage() {
  const [tab, setTab] = useState<Tab>("workout");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [title, setTitle] = useState("");
  const [published, setPublished] = useState<"ALL" | "true" | "false">("ALL");
  const [source, setSource] = useState<"ALL" | "COACH" | "SITE" | "AI">("ALL");

  const filters: AdminCoachPlansFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc",
      title: title || undefined,
      isPublished:
        published === "ALL" ? "ALL" : published === "true" ? true : false,
      source: source === "ALL" ? "ALL" : source,
    }),
    [page, pageSize, title, published, source],
  );

  const workoutQ = useAdminWorkoutPlans(filters);
  const dietQ = useAdminDietPlans(filters);

  const activeQ = tab === "workout" ? workoutQ : dietQ;
  const items = activeQ.data?.data ?? [];
  const total = activeQ.data?.pagination.total ?? items.length;

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "plan",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="برنامه" />
          ),
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    tab === "workout"
                      ? "bg-sky-500/10 text-sky-600 dark:text-sky-400"
                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {tab === "workout" ? (
                    <Dumbbell className="size-4" />
                  ) : (
                    <Apple className="size-4" />
                  )}
                </span>
                <div className="min-w-0 max-w-48">
                  <p className="truncate text-sm font-medium">{p.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(p.createdAt)}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "coach",
          header: "مربی",
          cell: ({ row }) => (
            <span className="text-xs">{row.original.coachName ?? "—"}</span>
          ),
        }),
        col.display({
          id: "price",
          header: "قیمت",
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="text-xs tabular-nums">
                {p.discountPrice != null && p.discountPrice < p.price ? (
                  <>
                    <span className="font-medium">
                      {formatMoney(p.discountPrice)}
                    </span>
                    <span className="ms-1 text-muted-foreground line-through">
                      {formatMoney(p.price)}
                    </span>
                  </>
                ) : (
                  <span className="font-medium">{formatMoney(p.price)}</span>
                )}
              </div>
            );
          },
        }),
        col.display({
          id: "rating",
          header: "امتیاز",
          cell: ({ row }) => {
            const p = row.original;
            if (!p.countRating) {
              return (
                <span className="text-[11px] text-muted-foreground">—</span>
              );
            }
            return (
              <span className="inline-flex items-center gap-0.5 text-xs tabular-nums">
                <Star className="size-3 fill-amber-400 text-amber-400" />
                {p.avgRating.toLocaleString("fa-IR", {
                  maximumFractionDigits: 1,
                })}
                <span className="text-muted-foreground">
                  ({fa(p.countRating)})
                </span>
              </span>
            );
          },
        }),
        col.display({
          id: "meta",
          header: "وضعیت",
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="flex flex-wrap gap-1">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px]",
                    p.isPublished
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-zinc-500/25 bg-zinc-500/10 text-zinc-600",
                  )}
                >
                  {p.isPublished ? "منتشر" : "پیش‌نویس"}
                </Badge>
                {p.source ? (
                  <Badge variant="secondary" className="text-[10px]">
                    {SOURCE_LABEL[String(p.source)] ?? p.source}
                  </Badge>
                ) : null}
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminCoachPlanSummary>[],
    [tab],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <ClipboardList className="size-5 text-primary" aria-hidden />
            برنامه‌های مربیان
          </h1>
          <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm">
            مشاهده برنامه‌های تمرین و تغذیه — انتشار و ویرایش در پنل مربی
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10"
          onClick={() => void activeQ.refetch()}
          disabled={activeQ.isFetching}
          aria-label="به‌روزرسانی"
        >
          {activeQ.isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </Button>
      </header>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as Tab);
          setPage(1);
        }}
      >
        <TabsList className="grid w-full max-w-sm grid-cols-2">
          <TabsTrigger value="workout" className="gap-1.5">
            <Dumbbell className="size-3.5" />
            تمرین
          </TabsTrigger>
          <TabsTrigger value="diet" className="gap-1.5">
            <Apple className="size-3.5" />
            تغذیه
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {activeQ.isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت برنامه‌ها ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {activeQ.error instanceof Error
              ? activeQ.error.message
              : "خطای ناشناخته"}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void activeQ.refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={items}
          getRowId={(r) => r.id}
          isLoading={activeQ.isLoading}
          isFetching={activeQ.isFetching}
          searchValue={title}
          onSearchChange={(v) => {
            setTitle(v);
            setPage(1);
          }}
          searchPlaceholder="عنوان برنامه…"
          toolbarLeft={
            <div className="flex flex-wrap gap-1.5">
              <FilterChips
                value={published}
                onChange={(v) => {
                  setPublished(v as "ALL" | "true" | "false");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه" },
                  { id: "true", label: "منتشر" },
                  { id: "false", label: "پیش‌نویس" },
                ]}
              />
              <FilterChips
                value={source}
                onChange={(v) => {
                  setSource(v as "ALL" | "COACH" | "SITE" | "AI");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه منابع" },
                  { id: "COACH", label: "مربی" },
                  { id: "SITE", label: "سایت" },
                  { id: "AI", label: "AI" },
                ]}
              />
            </div>
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} برنامه
            </span>
          }
          server={{
            page,
            pageSize,
            total,
            onPageChange: setPage,
            onPageSizeChange: (s) => {
              setPageSize(s);
              setPage(1);
            },
          }}
          density="compact"
          emptyTitle="برنامه‌ای یافت نشد"
        />
      )}
    </div>
  );
}
