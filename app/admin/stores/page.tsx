"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  Store,
  AlertTriangle,
  RefreshCw,
  Ban,
  Archive,
} from "lucide-react";
import { toast } from "sonner";

import {
  useAdminStores,
  useUpdateStoreByAdmin,
} from "@/features/admin/stores/hooks/use-admin-stores";
import type {
  AdminStoreItem,
  AdminStoresFilters,
  StoreRequestStatus,
} from "@/features/admin/stores/types";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<StoreRequestStatus, string> = {
  PENDING: "در انتظار",
  APPROVED: "تأیید شده",
  REJECTED: "رد شده",
  SUSPENDED: "معلق",
  DELETED: "حذف‌شده",
};

const STATUS_STYLES: Record<StoreRequestStatus, string> = {
  PENDING:
    "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-400",
  APPROVED:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-400",
  REJECTED:
    "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-400",
  SUSPENDED:
    "bg-orange-500/10 text-orange-700 border-orange-500/25 dark:text-orange-400",
  DELETED: "bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:text-zinc-400",
};

const STATUS_ICON: Record<StoreRequestStatus, typeof Store> = {
  PENDING: Store,
  APPROVED: CheckCircle2,
  REJECTED: XCircle,
  SUSPENDED: Ban,
  DELETED: Archive,
};

function isStoreStatus(value: unknown): value is StoreRequestStatus {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(STATUS_LABEL, value)
  );
}

function StatusBadge({ status }: { status?: string | null }) {
  const key = isStoreStatus(status) ? status : null;
  const Icon = key ? STATUS_ICON[key] : Store;
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 text-[10px] font-medium",
        key ? STATUS_STYLES[key] : "border-border",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {key ? STATUS_LABEL[key] : status || "—"}
    </Badge>
  );
}

const dateFmt = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium",
});

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return dateFmt.format(new Date(iso));
  } catch {
    return "—";
  }
}

type PendingAction =
  | { kind: "approve"; store: AdminStoreItem }
  | { kind: "reject"; store: AdminStoreItem }
  | { kind: "suspend"; store: AdminStoreItem }
  | null;

const col = createDataTableColumnHelper<AdminStoreItem>();

