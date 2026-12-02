"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { Flag, Loader2, RefreshCw, Search, X } from "lucide-react";

import { ReportDetailDialog } from "@/components/admin/reports/report-detail-dialog";
import { ReportList } from "@/components/admin/reports/report-list";
import { ReportStatsCards } from "@/components/admin/reports/report-stats-cards";
import {
  ReportEmptyState,
  ReportErrorState,
  ReportListSkeleton,
} from "@/components/admin/reports/report-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  useAdminReports,
  useDeleteReport,
  useReportDetail,
  useReportStats,
  useUpdateReportStatus,
} from "@/features/admin/reports/hooks/use-admin-reports";
import type {
  AdminReport,
  ReportStatus,
  ReportStatusFilter,
} from "@/features/admin/reports/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

export default function AdminReportsPage() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);
  const [status, setStatus] = useState<ReportStatusFilter>("ALL");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminReport | null>(null);

  const searchId = useId();

  const filters = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      status,
      search: search || undefined,
      order: "desc" as const,
    }),
    [page, status, search],
  );

  const listQuery = useAdminReports(filters);
  const statsQuery = useReportStats();
  const detailQuery = useReportDetail(selectedId);
  const statusMutation = useUpdateReportStatus();
  const deleteMutation = useDeleteReport();

  const items = listQuery.data?.data ?? [];
  const pagination = listQuery.data?.pagination;
  const hasFilter = status !== "ALL" || !!search;

  const openReport = useCallback((item: AdminReport) => {
    setSelectedId(item.id);
  }, []);

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setStatus("ALL");
    setPage(1);
  }, []);

  const displayError =
    listQuery.error instanceof Error
      ? listQuery.error.message
      : "خطای ناشناخته";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Flag className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold sm:text-xl">گزارش‌ها</h1>
            <p className="text-xs text-muted-foreground">
              گزارش‌های کاربران درباره سفارش / فروشنده
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 self-start sm:self-auto"
          onClick={() => {
            void listQuery.refetch();
            void statsQuery.refetch();
          }}
          disabled={listQuery.isFetching}
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5",
              listQuery.isFetching && "animate-spin",
            )}
          />
          بروزرسانی
        </Button>
      </header>

      <ReportStatsCards
        stats={statsQuery.data}
        isLoading={statsQuery.isLoading}
      />

      <section className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor={searchId} className="sr-only">
            جستجوی شماره سفارش
          </label>
          <Input
            id={searchId}
            placeholder="شماره سفارش…"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            className="h-10 ps-10 pe-9"
          />
          {searchInput ? (
            <button
              type="button"
              className="absolute inset-e-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted"
              onClick={() => {
                setSearchInput("");
                setPage(1);
              }}
              aria-label="پاک کردن"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v as ReportStatusFilter);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 w-full sm:w-44">
            <SelectValue placeholder="وضعیت" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
            <SelectItem value="PENDING">در انتظار</SelectItem>
            <SelectItem value="RESOLVED">رسیدگی‌شده</SelectItem>
            <SelectItem value="CLOSED">بسته</SelectItem>
          </SelectContent>
        </Select>
      </section>

      <section aria-busy={listQuery.isLoading || listQuery.isFetching}>
        {listQuery.isLoading ? (
          <ReportListSkeleton />
        ) : listQuery.isError ? (
          <ReportErrorState
            message={displayError}
            onRetry={() => void listQuery.refetch()}
            isRetrying={listQuery.isFetching}
          />
        ) : items.length === 0 ? (
          <ReportEmptyState hasFilter={hasFilter} onClear={clearFilters} />
        ) : (
          <ReportList
            items={items}
            onOpen={openReport}
            onDelete={setDeleteTarget}
          />
        )}
      </section>

      {pagination && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.prevPage || listQuery.isFetching}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            قبلی
          </Button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {pagination.page.toLocaleString("fa-IR")} /{" "}
            {pagination.totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.nextPage || listQuery.isFetching}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
          </Button>
        </div>
      ) : null}

      <ReportDetailDialog
        open={!!selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        report={
          detailQuery.data ?? items.find((i) => i.id === selectedId) ?? null
        }
        isLoadingDetail={detailQuery.isLoading}
        updating={statusMutation.isPending}
        onChangeStatus={(status: ReportStatus) => {
          if (!selectedId) return;
          void statusMutation.mutateAsync({ id: selectedId, status });
        }}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف گزارش</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? `گزارش «${deleteTarget.title}» حذف شود؟` : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                void deleteMutation.mutateAsync(deleteTarget.id).then(() => {
                  setDeleteTarget(null);
                });
              }}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : null}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
