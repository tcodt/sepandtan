"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  Wallet,
  RefreshCw,
  Check,
  X,
  AlertTriangle,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Receipt,
  Trash2,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  useAdminWallets,
  useAdminTransactions,
  useCompleteTransaction,
  useFailTransaction,
  useApproveWithdraw,
  useRejectWithdraw,
  useDeleteTransaction,
} from "@/features/admin/wallet/hooks/use-admin-wallet";
import type {
  AdminWalletItem,
  AdminWalletTransaction,
} from "@/features/admin/wallet/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

type Tab = "transactions" | "wallets";
type ActionKind = "complete" | "fail" | "approve" | "reject" | "delete";
type ConfirmAction = { kind: ActionKind; tx: AdminWalletTransaction } | null;

const TX_STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  COMPLETED: "تکمیل‌شده",
  FAILED: "ناموفق",
  CANCELLED: "لغو‌شده",
};

const TX_STATUS_STYLES: Record<string, string> = {
  PENDING:
    "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-400",
  COMPLETED:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-400",
  FAILED: "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-400",
  CANCELLED:
    "bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:text-zinc-400",
};

const TX_TYPE_LABEL: Record<string, string> = {
  DEPOSIT: "واریز",
  WITHDRAW: "برداشت",
  PAYMENT: "پرداخت",
  REFUND: "بازگشت وجه",
  COMMISSION: "کمیسیون",
};

const TX_TYPE_ICON: Record<string, typeof ArrowUpRight> = {
  DEPOSIT: ArrowDownLeft,
  WITHDRAW: ArrowUpRight,
  PAYMENT: CreditCard,
  REFUND: Coins,
  COMMISSION: Receipt,
};

const dateFmt = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatDate(iso?: string | null): string {
  if (!iso) return "·";
  try {
    return dateFmt.format(new Date(iso));
  } catch {
    return "·";
  }
}

