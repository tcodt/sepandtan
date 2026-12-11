"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  RefreshCw,
  AlertTriangle,
  CreditCard,
  Pencil,
  Clock,
  CheckCircle2,
  XCircle,
  Timer,
  Ban,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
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
import { cn } from "@/lib/utils";
import {
  useAdminSubscriptions,
  useUpdateAdminSubscriptionStatus,
} from "@/features/admin/subscriptions/hooks/use-admin-subscriptions";
import type {
  AdminSubscriptionItem,
  AdminSubscriptionStatus,
} from "@/features/admin/subscriptions/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const STATUS_META: Record<
  AdminSubscriptionStatus,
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
  ACTIVE: {
    label: "فعال",
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    Icon: CheckCircle2,
  },
  TRIALING: {
    label: "دوره آزمایشی",
    className: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    Icon: Timer,
  },
  EXPIRED: {
    label: "منقضی",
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

const ALL_STATUSES: AdminSubscriptionStatus[] = [
  "PENDING",
  "ACTIVE",
  "TRIALING",
  "EXPIRED",
  "CANCELLED",
];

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

function StatusBadge({ status }: { status: AdminSubscriptionStatus }) {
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

const col = createDataTableColumnHelper<AdminSubscriptionItem>();

export default function AdminSubscriptionsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [status, setStatus] = useState<AdminSubscriptionStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [editTarget, setEditTarget] = useState<AdminSubscriptionItem | null>(
    null,
  );
  const [editStatus, setEditStatus] =
    useState<AdminSubscriptionStatus>("ACTIVE");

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
    useAdminSubscriptions(filters);
  const updateMutation = useUpdateAdminSubscriptionStatus();

  const rawItems = useMemo(() => data?.data ?? [], [data?.data]);
  const items = useMemo(() => {
    if (!search.trim()) return rawItems;
    const q = search.trim().toLowerCase();
    return rawItems.filter(
      (item) =>
        item.userName?.toLowerCase().includes(q) ||
        item.planTitle?.toLowerCase().includes(q) ||
        item.userId?.includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [rawItems, search]);

  const total = data?.pagination.total ?? 0;

  const openEdit = useCallback((item: AdminSubscriptionItem) => {
    setEditTarget(item);
    setEditStatus(item.status);
  }, []);

  const closeEdit = useCallback(() => {
    if (updateMutation.isPending) return;
    setEditTarget(null);
  }, [updateMutation.isPending]);

  const saveStatus = useCallback(async () => {
    if (!editTarget) return;
    try {
      await updateMutation.mutateAsync({
        id: editTarget.id,
        status: editStatus,
      });
      setEditTarget(null);
    } catch {
      /* toast in hook */
    }
  }, [editTarget, editStatus, updateMutation]);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "user",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="کاربر" />
          ),
          cell: ({ row }) => (
            <div className="min-w-0 max-w-48">
              <p className="truncate text-sm font-medium">
                {row.original.userName ?? "—"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {formatDate(row.original.createdAt)}
              </p>
            </div>
          ),
        }),
        col.display({
          id: "plan",
          header: "پلن",
          cell: ({ row }) => (
            <span className="text-xs">{row.original.planTitle ?? "—"}</span>
          ),
        }),
        col.accessor("status", {
          header: "وضعیت",
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
        }),
        col.display({
          id: "window",
          header: "بازه",
          cell: ({ row }) => (
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {formatDate(row.original.startsAt)} –{" "}
              {formatDate(row.original.endsAt)}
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
              className="size-8"
              onClick={(e) => {
                e.stopPropagation();
                openEdit(row.original);
              }}
              aria-label="تغییر وضعیت"
            >
              <Pencil className="size-3.5" />
            </Button>
          ),
        }),
      ]) as AppColumnDef<AdminSubscriptionItem>[],
    [openEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <CreditCard className="size-5 text-primary" aria-hidden />
            اشتراک‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت وضعیت اشتراک کاربران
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
            دریافت اشتراک‌ها ناموفق بود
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
          searchPlaceholder="کاربر، پلن…"
          toolbarLeft={
            <FilterChips
              value={status}
              onChange={(v) => {
                setStatus(v as AdminSubscriptionStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "PENDING", label: "در انتظار" },
                { id: "ACTIVE", label: "فعال" },
                { id: "TRIALING", label: "آزمایشی" },
                { id: "EXPIRED", label: "منقضی" },
                { id: "CANCELLED", label: "لغو" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} اشتراک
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
          emptyTitle="اشتراکی یافت نشد"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => {
          if (!open) closeEdit();
        }}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>تغییر وضعیت اشتراک</DialogTitle>
            <DialogDescription>
              {editTarget?.userName ?? "کاربر"}
              {editTarget?.planTitle ? ` · ${editTarget.planTitle}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {editTarget ? (
              <div className="rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
                <p className="text-muted-foreground">وضعیت فعلی</p>
                <div className="mt-1">
                  <StatusBadge status={editTarget.status} />
                </div>
                <p className="mt-2 tabular-nums text-muted-foreground">
                  {formatDate(editTarget.startsAt)} –{" "}
                  {formatDate(editTarget.endsAt)}
                </p>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label>وضعیت جدید</Label>
              <Select
                value={editStatus}
                onValueChange={(v) =>
                  setEditStatus(v as AdminSubscriptionStatus)
                }
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {ALL_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_META[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              variant="outline"
              disabled={updateMutation.isPending}
              onClick={closeEdit}
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={
                updateMutation.isPending ||
                !editTarget ||
                editStatus === editTarget.status
              }
              onClick={() => void saveStatus()}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              ذخیره
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
