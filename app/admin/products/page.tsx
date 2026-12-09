"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Package,
  Loader2,
  MoreHorizontal,
  CheckCircle2,
  Star,
  StarOff,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  ShoppingBag,
} from "lucide-react";

import {
  useAdminProducts,
  useApproveProduct,
  useToggleProductFeature,
} from "@/features/products/hooks";
import type {
  AdminProductDetail,
  AdminProductFilters,
  BackendProductStatus,
} from "@/features/products/types";

import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const STATUS_FILTERS: {
  id: string;
  label: string;
  status?: BackendProductStatus;
}[] = [
  { id: "all", label: "همه" },
  { id: "pending", label: "در انتظار", status: "PENDING" },
  { id: "active", label: "تأییدشده", status: "ACTIVE" },
  { id: "rejected", label: "ردشده", status: "REJECTED" },
  { id: "draft", label: "پیش‌نویس", status: "DRAFT" },
  { id: "inactive", label: "غیرفعال", status: "INACTIVE" },
];

function statusClass(status: string) {
  const s = status.toUpperCase();
  if (s === "APPROVED" || s === "ACTIVE")
    return "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400";
  if (s === "PENDING" || s === "DRAFT")
    return "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400";
  if (s === "REJECTED" || s === "BANNED" || s === "DELETED")
    return "bg-destructive/10 text-destructive border-destructive/20";
  return "bg-muted text-muted-foreground";
}