function formatMoney(value: string | null | undefined): string {
  if (value == null || value === "") return "·";
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return `${n.toLocaleString("fa-IR")} تومان`;
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const txCol = createDataTableColumnHelper<AdminWalletTransaction>();
const walletCol = createDataTableColumnHelper<AdminWalletItem>();

export default function AdminWalletPage() {
  const [tab, setTab] = useState<Tab>("transactions");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [confirm, setConfirm] = useState<ConfirmAction>(null);

  const walletsFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      search: search || undefined,
    }),
    [page, pageSize, search],
  );

  const txsFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      type: typeFilter === "ALL" ? undefined : typeFilter,
      trackingCode: search || undefined,
    }),
    [page, pageSize, statusFilter, typeFilter, search],
  );

  const walletsQ = useAdminWallets(walletsFilters, tab === "wallets");
  const txsQ = useAdminTransactions(txsFilters, tab === "transactions");

  const completeMut = useCompleteTransaction();
  const failMut = useFailTransaction();
  const approveMut = useApproveWithdraw();
  const rejectMut = useRejectWithdraw();
  const deleteMut = useDeleteTransaction();

  const isLoading = tab === "wallets" ? walletsQ.isLoading : txsQ.isLoading;
  const isFetching = tab === "wallets" ? walletsQ.isFetching : txsQ.isFetching;
  const isError = tab === "wallets" ? walletsQ.isError : txsQ.isError;
  const error = tab === "wallets" ? walletsQ.error : txsQ.error;
  const total =
    tab === "wallets"
      ? (walletsQ.data?.pagination.total ?? 0)
      : (txsQ.data?.pagination.total ?? 0);

  const wallets = walletsQ.data?.data ?? [];
  const txs = txsQ.data?.data ?? [];

  const actionBusy =
    completeMut.isPending ||
    failMut.isPending ||
    approveMut.isPending ||
    rejectMut.isPending ||
    deleteMut.isPending;

  const refetch = useCallback(() => {
    if (tab === "wallets") void walletsQ.refetch();
    else void txsQ.refetch();
  }, [tab, walletsQ, txsQ]);

  const runConfirm = useCallback(async () => {
    if (!confirm) return;
    const { kind, tx } = confirm;
    try {
      if (kind === "complete") await completeMut.mutateAsync(tx.id);
      else if (kind === "fail") await failMut.mutateAsync(tx.id);
      else if (kind === "approve") await approveMut.mutateAsync(tx.id);
      else if (kind === "reject") await rejectMut.mutateAsync(tx.id);
      else if (kind === "delete") await deleteMut.mutateAsync(tx.id);
      setConfirm(null);
    } catch {
      // toast in hooks
    }
  }, [confirm, completeMut, failMut, approveMut, rejectMut, deleteMut]);

  const txColumns = useMemo(
    () =>
      txCol.columns([
        txCol.display({
          id: "tx",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="تراکنش" />
          ),
          cell: ({ row }) => {
            const t = row.original;
            const Icon = TX_TYPE_ICON[String(t.type)] ?? Receipt;
            return (
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-muted">
                  <Icon className="size-3.5 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium">
                    {TX_TYPE_LABEL[String(t.type)] ?? t.type}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(t.createdAt)}
                  </p>
                </div>
              </div>
            );
          },
        }),
        txCol.display({
          id: "user",
          header: "کاربر",
          cell: ({ row }) => (
            <span className="text-xs">{row.original.userName ?? "·"}</span>
          ),
        }),
        txCol.display({
          id: "amount",
          header: "مبلغ",
          cell: ({ row }) => (
            <span className="text-xs font-medium tabular-nums">
              {formatMoney(row.original.amount)}
            </span>
          ),
        }),
        txCol.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => {
            const s = String(row.original.status);
            return (
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  TX_STATUS_STYLES[s] ?? "border-border",
                )}
              >
                {TX_STATUS_LABEL[s] ?? s}
              </Badge>
            );
          },
        }),
        txCol.display({
          id: "track",
          header: "پیگیری",
          cell: ({ row }) => (
            <span className="font-mono text-[11px]" dir="ltr">
              {row.original.trackingCode ?? "·"}
            </span>
          ),
        }),
        txCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const t = row.original;
            const pending = String(t.status).toUpperCase() === "PENDING";
            return (
              <div className="flex justify-end gap-0.5">
                {pending && t.isWithdraw ? (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-emerald-600"
                      disabled={actionBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirm({ kind: "approve", tx: t });
                      }}
                      aria-label="تأیید برداشت"
                    >
                      <Check className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-rose-600"
                      disabled={actionBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirm({ kind: "reject", tx: t });
                      }}
                      aria-label="رد برداشت"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </>
                ) : null}
                {pending && !t.isWithdraw ? (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-emerald-600"
                      disabled={actionBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirm({ kind: "complete", tx: t });
                      }}
                      aria-label="تکمیل"
                    >
                      <Check className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 text-rose-600"
                      disabled={actionBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirm({ kind: "fail", tx: t });
                      }}
                      aria-label="ناموفق"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </>
                ) : null}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  disabled={actionBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirm({ kind: "delete", tx: t });
                  }}
                  aria-label="حذف"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminWalletTransaction>[],
    [actionBusy],
  );

  const walletColumns = useMemo(
    () =>
      walletCol.columns([
        walletCol.display({
          id: "user",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="کاربر" />
          ),
          cell: ({ row }) => {
            const w = row.original;
            return (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {w.userName ?? "·"}
                  {w.isPlatform ? (
                    <Badge variant="secondary" className="ms-1 text-[9px]">
                      پلتفرم
                    </Badge>
                  ) : null}
                </p>
                <p
                  className="truncate text-[11px] text-muted-foreground"
                  dir="ltr"
                >
                  {w.userPhone || w.userEmail || "·"}
                </p>
              </div>
            );
          },
        }),
        walletCol.display({
          id: "balance",
          header: "موجودی",
          cell: ({ row }) => (
            <span className="text-xs font-medium tabular-nums">
              {formatMoney(row.original.balance)}
            </span>
          ),
        }),
        walletCol.display({
          id: "pending",
          header: "در انتظار",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatMoney(row.original.pendingBalance)}
            </span>
          ),
        }),
        walletCol.display({
          id: "withdraw",
          header: "قابل برداشت",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatMoney(row.original.withdrawBalance)}
            </span>
          ),
        }),
        walletCol.display({
          id: "frozen",
          header: "مسدود",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatMoney(row.original.frozenBalance)}
            </span>
          ),
        }),
        walletCol.display({
          id: "updated",
          header: "به‌روز",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.original.updatedAt)}
            </span>
          ),
        }),
      ]) as AppColumnDef<AdminWalletItem>[],
    [],
  );

  const confirmCopy: Record<
    ActionKind,
    { title: string; desc: string; danger?: boolean }
  > = {
    complete: {
      title: "تکمیل تراکنش؟",
      desc: "وضعیت تراکنش به تکمیل‌شده تغییر می‌کند.",
    },
    fail: {
      title: "ناموفق کردن تراکنش؟",
      desc: "وضعیت تراکنش به ناموفق تغییر می‌کند.",
      danger: true,
    },
    approve: {
      title: "تأیید برداشت؟",
      desc: "برداشت پس از تأیید پردازش می‌شود.",
    },
    reject: {
      title: "رد برداشت؟",
      desc: "درخواست برداشت رد می‌شود.",
      danger: true,
    },
    delete: {
      title: "حذف تراکنش؟",
      desc: "این عملیات ممکن است غیرقابل‌بازگشت باشد.",
      danger: true,
    },
  };

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Wallet className="size-5 text-primary" aria-hidden />
            کیف پول
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            تراکنش‌ها، موجودی و برداشت‌ها
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10"
          onClick={refetch}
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

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as Tab);
          setPage(1);
          setSearch("");
        }}
      >
        <TabsList className="grid w-full max-w-sm grid-cols-2">
          <TabsTrigger value="transactions">تراکنش‌ها</TabsTrigger>
          <TabsTrigger value="wallets">کیف‌ها</TabsTrigger>
        </TabsList>
      </Tabs>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            بارگذاری داده‌ها ممکن نشد. کمی بعد دوباره تلاش کنید.
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "خطای ناشناخته"}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={refetch}>
            تلاش دوباره
          </Button>
        </div>
      ) : tab === "transactions" ? (
        <DataTable
          columns={txColumns}
          data={txs}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="کد پیگیری…"
          toolbarLeft={
            <div className="flex flex-wrap gap-1.5">
              <FilterChips
                value={statusFilter}
                onChange={(v) => {
                  setStatusFilter(v);
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه وضعیت" },
                  { id: "PENDING", label: "در انتظار" },
                  { id: "COMPLETED", label: "تکمیل" },
                  { id: "FAILED", label: "ناموفق" },
                  { id: "CANCELLED", label: "لغو" },
                ]}
              />
              <FilterChips
                value={typeFilter}
                onChange={(v) => {
                  setTypeFilter(v);
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه نوع" },
                  { id: "DEPOSIT", label: "واریز" },
                  { id: "WITHDRAW", label: "برداشت" },
                  { id: "PAYMENT", label: "پرداخت" },
                  { id: "REFUND", label: "بازگشت" },
                  { id: "COMMISSION", label: "کمیسیون" },
                ]}
              />
            </div>
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} تراکنش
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
          emptyTitle="تراکنشی یافت نشد"
        />
      ) : (
        <DataTable
          columns={walletColumns}
          data={wallets}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="نام، موبایل، ایمیل…"
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} کیف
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
          emptyTitle="کیفی یافت نشد"
        />
      )}

      <AlertDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => !open && setConfirm(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm ? confirmCopy[confirm.kind].title : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm ? confirmCopy[confirm.kind].desc : ""}
              {confirm?.tx.amount ? (
                <span className="mt-1 block tabular-nums">
                  مبلغ: {formatMoney(confirm.tx.amount)}
                </span>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={actionBusy}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              className={
                confirm && confirmCopy[confirm.kind].danger
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : undefined
              }
              disabled={actionBusy}
              onClick={(e) => {
                e.preventDefault();
                void runConfirm();
              }}
            >
              {actionBusy ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              تأیید
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
