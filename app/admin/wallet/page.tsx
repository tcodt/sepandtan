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
  Loader2,
  Wallet,
  RefreshCw,
  Check,
  X,
  Search,
  AlertTriangle,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Receipt,
  Inbox,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Filter,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/lib/api/client";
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

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const SEARCH_DEBOUNCE_MS = 350;
const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

type Tab = "transactions" | "wallets";

type ActionKind = "complete" | "fail" | "approve" | "reject" | "delete";

type ConfirmAction = {
  kind: ActionKind;
  tx: AdminWalletTransaction;
} | null;

const TX_STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  COMPLETED: "تکمیل‌شده",
  FAILED: "ناموفق",
  CANCELLED: "لغو‌شده",
};

const TX_STATUS_STYLES: Record<string, string> = {
  PENDING:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  COMPLETED:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  FAILED: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25",
  CANCELLED:
    "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
};

const TX_TYPE_LABEL: Record<string, string> = {
  DEPOSIT: "واریز",
  WITHDRAW: "برداشت",
  PAYMENT: "پرداخت",
  REFUND: "بازگشت وجه",
  COMMISSION: "کمیسیون",
};

const TX_TYPE_STYLES: Record<string, string> = {
  DEPOSIT:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  WITHDRAW:
    "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25",
  PAYMENT: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/25",
  REFUND:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  COMMISSION:
    "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25",
};

const TX_TYPE_ICON: Record<string, typeof ArrowUpRight> = {
  DEPOSIT: ArrowDownLeft,
  WITHDRAW: ArrowUpRight,
  PAYMENT: CreditCard,
  REFUND: Coins,
  COMMISSION: Receipt,
};

const STATUS_FILTERS = [
  { id: "ALL", label: "همه" },
  { id: "PENDING", label: "در انتظار" },
  { id: "COMPLETED", label: "تکمیل‌شده" },
  { id: "FAILED", label: "ناموفق" },
  { id: "CANCELLED", label: "لغو‌شده" },
] as const;

const TYPE_FILTERS = [
  { id: "ALL", label: "همه انواع" },
  { id: "DEPOSIT", label: "واریز" },
  { id: "WITHDRAW", label: "برداشت" },
  { id: "PAYMENT", label: "پرداخت" },
  { id: "REFUND", label: "بازگشت وجه" },
  { id: "COMMISSION", label: "کمیسیون" },
] as const;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const dateFormatter = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatDate(iso: string | undefined): string {
  if (!iso) return "—";
  try {
    return dateFormatter.format(new Date(iso));
  } catch {
    return "—";
  }
}

