"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  RefreshCw,
  AlertTriangle,
  Package,
  Pencil,
  Clock,
  CheckCircle2,
  Cog,
  Truck,
  PackageCheck,
  XCircle,
  RotateCcw,
  CreditCard,
  Wallet,
  Banknote,
  Globe2,
  Receipt,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminCheckouts,
  useAdminStoreOrders,
  useUpdateAdminStoreOrder,
} from "@/features/admin/orders/hooks/use-admin-orders";
import type {
  AdminCheckoutItem,
  AdminStoreOrderItem,
  OrderPaymentStatus,
  PaymentMethod,
  StoreOrderStatus,
} from "@/features/admin/orders/types";

const PAGE_SIZE = 20;

type OrderStatusTone =
  | "amber"
  | "sky"
  | "violet"
  | "blue"
  | "emerald"
  | "rose"
  | "zinc";

const ORDER_STATUS_META: Record<
  StoreOrderStatus,
  {
    label: string;
    tone: OrderStatusTone;
    Icon: React.ComponentType<{ className?: string }>;
    isTerminal: boolean;
  }
> = {
  PENDING: {
    label: "در انتظار",
    tone: "amber",
    Icon: Clock,
    isTerminal: false,
  },
  CONFIRMED: {
    label: "تأیید شده",
    tone: "sky",
    Icon: CheckCircle2,
    isTerminal: false,
  },
  PROCESSING: {
    label: "آماده‌سازی",
    tone: "violet",
    Icon: Cog,
    isTerminal: false,
  },
  SHIPPED: { label: "ارسال‌شده", tone: "blue", Icon: Truck, isTerminal: false },
  DELIVERED: {
    label: "تحویل‌شده",
    tone: "emerald",
    Icon: PackageCheck,
    isTerminal: true,
  },
  CANCELLED: {
    label: "لغو شده",
    tone: "rose",
    Icon: XCircle,
    isTerminal: true,
  },
  RETURNED: {
    label: "مرجوعی",
    tone: "zinc",
    Icon: RotateCcw,
    isTerminal: true,
  },
};

const PAYMENT_STATUS_META: Record<
  OrderPaymentStatus,
  { label: string; tone: OrderStatusTone }
> = {
  PENDING: { label: "در انتظار پرداخت", tone: "amber" },
  PAID: { label: "پرداخت‌شده", tone: "emerald" },
  REFUNDED: { label: "بازگشت وجه", tone: "sky" },
  FAILED: { label: "ناموفق", tone: "rose" },
};

const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  CARD: { label: "کارت بانکی", Icon: CreditCard },
  WALLET: { label: "کیف پول", Icon: Wallet },
  COD: { label: "پرداخت در محل", Icon: Banknote },
  ZARINPAL: { label: "زرین‌پال", Icon: Globe2 },
};

const TONE_CLASS: Record<OrderStatusTone, string> = {
  amber:
    "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300",
  sky: "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-300",
  violet:
    "bg-violet-500/10 text-violet-700 border-violet-500/25 dark:text-violet-300",
  blue: "bg-blue-500/10 text-blue-700 border-blue-500/25 dark:text-blue-300",
  emerald:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300",
  rose: "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300",
  zinc: "bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:text-zinc-300",
};

const ALL_ORDER_STATUSES: StoreOrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const dateFmt = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return dateFmt.format(new Date(iso));
  } catch {
    return "—";
  }
}

function formatMoney(value: string | null | undefined): string {
  if (!value) return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return `${n.toLocaleString("fa-IR")} تومان`;
}

function StatusBadge({ status }: { status: StoreOrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <Badge
      variant="outline"
      className={cn("gap-1 text-[10px] font-medium", TONE_CLASS[meta.tone])}
    >
      <Icon className="size-3" aria-hidden />
      {meta.label}
    </Badge>
  );
}

function PaymentBadge({ status }: { status: OrderPaymentStatus | null }) {
  if (!status) return <span className="text-xs text-muted-foreground">—</span>;
  const meta = PAYMENT_STATUS_META[status];
  return (
    <Badge
      variant="outline"
      className={cn("text-[10px] font-medium", TONE_CLASS[meta.tone])}
    >
      {meta.label}
    </Badge>
  );
}

const orderCol = createDataTableColumnHelper<AdminStoreOrderItem>();
const checkoutCol = createDataTableColumnHelper<AdminCheckoutItem>();

