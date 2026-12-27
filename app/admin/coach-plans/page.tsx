"use client";

/**
 * Admin coach plans — list / detail / delete.
 * Publish toggle is Coach-only on backend; admin UI is read-only for publish state.
 */

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Apple,
  Dumbbell,
  Eye,
  Loader2,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminCoachPlanDetail,
  useAdminDietPlans,
  useAdminWorkoutPlans,
  useDeleteAdminCoachPlan,
} from "@/features/admin/coach-plans/hooks/use-admin-coach-plans";
import type {
  AdminCoachPlanSummary,
  AdminCoachPlansFilters,
} from "@/features/admin/coach-plans/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

type Tab = "workout" | "diet";

function formatMoney(n: number): string {
  if (!Number.isFinite(n)) return "-";
  return n.toLocaleString("fa-IR");
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return "-";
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
  const [gender, setGender] = useState<"ALL" | "MALE" | "FEMALE" | "BOTH">(
    "ALL",
  );

  const [detail, setDetail] = useState<AdminCoachPlanSummary | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminCoachPlanSummary | null>(null);

  const filters: AdminCoachPlansFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc",
      title: title || undefined,
      isPublished:
        published === "ALL" ? "ALL" : published === "true" ? true : false,
      source: source === "ALL" ? "ALL" : source,
      gender: tab === "workout" ? gender : "ALL",
    }),
    [page, pageSize, title, published, source, gender, tab],
  );

  const workoutQ = useAdminWorkoutPlans(filters);
  const dietQ = useAdminDietPlans(filters);
  const activeQ = tab === "workout" ? workoutQ : dietQ;
  const items = activeQ.data?.data ?? [];
  const total = activeQ.data?.pagination.total ?? items.length;

  const detailQ = useAdminCoachPlanDetail(
    detail?.id ?? null,
    detail?.kind ?? tab,
    Boolean(detail),
  );
  const deleteMutation = useDeleteAdminCoachPlan();

  const view = detailQ.data ?? detail;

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
            <span className="text-xs">
              {row.original.coachName?.trim() || "-"}
            </span>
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
                <span className="text-[11px] text-muted-foreground">-</span>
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
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                  )}
                >
                  {p.isPublished ? "منتشر" : "پیش‌نویس"}
                </Badge>
                {p.source ? (
                  <Badge variant="secondary" className="text-[10px]">
                    {SOURCE_LABEL[p.source] ?? p.source}
                  </Badge>
                ) : null}
              </div>
            );
          },
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const p = row.original;
            const busy = deleteMutation.isPending;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDetail(p);
                  }}
                  aria-label="جزئیات"
                >
                  <Eye className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  disabled={busy}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(p);
                  }}
                  aria-label="حذف"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminCoachPlanSummary>[],
    [tab, deleteMutation.isPending],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Dumbbell className="size-5 text-primary" aria-hidden />
            قالب برنامه‌های مربیان
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مشاهده و مدیریت فهرست برنامه‌ها. تغییر وضعیت انتشار فقط از پنل مربی
            انجام می‌شود.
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

      <div className="flex flex-wrap gap-1.5">
        <FilterChips
          value={tab}
          onChange={(v) => {
            setTab(v as Tab);
            setPage(1);
            setDetail(null);
          }}
          size="sm"
          options={[
            { id: "workout", label: "تمرین" },
            { id: "diet", label: "تغذیه" },
          ]}
        />
      </div>

      {activeQ.isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت برنامه‌ها ناموفق بود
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
              {tab === "workout" ? (
                <FilterChips
                  value={gender}
                  onChange={(v) => {
                    setGender(v as "ALL" | "MALE" | "FEMALE" | "BOTH");
                    setPage(1);
                  }}
                  size="xs"
                  options={[
                    { id: "ALL", label: "همه جنسیت" },
                    { id: "MALE", label: "مرد" },
                    { id: "FEMALE", label: "زن" },
                    { id: "BOTH", label: "هردو" },
                  ]}
                />
              ) : null}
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
          onRowClick={(row) => setDetail(row.original)}
        />
      )}

      <AdminResponsiveSheet
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
        title={view?.title ?? "جزئیات برنامه"}
        description={
          view
            ? `${tab === "workout" ? "تمرین" : "تغذیه"} · ${SOURCE_LABEL[view.source ?? ""] ?? view.source ?? "-"}`
            : undefined
        }
        desktopWidthClassName="sm:max-w-md"
        footer={
          view ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full sm:w-auto"
                onClick={() => setDetail(null)}
              >
                بستن
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="h-11 w-full sm:w-auto"
                disabled={deleteMutation.isPending}
                onClick={() => setDeleteTarget(view)}
              >
                <Trash2 className="me-2 size-4" />
                حذف
              </Button>
            </>
          ) : null
        }
      >
        {detailQ.isLoading && !view ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : view ? (
          <div className="space-y-3 text-sm">
            {view.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={view.coverImage}
                alt=""
                className="h-36 w-full rounded-xl border border-border/60 object-cover"
              />
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <Meta label="قیمت" value={formatMoney(view.price)} />
              <Meta
                label="با تخفیف"
                value={
                  view.discountPrice != null
                    ? formatMoney(view.discountPrice)
                    : "-"
                }
              />
              <Meta label="مربی" value={view.coachName?.trim() || "-"} />
              <Meta
                label="وضعیت انتشار"
                value={view.isPublished ? "منتشر شده" : "پیش‌نویس"}
              />
              <Meta
                label="مدت (هفته)"
                value={
                  view.durationWeeks != null ? fa(view.durationWeeks) : "-"
                }
              />
              <Meta
                label="روز در هفته"
                value={
                  view.trainingDaysPerWeek != null
                    ? fa(view.trainingDaysPerWeek)
                    : "-"
                }
              />
              <Meta
                label="امتیاز"
                value={
                  view.countRating
                    ? `${view.avgRating.toLocaleString("fa-IR", {
                        maximumFractionDigits: 1,
                      })} (${fa(view.countRating)})`
                    : "-"
                }
              />
              <Meta label="تاریخ" value={formatDate(view.createdAt)} />
            </div>
            <p className="rounded-lg border border-border/50 bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              انتشار و لغو انتشار فقط از حساب مربی صاحب برنامه انجام می‌شود.
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">اطلاعاتی نیست</p>
        )}
      </AdminResponsiveSheet>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف برنامه؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود. اگر به کاربر وصل باشد ممکن است
              سرور اجازه ندهد.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                deleteMutation.mutate(
                  { id: deleteTarget.id, kind: deleteTarget.kind },
                  {
                    onSettled: () => {
                      setDeleteTarget(null);
                      setDetail(null);
                    },
                  },
                );
              }}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Trash2 className="me-2 size-4" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}