function formatMoney(v: string): string {
  const s = (v ?? "").trim();
  if (!s) return "۰";
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const negative = s.startsWith("-");
    const [intPart, frac] = (negative ? s.slice(1) : s).split(".");
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const localized = grouped.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]!);
    const fracLoc = frac
      ? "." + frac.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]!)
      : "";
    return (negative ? "-" : "") + localized + fracLoc;
  }
  return s;
}

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/* -------------------------------------------------------------------------- */
/* Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function StatPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "default" | "warn" | "ok";
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/50 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p
        className={cn(
          "text-sm font-bold tabular-nums",
          tone === "warn" && "text-amber-600 dark:text-amber-400",
          tone === "ok" && "text-emerald-600 dark:text-emerald-400",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function FriendlyErrorPanel({
  error,
  onRetry,
  isRetrying,
}: {
  error: unknown;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  const message = getErrorMessage(error, "بارگذاری داده‌ها ناموفق بود");

  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle
            className="h-5 w-5 text-destructive"
            aria-hidden="true"
          />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            دریافت اطلاعات ناموفق بود
          </p>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
            {message}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? (
            <Loader2
              className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : (
            <RefreshCw className="me-2 h-4 w-4" aria-hidden="true" />
          )}
          تلاش دوباره
        </Button>
      </CardContent>
    </Card>
  );
}

function TxRow({
  tx,
  busyKind,
  onAction,
}: {
  tx: AdminWalletTransaction;
  /** If this row has an in-flight action, which one — null if idle. */
  busyKind: ActionKind | null;
  onAction: (kind: ActionKind) => void;
}) {
  const type = (tx.type || "PAYMENT").toUpperCase();
  const status = (tx.status || "PENDING").toUpperCase();
  const Icon = TX_TYPE_ICON[type] ?? Receipt;
  const canModerate = status === "PENDING";
  const busy = busyKind !== null;

  return (
    <Card className="border-border/60 transition-colors duration-150">
      <CardContent className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              TX_TYPE_STYLES[type]
                .replace("border-", "bg-")
                .replace(/\/25$/, "/10"),
            )}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className={cn("text-[10px]", TX_TYPE_STYLES[type])}
              >
                {TX_TYPE_LABEL[type] ?? type}
              </Badge>
              <Badge
                variant="outline"
                className={cn("text-[10px]", TX_STATUS_STYLES[status])}
              >
                {TX_STATUS_LABEL[status] ?? status}
              </Badge>
            </div>
            <p className="truncate text-sm font-medium text-foreground">
              {tx.userName ?? tx.userId ?? "کاربر ناشناس"}
            </p>
            <p className="text-[11px] tabular-nums text-muted-foreground">
              {formatDate(tx.createdAt)}
              {tx.trackingCode ? (
                <>
                  {" · کد: "}
                  <span dir="ltr" className="font-mono">
                    {tx.trackingCode}
                  </span>
                </>
              ) : null}
            </p>
            {tx.description ? (
              <p className="line-clamp-2 text-[11px] text-muted-foreground">
                {tx.description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2 sm:min-w-44">
          <p className="text-base font-bold tabular-nums text-foreground">
            {formatMoney(tx.amount)}
            <span className="ms-1 text-[10px] font-normal text-muted-foreground">
              تومان
            </span>
          </p>
          <div className="flex flex-wrap justify-end gap-1.5">
            {canModerate && tx.isWithdraw ? (
              <>
                <Button
                  size="sm"
                  className="h-8 gap-1.5"
                  disabled={busy}
                  onClick={() => onAction("approve")}
                  aria-label="تأیید برداشت"
                >
                  {busyKind === "approve" ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  تأیید
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={busy}
                  onClick={() => onAction("reject")}
                  aria-label="رد برداشت"
                >
                  {busyKind === "reject" ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  رد
                </Button>
              </>
            ) : null}
            {canModerate && !tx.isWithdraw ? (
              <>
                <Button
                  size="sm"
                  className="h-8 gap-1.5"
                  disabled={busy}
                  onClick={() => onAction("complete")}
                  aria-label="تکمیل تراکنش"
                >
                  {busyKind === "complete" ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  تکمیل
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5"
                  disabled={busy}
                  onClick={() => onAction("fail")}
                  aria-label="علامت‌گذاری ناموفق"
                >
                  {busyKind === "fail" ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  ناموفق
                </Button>
              </>
            ) : null}
            <Button
              size="icon"
              variant="ghost"
              className={cn(
                "h-8 w-8 text-muted-foreground transition-colors",
                "hover:bg-destructive/10 hover:text-destructive",
                "focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2",
              )}
              disabled={busy}
              onClick={() => onAction("delete")}
              aria-label="حذف تراکنش"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function WalletRow({ w }: { w: AdminWalletItem }) {
  return (
    <Card className="border-border/60">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className="truncate font-semibold text-foreground">
                {w.userName ?? w.userId}
              </span>
              {w.isPlatform ? (
                <Badge variant="secondary" className="text-[10px]">
                  پلتفرم
                </Badge>
              ) : null}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {[w.userPhone, w.userEmail].filter(Boolean).join(" · ") ||
                w.userId}
            </p>
          </div>
          <p className="shrink-0 text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatMoney(w.balance)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatPill label="موجودی" value={formatMoney(w.balance)} tone="ok" />
          <StatPill
            label="در انتظار"
            value={formatMoney(w.pendingBalance)}
            tone="warn"
          />
          <StatPill
            label="قابل برداشت"
            value={formatMoney(w.withdrawBalance)}
          />
          <StatPill label="مسدود" value={formatMoney(w.frozenBalance)} />
        </div>
      </CardContent>
    </Card>
  );
}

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

function EmptyState({
  variant,
  onClear,
}: {
  variant: "tx-no-data" | "tx-filtered" | "wallet-no-data" | "wallet-filtered";
  onClear: () => void;
}) {
  const isFiltered = variant === "tx-filtered" || variant === "wallet-filtered";
  const isWallet = variant.startsWith("wallet");
  const label = isWallet ? "کیف پول" : "تراکنش";

  return (
    <Card className="border-dashed bg-muted/20 shadow-none">
      <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background ring-1 ring-border">
          {isFiltered ? (
            <Filter
              className="h-5 w-5 text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <Inbox
              className="h-5 w-5 text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            {isFiltered
              ? `${label}ی با این فیلترها یافت نشد`
              : `هنوز ${label}ی ثبت نشده است`}
          </p>
          <p className="max-w-xs text-xs text-muted-foreground">
            {isFiltered
              ? "می‌توانید فیلترها یا عبارت جستجو را تغییر دهید."
              : isWallet
                ? "پس از فعالیت کاربران، کیف پول‌ها اینجا نمایش داده می‌شوند."
                : "پس از ثبت اولین تراکنش، اینجا نمایش داده می‌شود."}
          </p>
        </div>
        {isFiltered && (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={onClear}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            پاک کردن فیلترها
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminWalletPage() {
  const [tab, setTab] = useState<Tab>("transactions");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const [confirm, setConfirm] = useState<ConfirmAction>(null);
  const [pendingRow, setPendingRow] = useState<{
    id: string;
    kind: ActionKind;
  } | null>(null);

  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [tab, statusFilter, typeFilter, search, limit]);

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

  const walletsFilters = useMemo(
    () => ({
      page,
      limit,
      order: "desc" as const,
      search: tab === "wallets" ? search : undefined,
    }),
    [page, limit, search, tab],
  );

  const txsFilters = useMemo(
    () => ({
      page,
      limit,
      order: "desc" as const,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      type: typeFilter === "ALL" ? undefined : typeFilter,
      trackingCode:
        tab === "transactions" && search.trim() ? search.trim() : undefined,
    }),
    [page, limit, statusFilter, typeFilter, search, tab],
  );

  const walletsQ = useAdminWallets(walletsFilters);
  const txsQ = useAdminTransactions(txsFilters);

  const completeMut = useCompleteTransaction();
  const failMut = useFailTransaction();
  const approveMut = useApproveWithdraw();
  const rejectMut = useRejectWithdraw();
  const deleteMut = useDeleteTransaction();

  const activeQ = tab === "wallets" ? walletsQ : txsQ;
  const isLoading = activeQ.isLoading;
  const isFetching = activeQ.isFetching;
  const error = activeQ.error;
  const pagination = activeQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? 0;

  const refetch = useCallback(() => {
    if (tab === "wallets") void walletsQ.refetch();
    else void txsQ.refetch();
  }, [tab, walletsQ, txsQ]);

  const hasFilter =
    (tab === "transactions" &&
      (statusFilter !== "ALL" || typeFilter !== "ALL" || !!search)) ||
    (tab === "wallets" && !!search);

  const clearAllFilters = useCallback(() => {
    setStatusFilter("ALL");
    setTypeFilter("ALL");
    setSearchInput("");
    setPage(1);
  }, []);

  const runConfirm = async () => {
    if (!confirm) return;
    const { kind, tx } = confirm;
    setPendingRow({ id: tx.id, kind });
    try {
      if (kind === "complete") await completeMut.mutateAsync(tx.id);
      else if (kind === "fail") await failMut.mutateAsync(tx.id);
      else if (kind === "approve") await approveMut.mutateAsync(tx.id);
      else if (kind === "reject") await rejectMut.mutateAsync(tx.id);
      else if (kind === "delete") await deleteMut.mutateAsync(tx.id);
      setConfirm(null);
    } catch {
      /* toast in hooks */
    } finally {
      setPendingRow(null);
    }
  };

  const confirmCopy = useMemo(() => {
    if (!confirm) return { title: "", desc: "", destructive: false };
    const amount = formatMoney(confirm.tx.amount);
    switch (confirm.kind) {
      case "complete":
        return {
          title: "تکمیل تراکنش",
          desc: `تراکنش به مبلغ ${amount} تومان تکمیل شود؟`,
          destructive: false,
        };
      case "fail":
        return {
          title: "علامت‌گذاری ناموفق",
          desc: `تراکنش به مبلغ ${amount} تومان ناموفق علامت‌گذاری شود؟`,
          destructive: false,
        };
      case "approve":
        return {
          title: "تأیید برداشت",
          desc: `درخواست برداشت ${amount} تومان تأیید شود؟`,
          destructive: false,
        };
      case "reject":
        return {
          title: "رد برداشت",
          desc: `درخواست برداشت ${amount} تومان رد شود؟`,
          destructive: true,
        };
      case "delete":
        return {
          title: "حذف دائمی تراکنش",
          desc: "این عمل قابل بازگشت نیست. مطمئن شوید که می‌خواهید این تراکنش را حذف کنید.",
          destructive: true,
        };
    }
  }, [confirm]);

  const isAnyMutationPending =
    completeMut.isPending ||
    failMut.isPending ||
    approveMut.isPending ||
    rejectMut.isPending ||
    deleteMut.isPending;

  const searchPlaceholder =
    tab === "wallets" ? "جست‌وجوی نام، تلفن یا ایمیل…" : "کد پیگیری تراکنش…";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-5 px-4 py-4 sm:px-6 sm:py-6"
    >
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              کیف پول
            </h1>
            <p className="text-xs text-muted-foreground">
              مدیریت تراکنش‌ها و موجودی کاربران
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 self-start sm:self-auto"
          onClick={refetch}
          disabled={isFetching}
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5 motion-reduce:animate-none",
              isFetching && "animate-spin",
            )}
            aria-hidden="true"
          />
          {isFetching ? "در حال بروزرسانی…" : "بروزرسانی"}
        </Button>
      </header>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="بخش‌های کیف پول"
        className="flex gap-1 rounded-xl border border-border bg-muted/30 p-1"
      >
        {(
          [
            { id: "transactions" as const, label: "تراکنش‌ها" },
            { id: "wallets" as const, label: "کیف پول‌ها" },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Search + page size */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute inset-y-0 inset-s-3 my-auto h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor={searchId} className="sr-only">
            {searchPlaceholder}
          </label>
          <Input
            id={searchId}
            ref={searchRef}
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 ps-10 pe-16"
          />
          <div className="absolute inset-y-0 inset-e-2 my-auto flex items-center gap-1">
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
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
        <Select
          value={String(limit)}
          onValueChange={(v) => setLimit(Number(v) || DEFAULT_PAGE_SIZE)}
        >
          <SelectTrigger
            className="h-10 w-32"
            aria-label="تعداد ردیف در هر صفحه"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent dir="rtl">
            {PAGE_SIZE_OPTIONS.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n.toLocaleString("fa-IR")} ردیف
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Transaction filters */}
      {tab === "transactions" ? (
        <div className="space-y-2">
          <div
            role="group"
            aria-label="فیلتر وضعیت"
            className="flex gap-1.5 overflow-x-auto pb-1"
          >
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                aria-pressed={statusFilter === f.id}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  statusFilter === f.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label="فیلتر نوع"
            className="flex gap-1.5 overflow-x-auto pb-1"
          >
            {TYPE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                aria-pressed={typeFilter === f.id}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  typeFilter === f.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Active filter chips */}
      {hasFilter && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">فیلترها:</span>
          {tab === "transactions" && statusFilter !== "ALL" && (
            <ActiveFilterChip
              label={`وضعیت: ${TX_STATUS_LABEL[statusFilter] ?? statusFilter}`}
              onClear={() => {
                setStatusFilter("ALL");
                setPage(1);
              }}
            />
          )}
          {tab === "transactions" && typeFilter !== "ALL" && (
            <ActiveFilterChip
              label={`نوع: ${TX_TYPE_LABEL[typeFilter] ?? typeFilter}`}
              onClear={() => {
                setTypeFilter("ALL");
                setPage(1);
              }}
            />
          )}
          {search && (
            <ActiveFilterChip
              label={`جستجو: ${search}`}
              onClear={() => {
                setSearchInput("");
                setPage(1);
              }}
            />
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="ms-1 text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            پاک کردن همه
          </button>
        </div>
      )}

      {/* Result count */}
      <p
        className="text-xs text-muted-foreground"
        aria-live="polite"
        aria-atomic="true"
      >
        {isLoading
          ? "در حال بارگذاری…"
          : error
            ? "—"
            : total === 0
              ? "بدون نتیجه"
              : `${total.toLocaleString("fa-IR")} ${
                  tab === "wallets" ? "کیف پول" : "تراکنش"
                }`}
      </p>

      {/* Body */}
      <section
        aria-busy={isLoading || isFetching}
        aria-label={tab === "wallets" ? "لیست کیف پول‌ها" : "لیست تراکنش‌ها"}
      >
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="border-border/60">
                <CardContent className="p-3.5">
                  <div className="flex items-start gap-3">
                    <Skeleton className="h-10 w-10 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-24 rounded-full" />
                      <Skeleton className="h-3 w-40" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-4 w-20" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <FriendlyErrorPanel
            error={error}
            onRetry={refetch}
            isRetrying={isFetching}
          />
        ) : tab === "transactions" ? (
          (txsQ.data?.data.length ?? 0) === 0 ? (
            <EmptyState
              variant={hasFilter ? "tx-filtered" : "tx-no-data"}
              onClear={clearAllFilters}
            />
          ) : (
            <div className="space-y-2">
              {txsQ.data!.data.map((tx) => (
                <TxRow
                  key={tx.id}
                  tx={tx}
                  busyKind={pendingRow?.id === tx.id ? pendingRow.kind : null}
                  onAction={(kind) => setConfirm({ kind, tx })}
                />
              ))}
            </div>
          )
        ) : (walletsQ.data?.data.length ?? 0) === 0 ? (
          <EmptyState
            variant={hasFilter ? "wallet-filtered" : "wallet-no-data"}
            onClear={clearAllFilters}
          />
        ) : (
          <div className="space-y-2">
            {walletsQ.data!.data.map((w) => (
              <WalletRow key={w.id} w={w} />
            ))}
          </div>
        )}
      </section>

      {/* Pagination */}
      {!isLoading && !error && totalPages > 1 && (
        <nav
          aria-label="صفحه‌بندی"
          className="flex items-center justify-center gap-2 pt-2"
        >
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            disabled={page <= 1 || isFetching}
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
            {page.toLocaleString("fa-IR")} /{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            disabled={page >= totalPages || isFetching}
            onClick={() => setPage((p) => p + 1)}
            aria-label="صفحه بعد"
          >
            بعدی
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        </nav>
      )}

      {/* Confirm dialog */}
      <AlertDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => {
          if (!open && !isAnyMutationPending) setConfirm(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full",
                  confirmCopy.destructive
                    ? "bg-destructive/10 text-destructive"
                    : "bg-primary/10 text-primary",
                )}
              >
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              {confirmCopy.title}
            </AlertDialogTitle>
            <AlertDialogDescription className="pt-2">
              {confirmCopy.desc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={isAnyMutationPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isAnyMutationPending}
              onClick={(e) => {
                e.preventDefault();
                void runConfirm();
              }}
              className={cn(
                confirmCopy.destructive &&
                  "bg-destructive text-destructive-foreground hover:bg-destructive/90",
              )}
            >
              {isAnyMutationPending ? (
                <Loader2
                  className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              تأیید
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
