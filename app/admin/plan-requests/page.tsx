"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  RefreshCw,
  AlertTriangle,
  ClipboardList,
  Eye,
  Trash2,
  CheckCircle2,
  CreditCard,
  PackageCheck,
  XCircle,
  Ban,
  Clock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  useAdminPlanRequests,
  useDeleteAdminPlanRequest,
  useUpdateAdminPlanRequest,
} from "@/features/admin/plan-requests/hooks/use-admin-plan-requests";
import type {
  PlanRequestAdminItem,
  PlanRequestStatus,
} from "@/features/admin/plan-requests/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const STATUS_META: Record<
  PlanRequestStatus,
  {
    label: string;
    className: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  PENDING: {
    label: "در انتظار",
    className:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    Icon: Clock,
  },
  ACCEPTED: {
    label: "پذیرفته",
    className: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    Icon: CheckCircle2,
  },
  PAID: {
    label: "پرداخت‌شده",
    className:
      "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    Icon: CreditCard,
  },
  DELIVERED: {
    label: "تحویل‌شده",
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    Icon: PackageCheck,
  },
  REJECTED: {
    label: "رد شده",
    className:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    Icon: XCircle,
  },
  CANCELLED: {
    label: "لغو شده",
    className:
      "border-zinc-500/25 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
    Icon: Ban,
  },
};

const EDITABLE_STATUSES: PlanRequestStatus[] = [
  "PENDING",
  "ACCEPTED",
  "PAID",
  "DELIVERED",
  "REJECTED",
  "CANCELLED",
];

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function StatusBadge({ status }: { status: PlanRequestStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <Badge
      variant="outline"
      className={cn("gap-1 text-[10px] font-medium", meta.className)}
    >
      <Icon className="size-3" aria-hidden />
      {meta.label}
    </Badge>
  );
}

const col = createDataTableColumnHelper<PlanRequestAdminItem>();

