"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Check,
  X,
  Loader2,
  RefreshCw,
  UserCheck,
  AlertTriangle,
  Plus,
  Eye,
  Instagram,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  useAdminCoaches,
  useUpdateCoachByAdmin,
} from "@/features/admin/coaches/hooks/use-admin-coaches";
import type {
  AdminCoachItem,
  CoachRequestStatus,
} from "@/features/admin/coaches/types";
import { CoachDetailDialog } from "@/components/admin/coaches/coach-detail-dialog";
import { CreateCoachDialog } from "@/components/admin/coaches/create-coach-dialog";
import { useCreateCoachByAdmin } from "@/features/admin/coaches/hooks/use-create-coach";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  APPROVED: "تأیید شده",
  REJECTED: "رد شده",
  SUSPENDED: "معلق",
  DELETED: "حذف‌شده",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  APPROVED:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  REJECTED:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  SUSPENDED:
    "border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  DELETED: "border-zinc-500/25 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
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

const col = createDataTableColumnHelper<AdminCoachItem>();

export default function AdminCoachesPage() {
  const [filter, setFilter] = useState<CoachRequestStatus | "ALL">("PENDING");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<AdminCoachItem | null>(null);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AdminCoachItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [approveTarget, setApproveTarget] = useState<AdminCoachItem | null>(
    null,
  );

  const createMutation = useCreateCoachByAdmin();
  const updateMutation = useUpdateCoachByAdmin();

  const filters = useMemo(
    () => ({
      status: filter,
      page,
      limit: pageSize,
      order: "desc" as const,
      search: search || undefined,
    }),
    [filter, page, pageSize, search],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminCoaches(filters);

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;

  const openDetail = useCallback((item: AdminCoachItem) => {
    setDetail(item);
    setDetailOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
  }, []);

  const requestApproveFromDetail = useCallback(
    (item: AdminCoachItem) => {
      closeDetail();
      setApproveTarget(item);
    },
    [closeDetail],
  );

  const requestRejectFromDetail = useCallback(
    (item: AdminCoachItem) => {
      closeDetail();
      setRejectTarget(item);
      setRejectReason("");
      setRejectOpen(true);
    },
    [closeDetail],
  );

  const confirmApprove = useCallback(async () => {
    if (!approveTarget) return;
    try {
      await updateMutation.mutateAsync({
        coachId: approveTarget.coachId || approveTarget.id,
        userId: approveTarget.userId,
        payload: { status: "APPROVED" },
      });
      setApproveTarget(null);
    } catch {
      /* hook toasts */
    }
  }, [approveTarget, updateMutation]);

  const openReject = useCallback((item: AdminCoachItem) => {
    setRejectTarget(item);
    setRejectReason("");
    setRejectOpen(true);
  }, []);

  const confirmReject = useCallback(async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    try {
      await updateMutation.mutateAsync({
        coachId: rejectTarget.coachId || rejectTarget.id,
        userId: rejectTarget.userId,
        payload: {
          status: "REJECTED",
          rejectionReason: rejectReason.trim(),
        },
      });
      setRejectOpen(false);
      setRejectTarget(null);
      setRejectReason("");
    } catch {
      /* keep open */
    }
  }, [rejectTarget, rejectReason, updateMutation]);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "coach",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="مربی" />
          ),
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <p className="truncate text-sm font-medium">{c.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {c.title || c.headline || "—"}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "contact",
          header: "ارتباط",
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="space-y-0.5 text-xs">
                {c.phone ? (
                  <p className="font-mono tabular-nums" dir="ltr">
                    {c.phone}
                  </p>
                ) : null}
                {c.instagram ? (
                  <p className="flex items-center gap-1 text-muted-foreground">
                    <Instagram className="size-3" />
                    <span dir="ltr">{c.instagram}</span>
                  </p>
                ) : null}
                {!c.phone && !c.instagram ? (
                  <span className="text-muted-foreground">—</span>
                ) : null}
              </div>
            );
          },
        }),
        col.display({
          id: "location",
          header: "موقعیت",
          cell: ({ row }) => {
            const c = row.original;
            const loc = [c.cityName, c.provinceName].filter(Boolean).join("، ");
            return (
              <span className="text-xs text-muted-foreground">
                {loc || "—"}
              </span>
            );
          },
        }),
        col.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => {
            const s = String(row.original.coachStatus ?? "");
            return (
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  STATUS_STYLE[s] ?? "border-border",
                )}
              >
                {STATUS_LABEL[s] ?? (s || "—")}
              </Badge>
            );
          },
        }),
        col.display({
          id: "date",
          header: "تاریخ",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.original.createdAt)}
            </span>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const c = row.original;
            const s = String(c.coachStatus ?? "").toUpperCase();
            const busy = updateMutation.isPending;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDetail(c);
                  }}
                  aria-label="جزئیات"
                >
                  <Eye className="size-3.5" />
                </Button>
                {s === "PENDING" || s === "" ? (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-emerald-600"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setApproveTarget(c);
                      }}
                      aria-label="تأیید"
                    >
                      <Check className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-rose-600"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        openReject(c);
                      }}
                      aria-label="رد"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </>
                ) : null}
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminCoachItem>[],
    [openDetail, openReject, updateMutation.isPending],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <UserCheck className="size-5 text-primary" aria-hidden />
            مربی‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            درخواست‌ها و پروفایل مربیان — تأیید و رد توسط ادمین
          </p>
        </div>
        <div className="flex gap-2">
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
          <Button
            type="button"
            className="h-10"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="me-2 size-4" />
            مربی جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت مربی‌ها ناموفق بود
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
          getRowId={(r) => r.coachId || r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="نام، عنوان، موبایل…"
          toolbarLeft={
            <FilterChips
              value={filter}
              onChange={(v) => {
                setFilter(v as CoachRequestStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "PENDING", label: "در انتظار" },
                { id: "APPROVED", label: "تأیید" },
                { id: "REJECTED", label: "رد" },
                { id: "SUSPENDED", label: "معلق" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} مورد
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
          emptyTitle="مربی‌ای یافت نشد"
          onRowClick={(row) => openDetail(row.original)}
        />
      )}

      <CoachDetailDialog
        open={detailOpen}
        item={detail}
        isBusy={updateMutation.isPending}
        onClose={closeDetail}
        onApprove={requestApproveFromDetail}
        onReject={requestRejectFromDetail}
      />

      <CreateCoachDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        pending={createMutation.isPending}
        onSubmit={async (input) => {
          await createMutation.mutateAsync(input);
          setCreateOpen(false);
        }}
      />

      <AlertDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => !open && setApproveTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید مربی؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{approveTarget?.name}» تأیید می‌شود و به پنل مربی دسترسی پیدا
              می‌کند.
              {!approveTarget?.userId ? (
                <span className="mt-2 block text-amber-700 dark:text-amber-300">
                  این درخواست به حساب کاربری متصل نیست.
                </span>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={updateMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={updateMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                void confirmApprove();
              }}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Check className="me-2 size-4" />
              )}
              تأیید
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={rejectOpen}
        onOpenChange={(open) => {
          if (!open && !updateMutation.isPending) {
            setRejectOpen(false);
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>رد درخواست مربی</DialogTitle>
            <DialogDescription>
              دلیل رد برای «{rejectTarget?.name}» الزامی است.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="coach-reject">دلیل</Label>
            <Textarea
              id="coach-reject"
              rows={3}
              maxLength={500}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="resize-none"
              autoFocus
            />
            <p className="text-end text-[11px] tabular-nums text-muted-foreground">
              {rejectReason.length.toLocaleString("fa-IR")}/۵۰۰
            </p>
          </div>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              variant="outline"
              disabled={updateMutation.isPending}
              onClick={() => {
                setRejectOpen(false);
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={
                updateMutation.isPending || rejectReason.trim().length < 3
              }
              onClick={() => void confirmReject()}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <X className="me-2 size-4" />
              )}
              رد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
