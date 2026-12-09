"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Trash2,
  Pencil,
  TicketPercent,
  AlertTriangle,
  Percent,
  Banknote,
} from "lucide-react";

import { DiscountFormDialog } from "@/components/admin/discounts/discount-form-dialog";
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
import {
  useAdminDiscounts,
  useCreateDiscount,
  useDeleteDiscount,
  useToggleDiscount,
  useUpdateDiscount,
} from "@/features/admin/discounts/hooks/use-admin-discounts";
import type {
  AdminDiscount,
  AdminDiscountsFilters,
  UpsertDiscountInput,
} from "@/features/admin/discounts/types";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const TYPE_FA: Record<string, string> = {
  PERCENTAGE: "درصدی",
  FIXED: "مبلغ ثابت",
};

const STATUS_FA: Record<string, string> = {
  PLATFORM: "پلتفرم",
  STORE: "فروشگاه",
  COMMISSION: "کمیسیون",
  PRODUCT: "محصول",
  COACH: "مربی",
  PLAN: "برنامه",
  ALL: "همه حوزه‌ها",
};

const STATUS_FILTERS = [
  "ALL",
  "PLATFORM",
  "STORE",
  "PRODUCT",
  "COACH",
  "PLAN",
  "COMMISSION",
] as const;

const dateFmt = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium",
});

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return dateFmt.format(new Date(iso));
  } catch {
    return "—";
  }
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function formatValue(d: AdminDiscount): string {
  const n = Number(d.value);
  if (!Number.isFinite(n)) return d.value;
  if (String(d.type).toUpperCase() === "PERCENTAGE") {
    return `${fa(n)}٪`;
  }
  return `${fa(n)} تومان`;
}

const col = createDataTableColumnHelper<AdminDiscount>();