export default function AdminPlanRequestsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [status, setStatus] = useState<PlanRequestStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");

  const [detail, setDetail] = useState<PlanRequestAdminItem | null>(null);
  const [editStatus, setEditStatus] = useState<PlanRequestStatus>("PENDING");
  const [rejectionReason, setRejectionReason] = useState("");
  const [note, setNote] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PlanRequestAdminItem | null>(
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
    useAdminPlanRequests(filters);
  const updateMutation = useUpdateAdminPlanRequest();
  const deleteMutation = useDeleteAdminPlanRequest();

  const items = useMemo(() => {
    const rawItems = data?.data ?? [];
    if (!search.trim()) return rawItems;
    const q = search.trim().toLowerCase();
    return rawItems.filter(
      (item) =>
        item.userName?.toLowerCase().includes(q) ||
        item.coachName?.toLowerCase().includes(q) ||
        item.userPhone?.includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [data?.data, search]);

  const total = data?.pagination.total ?? 0;

  const openDetail = useCallback((item: PlanRequestAdminItem) => {
    setDetail(item);
    setEditStatus(item.status);
    setRejectionReason(item.rejectionReason ?? "");
    setNote(item.note ?? "");
  }, []);

  const closeDetail = useCallback(() => {
    if (updateMutation.isPending) return;
    setDetail(null);
  }, [updateMutation.isPending]);

  const saveDetail = useCallback(async () => {
    if (!detail) return;
    if (editStatus === "REJECTED" && rejectionReason.trim().length < 3) return;
    try {
      await updateMutation.mutateAsync({
        id: detail.id,
        payload: {
          status: editStatus,
          note: note.trim() || undefined,
          rejectionReason:
            editStatus === "REJECTED"
              ? rejectionReason.trim() || undefined
              : undefined,
        },
      });
      setDetail(null);
    } catch {
      /* toast in hook */
    }
  }, [detail, editStatus, rejectionReason, note, updateMutation]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      if (detail?.id === deleteTarget.id) setDetail(null);
    } catch {
      /* toast */
    }
  }, [deleteTarget, deleteMutation, detail]);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "request",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="درخواست" />
          ),
          cell: ({ row }) => {
            const r = row.original;
            return (
              <div className="min-w-0">
                <p
                  className="font-mono text-[11px] text-muted-foreground"
                  dir="ltr"
                >
                  {r.id.slice(0, 8)}…
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {formatDate(r.createdAt)}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "user",
          header: "کاربر",
          cell: ({ row }) => (
            <div className="min-w-0 text-xs">
              <p className="truncate font-medium">
                {row.original.userName ?? "—"}
              </p>
              {row.original.userPhone ? (
                <p
                  className="font-mono tabular-nums text-muted-foreground"
                  dir="ltr"
                >
                  {row.original.userPhone}
                </p>
              ) : null}
            </div>
          ),
        }),
        col.display({
          id: "coach",
          header: "مربی",
          cell: ({ row }) => (
            <span className="text-xs">{row.original.coachName ?? "—"}</span>
          ),
        }),
        col.accessor("status", {
          header: "وضعیت",
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const r = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDetail(r);
                  }}
                  aria-label="جزئیات"
                >
                  <Eye className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(r);
                  }}
                  aria-label="حذف"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<PlanRequestAdminItem>[],
    [openDetail],
  );

  const canSave =
    detail && !(editStatus === "REJECTED" && rejectionReason.trim().length < 3);

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <ClipboardList className="size-5 text-primary" aria-hidden />
            درخواست‌های برنامه
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت وضعیت درخواست برنامه بین کاربر و مربی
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
            دریافت درخواست‌ها ناموفق بود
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
          searchPlaceholder="کاربر، مربی، موبایل…"
          toolbarLeft={
            <FilterChips
              value={status}
              onChange={(v) => {
                setStatus(v as PlanRequestStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "PENDING", label: "در انتظار" },
                { id: "ACCEPTED", label: "پذیرفته" },
                { id: "PAID", label: "پرداخت‌شده" },
                { id: "DELIVERED", label: "تحویل‌شده" },
                { id: "REJECTED", label: "رد شده" },
                { id: "CANCELLED", label: "لغو شده" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} درخواست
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
          emptyTitle="درخواستی یافت نشد"
          onRowClick={(row) => openDetail(row.original)}
        />
      )}

      {/* Detail / edit */}
      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) closeDetail();
        }}
      >
        <DialogContent dir="rtl" className="max-w-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>جزئیات درخواست</DialogTitle>
            <DialogDescription>
              {detail?.userName ?? "کاربر"}
              {detail?.coachName ? ` → ${detail.coachName}` : ""}
            </DialogDescription>
          </DialogHeader>

          {detail ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-border/70 bg-muted/20 p-2">
                  <p className="text-muted-foreground">وضعیت فعلی</p>
                  <div className="mt-1">
                    <StatusBadge status={detail.status} />
                  </div>
                </div>
                <div className="rounded-lg border border-border/70 bg-muted/20 p-2">
                  <p className="text-muted-foreground">تاریخ</p>
                  <p className="mt-1 tabular-nums">
                    {formatDate(detail.createdAt)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>تغییر وضعیت</Label>
                <Select
                  value={editStatus}
                  onValueChange={(v) => setEditStatus(v as PlanRequestStatus)}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {EDITABLE_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_META[s].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {editStatus === "REJECTED" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="pr-reject">دلیل رد (حداقل ۳ کاراکتر)</Label>
                  <Textarea
                    id="pr-reject"
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="resize-none"
                  />
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="pr-note">یادداشت ادمین</Label>
                <Textarea
                  id="pr-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="resize-none"
                />
              </div>
            </div>
          ) : null}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              variant="outline"
              disabled={updateMutation.isPending}
              onClick={closeDetail}
            >
              بستن
            </Button>
            <Button
              type="button"
              disabled={!canSave || updateMutation.isPending}
              onClick={() => void saveDetail()}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              ذخیره
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف درخواست؟</AlertDialogTitle>
            <AlertDialogDescription>
              درخواست «{deleteTarget?.userName ?? deleteTarget?.id}» حذف می‌شود.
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