export default function AdminOrdersPage() {
  const [tab, setTab] = useState<"orders" | "checkouts">("orders");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [status, setStatus] = useState<StoreOrderStatus | "ALL">("ALL");
  const [paymentStatus, setPaymentStatus] = useState<
    OrderPaymentStatus | "ALL"
  >("ALL");
  const [search, setSearch] = useState("");

  const [editTarget, setEditTarget] = useState<AdminStoreOrderItem | null>(
    null,
  );
  const [editStatus, setEditStatus] = useState<StoreOrderStatus>("PENDING");

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      status,
      paymentStatus,
      ...(search
        ? tab === "orders"
          ? { orderNumber: search }
          : { checkoutNumber: search }
        : {}),
    }),
    [page, pageSize, status, paymentStatus, search, tab],
  );

  const storeOrdersQuery = useAdminStoreOrders(filters);
  const checkoutsQuery = useAdminCheckouts(filters);
  const updateMutation = useUpdateAdminStoreOrder();

  const storeOrders = storeOrdersQuery.data?.data ?? [];
  const checkouts = checkoutsQuery.data?.data ?? [];
  const total =
    tab === "orders"
      ? (storeOrdersQuery.data?.pagination.total ?? 0)
      : (checkoutsQuery.data?.pagination.total ?? 0);

  const isLoading =
    tab === "orders" ? storeOrdersQuery.isLoading : checkoutsQuery.isLoading;
  const isFetching =
    tab === "orders" ? storeOrdersQuery.isFetching : checkoutsQuery.isFetching;
  const isError =
    tab === "orders" ? storeOrdersQuery.isError : checkoutsQuery.isError;
  const error =
    tab === "orders" ? storeOrdersQuery.error : checkoutsQuery.error;

  const refetch = () => {
    void storeOrdersQuery.refetch();
    void checkoutsQuery.refetch();
  };

  const openEdit = useCallback((item: AdminStoreOrderItem) => {
    setEditTarget(item);
    setEditStatus(item.status);
  }, []);

  const submitEdit = useCallback(async () => {
    if (!editTarget) return;
    try {
      await updateMutation.mutateAsync({
        id: editTarget.id,
        payload: { status: editStatus },
      });
      setEditTarget(null);
    } catch {
      // toast in hook
    }
  }, [editTarget, editStatus, updateMutation]);

  const orderColumns = useMemo(
    () =>
      orderCol.columns([
        orderCol.display({
          id: "order",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="سفارش" />
          ),
          cell: ({ row }) => {
            const o = row.original;
            return (
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium" dir="ltr">
                  {o.orderNumber ?? o.id.slice(0, 8)}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {formatDate(o.createdAt)}
                </p>
              </div>
            );
          },
        }),
        orderCol.display({
          id: "customer",
          header: "مشتری / فروشگاه",
          cell: ({ row }) => {
            const o = row.original;
            return (
              <div className="min-w-0 text-xs">
                <p className="truncate font-medium">{o.userName ?? "—"}</p>
                <p className="truncate text-muted-foreground">
                  {o.storeName ?? "—"}
                </p>
              </div>
            );
          },
        }),
        orderCol.accessor("status", {
          header: "وضعیت",
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
        }),
        orderCol.display({
          id: "payment",
          header: "پرداخت",
          cell: ({ row }) => (
            <PaymentBadge status={row.original.paymentStatus} />
          ),
        }),
        orderCol.display({
          id: "total",
          header: "مبلغ",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums">
              {formatMoney(row.original.totalPrice)}
            </span>
          ),
        }),
        orderCol.display({
          id: "tracking",
          header: "پیگیری",
          cell: ({ row }) => (
            <span className="font-mono text-[11px]" dir="ltr">
              {row.original.trackingCode ?? "—"}
            </span>
          ),
        }),
        orderCol.display({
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
              aria-label="ویرایش وضعیت"
            >
              <Pencil className="size-3.5" />
            </Button>
          ),
        }),
      ]) as AppColumnDef<AdminStoreOrderItem>[],
    [openEdit],
  );

  const checkoutColumns = useMemo(
    () =>
      checkoutCol.columns([
        checkoutCol.display({
          id: "checkout",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="تسویه" />
          ),
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium" dir="ltr">
                  {c.checkoutNumber ?? c.id.slice(0, 8)}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {formatDate(c.createdAt)}
                </p>
              </div>
            );
          },
        }),
        checkoutCol.display({
          id: "user",
          header: "کاربر",
          cell: ({ row }) => (
            <span className="text-sm">{row.original.userName ?? "—"}</span>
          ),
        }),
        checkoutCol.display({
          id: "payStatus",
          header: "وضعیت پرداخت",
          cell: ({ row }) => (
            <PaymentBadge status={row.original.paymentStatus} />
          ),
        }),
        checkoutCol.display({
          id: "method",
          header: "روش",
          cell: ({ row }) => {
            const m = row.original.paymentMethod;
            if (!m)
              return <span className="text-xs text-muted-foreground">—</span>;
            const meta = PAYMENT_METHOD_META[m];
            const Icon = meta.Icon;
            return (
              <span className="inline-flex items-center gap-1 text-xs">
                <Icon className="size-3.5 text-muted-foreground" />
                {meta.label}
              </span>
            );
          },
        }),
        checkoutCol.display({
          id: "total",
          header: "مبلغ",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums">
              {formatMoney(row.original.totalPrice)}
            </span>
          ),
        }),
        checkoutCol.display({
          id: "ref",
          header: "پیگیری پرداخت",
          cell: ({ row }) => (
            <span className="font-mono text-[11px]" dir="ltr">
              {row.original.paymentRef ?? "—"}
            </span>
          ),
        }),
      ]) as AppColumnDef<AdminCheckoutItem>[],
    [],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Package className="size-5 text-primary" aria-hidden />
            سفارش‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت سفارش فروشگاه و تسویه‌حساب‌ها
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
          setTab(v as "orders" | "checkouts");
          setPage(1);
          setSearch("");
        }}
      >
        <TabsList className="grid w-full max-w-sm grid-cols-2">
          <TabsTrigger value="orders" className="gap-1.5">
            <Package className="size-3.5" />
            سفارش‌ها
            {typeof storeOrdersQuery.data?.pagination.total === "number" ? (
              <span className="tabular-nums text-[10px] opacity-70">
                (
                {storeOrdersQuery.data.pagination.total.toLocaleString("fa-IR")}
                )
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="checkouts" className="gap-1.5">
            <Receipt className="size-3.5" />
            تسویه
            {typeof checkoutsQuery.data?.pagination.total === "number" ? (
              <span className="tabular-nums text-[10px] opacity-70">
                ({checkoutsQuery.data.pagination.total.toLocaleString("fa-IR")})
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت اطلاعات ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "خطای ناشناخته"}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={refetch}>
            تلاش دوباره
          </Button>
        </div>
      ) : tab === "orders" ? (
        <DataTable
          columns={orderColumns}
          data={storeOrders}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="شماره سفارش…"
          toolbarLeft={
            <div className="flex flex-wrap gap-1.5">
              <FilterChips
                value={status}
                onChange={(v) => {
                  setStatus(v as StoreOrderStatus | "ALL");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه وضعیت" },
                  ...ALL_ORDER_STATUSES.map((s) => ({
                    id: s,
                    label: ORDER_STATUS_META[s].label,
                  })),
                ]}
              />
              <FilterChips
                value={paymentStatus}
                onChange={(v) => {
                  setPaymentStatus(v as OrderPaymentStatus | "ALL");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه پرداخت" },
                  { id: "PENDING", label: "در انتظار" },
                  { id: "PAID", label: "پرداخت‌شده" },
                  { id: "REFUNDED", label: "بازگشت" },
                  { id: "FAILED", label: "ناموفق" },
                ]}
              />
            </div>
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
          emptyTitle="سفارشی یافت نشد"
          onRowClick={(row) => openEdit(row.original)}
        />
      ) : (
        <DataTable
          columns={checkoutColumns}
          data={checkouts}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="شماره تسویه…"
          toolbarLeft={
            <FilterChips
              value={paymentStatus}
              onChange={(v) => {
                setPaymentStatus(v as OrderPaymentStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه پرداخت" },
                { id: "PENDING", label: "در انتظار" },
                { id: "PAID", label: "پرداخت‌شده" },
                { id: "REFUNDED", label: "بازگشت" },
                { id: "FAILED", label: "ناموفق" },
              ]}
            />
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
          emptyTitle="تسویه‌ای یافت نشد"
        />
      )}

      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => !open && setEditTarget(null)}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>تغییر وضعیت سفارش</DialogTitle>
            <DialogDescription>
              {editTarget?.orderNumber
                ? `سفارش ${editTarget.orderNumber}`
                : "وضعیت سفارش را به‌روز کنید."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label>وضعیت</Label>
            <Select
              value={editStatus}
              onValueChange={(v) => setEditStatus(v as StoreOrderStatus)}
            >
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent dir="rtl">
                {ALL_ORDER_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {ORDER_STATUS_META[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              disabled={updateMutation.isPending}
              onClick={() => setEditTarget(null)}
            >
              انصراف
            </Button>
            <Button
              type="button"
              className="w-full sm:w-auto"
              disabled={updateMutation.isPending}
              onClick={() => void submitEdit()}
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