export default function AdminDiscountsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("ALL");
  const [activeFilter, setActiveFilter] = useState<"ALL" | "true" | "false">(
    "ALL",
  );
  const [typeFilter, setTypeFilter] = useState<"ALL" | "PERCENTAGE" | "FIXED">(
    "ALL",
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDiscount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminDiscount | null>(null);

  const filters: AdminDiscountsFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc",
      code: code || undefined,
      status: status === "ALL" ? undefined : status,
      isActive:
        activeFilter === "ALL" ? "ALL" : activeFilter === "true" ? true : false,
      type: typeFilter === "ALL" ? "ALL" : typeFilter,
    }),
    [page, pageSize, code, status, activeFilter, typeFilter],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminDiscounts(filters);
  const createMutation = useCreateDiscount();
  const updateMutation = useUpdateDiscount();
  const deleteMutation = useDeleteDiscount();
  const toggleMutation = useToggleDiscount();

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;
  const formPending = createMutation.isPending || updateMutation.isPending;

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((d: AdminDiscount) => {
    setEditing(d);
    setFormOpen(true);
  }, []);

  const handleUpsert = useCallback(
    async (input: UpsertDiscountInput) => {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, input });
      } else {
        await createMutation.mutateAsync(input);
      }
      setFormOpen(false);
      setEditing(null);
    },
    [editing, createMutation, updateMutation],
  );

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "code",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="کد" />
          ),
          cell: ({ row }) => {
            const d = row.original;
            return (
              <div className="min-w-0">
                <p className="font-mono text-sm font-semibold" dir="ltr">
                  {d.code}
                </p>
                {d.description ? (
                  <p className="truncate text-[11px] text-muted-foreground">
                    {d.description}
                  </p>
                ) : null}
              </div>
            );
          },
        }),
        col.display({
          id: "type",
          header: "نوع",
          cell: ({ row }) => {
            const d = row.original;
            const isPct = String(d.type).toUpperCase() === "PERCENTAGE";
            return (
              <div className="flex items-center gap-1.5 text-xs">
                {isPct ? (
                  <Percent className="size-3.5 text-muted-foreground" />
                ) : (
                  <Banknote className="size-3.5 text-muted-foreground" />
                )}
                <span>{TYPE_FA[String(d.type)] ?? d.type}</span>
                <span className="tabular-nums font-medium">
                  {formatValue(d)}
                </span>
              </div>
            );
          },
        }),
        col.display({
          id: "scope",
          header: "حوزه",
          cell: ({ row }) => (
            <Badge variant="outline" className="text-[10px]">
              {STATUS_FA[String(row.original.status)] ?? row.original.status}
            </Badge>
          ),
        }),
        col.display({
          id: "usage",
          header: "مصرف",
          cell: ({ row }) => {
            const d = row.original;
            return (
              <span className="text-xs tabular-nums text-muted-foreground">
                {fa(d.usedCount)} / {fa(d.usageLimit || 0)}
              </span>
            );
          },
        }),
        col.display({
          id: "window",
          header: "بازه",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.original.startsAt)} –{" "}
              {formatDate(row.original.endsAt)}
            </span>
          ),
        }),
        col.display({
          id: "active",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge
              variant="outline"
              className={cn(
                "text-[10px]",
                row.original.isActive
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-zinc-500/25 bg-zinc-500/10 text-zinc-600",
              )}
            >
              {row.original.isActive ? "فعال" : "غیرفعال"}
            </Badge>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const d = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(d);
                  }}
                  aria-label="ویرایش"
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  disabled={toggleMutation.isPending}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMutation.mutate(d.id);
                  }}
                  aria-label={d.isActive ? "غیرفعال" : "فعال"}
                >
                  <Power
                    className={cn(
                      "size-3.5",
                      d.isActive ? "text-emerald-600" : "text-muted-foreground",
                    )}
                  />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(d);
                  }}
                  aria-label="حذف"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminDiscount>[],
    [openEdit, toggleMutation],
  );

  const hasFilters =
    Boolean(code) ||
    status !== "ALL" ||
    activeFilter !== "ALL" ||
    typeFilter !== "ALL";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <TicketPercent className="size-5 text-primary" aria-hidden />
            تخفیف‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            کدهای تخفیف پلتفرم، فروشگاه، مربی و محصول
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
          <Button type="button" className="h-10" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            تخفیف جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت تخفیف‌ها ناموفق بود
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
          searchValue={code}
          onSearchChange={(v) => {
            setCode(v);
            setPage(1);
          }}
          searchPlaceholder="جستجوی کد تخفیف…"
          toolbarLeft={
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterChips
                value={status}
                onChange={(v) => {
                  setStatus(v as (typeof STATUS_FILTERS)[number]);
                  setPage(1);
                }}
                size="xs"
                options={STATUS_FILTERS.map((s) => ({
                  id: s,
                  label: s === "ALL" ? "همه حوزه" : (STATUS_FA[s] ?? s),
                }))}
              />
              <FilterChips
                value={activeFilter}
                onChange={(v) => {
                  setActiveFilter(v as "ALL" | "true" | "false");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه وضعیت" },
                  { id: "true", label: "فعال" },
                  { id: "false", label: "غیرفعال" },
                ]}
              />
              <FilterChips
                value={typeFilter}
                onChange={(v) => {
                  setTypeFilter(v as "ALL" | "PERCENTAGE" | "FIXED");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه نوع" },
                  { id: "PERCENTAGE", label: "درصدی" },
                  { id: "FIXED", label: "ثابت" },
                ]}
              />
              {hasFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setCode("");
                    setStatus("ALL");
                    setActiveFilter("ALL");
                    setTypeFilter("ALL");
                    setPage(1);
                  }}
                >
                  پاک‌سازی
                </Button>
              ) : null}
            </div>
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} کد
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
          emptyTitle="تخفیفی یافت نشد"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <DiscountFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        initial={editing}
        pending={formPending}
        onSubmit={handleUpsert}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف کد تخفیف؟</AlertDialogTitle>
            <AlertDialogDescription>
              کد «{deleteTarget?.code}» حذف می‌شود و دیگر قابل‌استفاده نیست.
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
                deleteMutation.mutate(deleteTarget.id, {
                  onSettled: () => setDeleteTarget(null),
                });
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
