"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  RefreshCw,
  AlertTriangle,
  FileText,
  Trash2,
  Dumbbell,
  Apple,
  Layers,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";
import {
  useAdminUserPlans,
  useDeleteAdminUserPlan,
} from "@/features/admin/user-plans/hooks/use-admin-user-plans";
import type {
  AdminUserPlanItem,
  UserPlanStatus,
  UserPlanType,
} from "@/features/admin/user-plans/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<UserPlanStatus, string> = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغو شده",
};

const STATUS_STYLE: Record<UserPlanStatus, string> = {
  DRAFT: "border-zinc-500/25 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
  ACTIVE:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  COMPLETED: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  CANCELLED:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
};

const TYPE_LABEL: Record<UserPlanType, string> = {
  WORKOUT: "تمرین",
  DIET: "تغذیه",
  ALL: "ترکیبی",
};

const TYPE_ICON: Record<UserPlanType, typeof Dumbbell> = {
  WORKOUT: Dumbbell,
  DIET: Apple,
  ALL: Layers,
};

function formatDate(iso: string | null | undefined): string {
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

const col = createDataTableColumnHelper<AdminUserPlanItem>();

export default function AdminUserPlansPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [status, setStatus] = useState<UserPlanStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminUserPlanItem | null>(
    null,
  );

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      status,
    }),
    [page, pageSize, status],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminUserPlans(filters);
  const deleteMutation = useDeleteAdminUserPlan();

  const rawItems = useMemo(() => data?.data ?? [], [data?.data]);
  const items = useMemo(() => {
    if (!search.trim()) return rawItems;
    const q = search.trim().toLowerCase();
    return rawItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.userName?.toLowerCase().includes(q) ||
        item.coachName?.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [rawItems, search]);

  const total = data?.pagination.total ?? 0;

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      /* hook toast */
    }
  }, [deleteTarget, deleteMutation]);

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
            const TypeIcon = TYPE_ICON[p.type] ?? Layers;
            return (
              <div className="flex items-start gap-2">
                <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <TypeIcon className="size-3.5 text-muted-foreground" />
                </div>
                <div className="min-w-0 max-w-56">
                  <p className="truncate text-sm font-medium">{p.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {TYPE_LABEL[p.type] ?? p.type}
                    {" · "}
                    {formatDate(p.createdAt)}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "people",
          header: "کاربر / مربی",
          cell: ({ row }) => (
            <div className="min-w-0 text-xs">
              <p className="truncate font-medium">
                {row.original.userName ?? "—"}
              </p>
              <p className="truncate text-muted-foreground">
                {row.original.coachName ?? "—"}
              </p>
            </div>
          ),
        }),
        col.accessor("status", {
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge
              variant="outline"
              className={cn("text-[10px]", STATUS_STYLE[row.original.status])}
            >
              {STATUS_LABEL[row.original.status]}
            </Badge>
          ),
        }),
        col.display({
          id: "window",
          header: "بازه",
          cell: ({ row }) => (
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {formatDate(row.original.startDate)} –{" "}
              {formatDate(row.original.endDate)}
            </span>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 text-destructive hover:text-destructive"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.stopPropagation();
                setDeleteTarget(row.original);
              }}
              aria-label="حذف برنامه"
            >
              <Trash2 className="size-3.5" />
            </Button>
          ),
        }),
      ]) as AppColumnDef<AdminUserPlanItem>[],
    [deleteMutation.isPending],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <FileText className="size-5 text-primary" aria-hidden />
            برنامه‌های کاربران
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            برنامه‌های فعال و آرشیو اختصاص‌یافته به کاربران
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10"
          onClick={() => void refetch()}
          disabled={isFetching}
          aria-label="به‌روزرسانی"
        >
          {isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </Button>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت برنامه‌ها ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "خطای ناشناخته"}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={items}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="عنوان، کاربر، مربی…"
          toolbarLeft={
            <FilterChips
              value={status}
              onChange={(v) => {
                setStatus(v as UserPlanStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "DRAFT", label: "پیش‌نویس" },
                { id: "ACTIVE", label: "فعال" },
                { id: "COMPLETED", label: "تکمیل" },
                { id: "CANCELLED", label: "لغو" },
              ]}
            />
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

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف برنامه کاربر؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» برای کاربر {deleteTarget?.userName ?? "—"}{" "}
              حذف می‌شود.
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
                void confirmDelete();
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