export default function AdminStoresPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [status, setStatus] = useState<StoreRequestStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<PendingAction>(null);
  const [rejectReason, setRejectReason] = useState("");

  const updateMutation = useUpdateStoreByAdmin();

  const filters: AdminStoresFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc",
      status,
      search: search || undefined,
    }),
    [page, pageSize, status, search],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminStores(filters);

  const stores = data?.data ?? [];
  const total = data?.pagination?.total ?? 0;

  const closePending = useCallback(() => {
    setPending(null);
    setRejectReason("");
  }, []);

  const handleUpdate = useCallback(
    (
      store: AdminStoreItem,
      nextStatus: StoreRequestStatus,
      statusReason?: string,
    ) => {
      if (!store.id?.trim()) {
        toast.error("شناسه فروشگاه نامعتبر است");
        closePending();
        return;
      }
      updateMutation.mutate(
        {
          storeId: store.id,
          payload: {
            status: nextStatus,
            statusReason: statusReason?.trim() || null,
          },
        },
        {
          onSuccess: () => closePending(),
        },
      );
    },
    [updateMutation, closePending],
  );

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "store",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="فروشگاه" />
          ),
          cell: ({ row }) => {
            const s = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <p className="truncate text-sm font-medium">{s.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {s.slug || s.ownerName || "—"}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "contact",
          header: "ارتباط",
          cell: ({ row }) => {
            const s = row.original;
            return (
              <div className="space-y-0.5 text-xs">
                {s.phone ? (
                  <p className="font-mono tabular-nums" dir="ltr">
                    {s.phone}
                  </p>
                ) : null}
                {s.email ? (
                  <p className="truncate text-muted-foreground" dir="ltr">
                    {s.email}
                  </p>
                ) : null}
                {!s.phone && !s.email ? (
                  <span className="text-muted-foreground">—</span>
                ) : null}
              </div>
            );
          },
        }),
        col.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
        }),
        col.display({
          id: "source",
          header: "منبع",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {row.original.source === "request" ? "درخواست" : "فروشگاه"}
            </span>
          ),
        }),
        col.display({
          id: "created",
          header: "تاریخ",
          cell: ({ row }) => (
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {formatDate(row.original.createdAt)}
            </span>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const s = row.original;
            const st = String(s.status).toUpperCase();
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    disabled={updateMutation.isPending}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`اقدامات ${s.name}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    تغییر وضعیت
                  </DropdownMenuLabel>
                  {st !== "APPROVED" ? (
                    <DropdownMenuItem
                      onClick={() => setPending({ kind: "approve", store: s })}
                    >
                      <CheckCircle2 className="me-2 size-4 text-emerald-600" />
                      تأیید
                    </DropdownMenuItem>
                  ) : null}
                  {st !== "REJECTED" ? (
                    <DropdownMenuItem
                      onClick={() => setPending({ kind: "reject", store: s })}
                    >
                      <XCircle className="me-2 size-4 text-rose-600" />
                      رد
                    </DropdownMenuItem>
                  ) : null}
                  {st !== "SUSPENDED" && st === "APPROVED" ? (
                    <DropdownMenuItem
                      onClick={() => setPending({ kind: "suspend", store: s })}
                    >
                      <Ban className="me-2 size-4 text-orange-600" />
                      تعلیق
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled className="text-xs opacity-70">
                    {s.ownerName ? `مالک: ${s.ownerName}` : "مالک نامشخص"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          },
        }),
      ]) as AppColumnDef<AdminStoreItem>[],
    [updateMutation.isPending],
  );

  const rejectOpen = pending?.kind === "reject";
  const confirmOpen =
    pending?.kind === "approve" || pending?.kind === "suspend";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Store className="size-5 text-primary" aria-hidden />
            فروشگاه‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            درخواست‌ها و فروشگاه‌های تأییدشده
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
            دریافت فروشگاه‌ها ناموفق بود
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
          data={stores}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="نام، اسلاگ، موبایل…"
          toolbarLeft={
            <FilterChips
              value={status}
              onChange={(v) => {
                setStatus(v as StoreRequestStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "PENDING", label: "در انتظار" },
                { id: "APPROVED", label: "تأیید شده" },
                { id: "REJECTED", label: "رد شده" },
                { id: "SUSPENDED", label: "معلق" },
                { id: "DELETED", label: "حذف‌شده" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {total.toLocaleString("fa-IR")} مورد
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
          emptyTitle="فروشگاهی یافت نشد"
        />
      )}

      {/* Approve / Suspend confirm */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => !open && closePending()}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.kind === "suspend"
                ? "تعلیق فروشگاه؟"
                : "تأیید فروشگاه؟"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.kind === "suspend"
                ? `«${pending.store.name}» معلق می‌شود و دسترسی پنل قطع می‌گردد.`
                : `«${pending?.store.name}» تأیید و نقش فروشنده برای مالک فعال می‌شود.`}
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
                if (!pending || pending.kind === "reject") return;
                handleUpdate(
                  pending.store,
                  pending.kind === "suspend" ? "SUSPENDED" : "APPROVED",
                );
              }}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : pending?.kind === "suspend" ? (
                <Ban className="me-2 size-4" />
              ) : (
                <CheckCircle2 className="me-2 size-4" />
              )}
              تأیید
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject with reason */}
      <Dialog
        open={rejectOpen}
        onOpenChange={(open) => !open && closePending()}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>رد درخواست فروشگاه</DialogTitle>
            <DialogDescription>
              دلیل رد برای «{pending?.store.name}» الزامی است.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-reason">دلیل</Label>
            <Textarea
              id="reject-reason"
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
              onClick={closePending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={
                updateMutation.isPending || rejectReason.trim().length < 3
              }
              onClick={() => {
                if (!pending || pending.kind !== "reject") return;
                handleUpdate(pending.store, "REJECTED", rejectReason);
              }}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <XCircle className="me-2 size-4" />
              )}
              رد درخواست
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