function statusLabel(status: string) {
  const s = status.toUpperCase();
  if (s === "APPROVED" || s === "ACTIVE") return "تأییدشده";
  if (s === "PENDING") return "در انتظار";
  if (s === "DRAFT") return "پیش‌نویس";
  if (s === "REJECTED") return "ردشده";
  if (s === "INACTIVE") return "غیرفعال";
  if (s === "OUT_OF_STOCK") return "ناموجود";
  if (s === "BANNED") return "مسدود";
  if (s === "DELETED") return "حذف‌شده";
  return status;
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function formatMoney(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${fa(n)} تومان`;
}

function ProductThumb({ product }: { product: AdminProductDetail }) {
  const src = product.images?.[0]?.url;
  if (!src) {
    return (
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
        <Package className="size-4 text-muted-foreground" />
      </div>
    );
  }
  return (
    <div className="relative size-10 overflow-hidden rounded-lg border border-border/60 bg-muted">
      <Image src={src} alt="" fill className="object-cover" sizes="40px" />
    </div>
  );
}

const col = createDataTableColumnHelper<AdminProductDetail>();

export default function AdminProductsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [statusId, setStatusId] = useState("pending");
  const [featuredOnly, setFeaturedOnly] = useState<"all" | "yes" | "no">("all");
  const [pendingApprove, setPendingApprove] =
    useState<AdminProductDetail | null>(null);

  const filters: AdminProductFilters = useMemo(() => {
    const chip = STATUS_FILTERS.find((f) => f.id === statusId);
    return {
      page,
      limit: pageSize,
      search: search.trim() || undefined,
      status: chip?.status,
      featured:
        featuredOnly === "yes"
          ? true
          : featuredOnly === "no"
            ? false
            : undefined,
      sort: "updatedAt",
    };
  }, [page, pageSize, search, statusId, featuredOnly]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminProducts(filters);
  const approveMutation = useApproveProduct();
  const featureMutation = useToggleProductFeature();

  const products = useMemo(() => data?.products ?? [], [data?.products]);
  const total = data?.pagination.total ?? 0;
  const busy = approveMutation.isPending || featureMutation.isPending;

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "product",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="محصول" />
          ),
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="flex items-center gap-2.5">
                <ProductThumb product={p} />
                <div className="min-w-0 max-w-56">
                  <p className="truncate text-sm font-medium">{p.title}</p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {p.slug}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "store",
          header: "فروشگاه / برند",
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="min-w-0 text-xs">
                <p className="truncate">{p.store?.name ?? "—"}</p>
                <p className="truncate text-muted-foreground">
                  {p.brand?.name ?? "—"}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge
              variant="outline"
              className={cn(
                "text-[10px]",
                statusClass(String(row.original.status)),
              )}
            >
              {statusLabel(String(row.original.status))}
            </Badge>
          ),
        }),
        col.display({
          id: "price",
          header: "قیمت",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums">
              {formatMoney(row.original.minPrice ?? row.original.originalPrice)}
            </span>
          ),
        }),
        col.display({
          id: "featured",
          header: "ویژه",
          cell: ({ row }) =>
            row.original.isFeatured ? (
              <Star className="size-4 text-amber-500" aria-label="ویژه" />
            ) : (
              <StarOff
                className="size-4 text-muted-foreground/50"
                aria-label="عادی"
              />
            ),
        }),
        col.display({
          id: "stats",
          header: "آمار",
          cell: ({ row }) => {
            const p = row.original;
            return (
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {fa(p.viewCount ?? 0)} بازدید · {fa(p.saleCount ?? 0)} فروش
              </span>
            );
          },
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const p = row.original;
            const canApprove =
              String(p.status).toUpperCase() === "PENDING" ||
              String(p.status).toUpperCase() === "DRAFT";
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    disabled={busy}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`گزینه‌های ${p.title}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    اقدامات
                  </DropdownMenuLabel>
                  {canApprove ? (
                    <DropdownMenuItem onClick={() => setPendingApprove(p)}>
                      <CheckCircle2 className="me-2 size-4" />
                      تأیید محصول
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem
                    onClick={() => featureMutation.mutate(p.id)}
                  >
                    {p.isFeatured ? (
                      <>
                        <StarOff className="me-2 size-4" />
                        حذف از ویژه
                      </>
                    ) : (
                      <>
                        <Star className="me-2 size-4" />
                        افزودن به ویژه
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={`/store/${p.slug}`} target="_blank">
                      <ExternalLink className="me-2 size-4" />
                      مشاهده در فروشگاه
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          },
        }),
      ]) as AppColumnDef<AdminProductDetail>[],
    [busy, featureMutation],
  );

  const hasFilters =
    Boolean(search) || statusId !== "all" || featuredOnly !== "all";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <ShoppingBag className="size-5 text-primary" aria-hidden />
            محصولات
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            تأیید، ویژه و نظارت بر کاتالوگ فروشگاه‌ها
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
            دریافت محصولات ناموفق بود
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
          data={products}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="عنوان یا اسلاگ محصول…"
          toolbarLeft={
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterChips
                value={statusId}
                onChange={(v) => {
                  setStatusId(v);
                  setPage(1);
                }}
                size="xs"
                options={STATUS_FILTERS.map((f) => ({
                  id: f.id,
                  label: f.label,
                }))}
              />
              <FilterChips
                value={featuredOnly}
                onChange={(v) => {
                  setFeaturedOnly(v as "all" | "yes" | "no");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "all", label: "همه ویژه" },
                  { id: "yes", label: "فقط ویژه" },
                  { id: "no", label: "غیر ویژه" },
                ]}
              />
              {hasFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setSearch("");
                    setStatusId("all");
                    setFeaturedOnly("all");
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
              {fa(total)} محصول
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
          emptyTitle="محصولی یافت نشد"
          emptyDescription="فیلتر یا جستجو را تغییر دهید."
        />
      )}

      <AlertDialog
        open={Boolean(pendingApprove)}
        onOpenChange={(open) => !open && setPendingApprove(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید محصول؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{pendingApprove?.title}» منتشر و برای خریدارها قابل‌مشاهده
              می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={approveMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={approveMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!pendingApprove) return;
                approveMutation.mutate(pendingApprove.id, {
                  onSettled: () => setPendingApprove(null),
                });
              }}
            >
              {approveMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="me-2 size-4" />
              )}
              تأیید
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
