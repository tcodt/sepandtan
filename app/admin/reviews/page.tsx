"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Loader2,
  RefreshCw,
  AlertTriangle,
  MessageSquare,
  Check,
  X,
  Trash2,
  Star,
  ShieldCheck,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  useAdminCoachReviews,
  useAdminProductReviews,
  useAnswerProductReview,
  useApproveCoachReview,
  useDeleteCoachReview,
  useDeleteProductReview,
  useModerateProductReview,
  useUpdateCoachReviewStatus,
} from "@/features/admin/reviews/hooks/use-admin-reviews";
import type {
  AdminCoachReviewItem,
  AdminProductReviewItem,
  CoachReviewStatus,
} from "@/features/admin/reviews/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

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

function Stars({ value }: { value: number | null | undefined }) {
  const n = Math.max(0, Math.min(5, Math.round(value ?? 0)));
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${n} از ۵`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "size-3",
            i < n
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/40",
          )}
        />
      ))}
    </span>
  );
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const productCol = createDataTableColumnHelper<AdminProductReviewItem>();
const coachCol = createDataTableColumnHelper<AdminCoachReviewItem>();

type ProductDelete = AdminProductReviewItem | null;
type CoachDelete = AdminCoachReviewItem | null;

export default function AdminReviewsPage() {
  const [tab, setTab] = useState<"product" | "coach">("product");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [productApproved, setProductApproved] = useState<boolean | "ALL">(
    "ALL",
  );
  const [coachStatus, setCoachStatus] = useState<CoachReviewStatus | "ALL">(
    "ALL",
  );

  const [answerTarget, setAnswerTarget] =
    useState<AdminProductReviewItem | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [deleteProduct, setDeleteProduct] = useState<ProductDelete>(null);
  const [deleteCoach, setDeleteCoach] = useState<CoachDelete>(null);

  const productFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      isApproved: productApproved,
    }),
    [page, pageSize, productApproved],
  );

  const coachFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      status: coachStatus,
    }),
    [page, pageSize, coachStatus],
  );

  const productQuery = useAdminProductReviews(productFilters);
  const coachQuery = useAdminCoachReviews(coachFilters);

  const moderateMutation = useModerateProductReview();
  const answerMutation = useAnswerProductReview();
  const deleteProductMutation = useDeleteProductReview();
  const updateCoachStatusMutation = useUpdateCoachReviewStatus();
  const approveCoachMutation = useApproveCoachReview();
  const deleteCoachMutation = useDeleteCoachReview();

  const productItems = productQuery.data?.data ?? [];
  const coachItems = coachQuery.data?.data ?? [];
  const total =
    tab === "product"
      ? (productQuery.data?.pagination.total ?? 0)
      : (coachQuery.data?.pagination.total ?? 0);

  const isLoading =
    tab === "product" ? productQuery.isLoading : coachQuery.isLoading;
  const isFetching =
    tab === "product" ? productQuery.isFetching : coachQuery.isFetching;
  const isError = tab === "product" ? productQuery.isError : coachQuery.isError;
  const error = tab === "product" ? productQuery.error : coachQuery.error;

  const refetch = () => {
    void productQuery.refetch();
    void coachQuery.refetch();
  };

  const productBusy =
    moderateMutation.isPending ||
    answerMutation.isPending ||
    deleteProductMutation.isPending;

  const coachBusy =
    updateCoachStatusMutation.isPending ||
    approveCoachMutation.isPending ||
    deleteCoachMutation.isPending;

  const submitAnswer = useCallback(async () => {
    if (!answerTarget || !answerText.trim()) return;
    try {
      await answerMutation.mutateAsync({
        id: answerTarget.id,
        answer: answerText.trim(),
      });
      setAnswerTarget(null);
      setAnswerText("");
    } catch {
      // toast
    }
  }, [answerTarget, answerText, answerMutation]);

  const productColumns = useMemo(
    () =>
      productCol.columns([
        productCol.display({
          id: "review",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="نظر" />
          ),
          cell: ({ row }) => {
            const r = row.original;
            return (
              <div className="min-w-0 max-w-[16rem]">
                <div className="flex items-center gap-1.5">
                  <Stars value={r.rating} />
                  {r.verifiedPurchase ? (
                    <ShieldCheck
                      className="size-3.5 text-emerald-600"
                      aria-label="خرید تأییدشده"
                    />
                  ) : null}
                </div>
                {r.title ? (
                  <p className="mt-0.5 truncate text-xs font-medium">
                    {r.title}
                  </p>
                ) : null}
                <p className="line-clamp-2 text-[11px] text-muted-foreground">
                  {r.body}
                </p>
              </div>
            );
          },
        }),
        productCol.display({
          id: "product",
          header: "محصول / کاربر",
          cell: ({ row }) => (
            <div className="min-w-0 text-xs">
              <p className="truncate font-medium">
                {row.original.productName ?? "—"}
              </p>
              <p className="truncate text-muted-foreground">
                {row.original.userName ?? "—"}
              </p>
            </div>
          ),
        }),
        productCol.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => {
            const a = row.original.isApproved;
            const label =
              a === true ? "تأیید" : a === false ? "رد" : "در انتظار";
            const cls =
              a === true
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : a === false
                  ? "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                  : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400";
            return (
              <Badge variant="outline" className={cn("text-[10px]", cls)}>
                {label}
              </Badge>
            );
          },
        }),
        productCol.display({
          id: "date",
          header: "تاریخ",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.original.createdAt)}
            </span>
          ),
        }),
        productCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const r = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                {r.isApproved !== true ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-emerald-600"
                    disabled={productBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      moderateMutation.mutate({ id: r.id, isApproved: true });
                    }}
                    aria-label="تأیید"
                  >
                    <Check className="size-3.5" />
                  </Button>
                ) : null}
                {r.isApproved !== false ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-rose-600"
                    disabled={productBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      moderateMutation.mutate({ id: r.id, isApproved: false });
                    }}
                    aria-label="رد"
                  >
                    <X className="size-3.5" />
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  disabled={productBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    setAnswerTarget(r);
                    setAnswerText(r.answer ?? "");
                  }}
                  aria-label="پاسخ"
                >
                  <MessageSquare className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  disabled={productBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteProduct(r);
                  }}
                  aria-label="حذف"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminProductReviewItem>[],
    [productBusy, moderateMutation],
  );

  const coachColumns = useMemo(
    () =>
      coachCol.columns([
        coachCol.display({
          id: "review",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="نظر" />
          ),
          cell: ({ row }) => {
            const r = row.original;
            return (
              <div className="min-w-0 max-w-[16rem]">
                <div className="flex flex-wrap gap-2 text-[11px]">
                  {r.coachRating != null ? (
                    <span className="inline-flex items-center gap-1">
                      مربی <Stars value={r.coachRating} />
                    </span>
                  ) : null}
                  {r.planRating != null ? (
                    <span className="inline-flex items-center gap-1">
                      برنامه <Stars value={r.planRating} />
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                  {r.body || "—"}
                </p>
              </div>
            );
          },
        }),
        coachCol.display({
          id: "people",
          header: "مربی / نویسنده",
          cell: ({ row }) => (
            <div className="min-w-0 text-xs">
              <p className="truncate font-medium">
                {row.original.coachName ?? "—"}
              </p>
              <p className="truncate text-muted-foreground">
                {row.original.isAnonymous
                  ? "ناشناس"
                  : (row.original.authorName ?? "—")}
              </p>
            </div>
          ),
        }),
        coachCol.accessor("status", {
          header: "وضعیت",
          cell: ({ row }) => {
            const s = row.original.status;
            const label =
              s === "APPROVED"
                ? "تأیید"
                : s === "REJECTED"
                  ? "رد"
                  : "در انتظار";
            const cls =
              s === "APPROVED"
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : s === "REJECTED"
                  ? "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                  : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400";
            return (
              <Badge variant="outline" className={cn("text-[10px]", cls)}>
                {label}
              </Badge>
            );
          },
        }),
        coachCol.display({
          id: "date",
          header: "تاریخ",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.original.createdAt)}
            </span>
          ),
        }),
        coachCol.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const r = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                {r.status !== "APPROVED" ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-emerald-600"
                    disabled={coachBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      approveCoachMutation.mutate({ id: r.id });
                    }}
                    aria-label="تأیید"
                  >
                    <Check className="size-3.5" />
                  </Button>
                ) : null}
                {r.status !== "REJECTED" ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-rose-600"
                    disabled={coachBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateCoachStatusMutation.mutate({
                        id: r.id,
                        status: "REJECTED",
                      });
                    }}
                    aria-label="رد"
                  >
                    <X className="size-3.5" />
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  disabled={coachBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteCoach(r);
                  }}
                  aria-label="حذف"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminCoachReviewItem>[],
    [coachBusy, approveCoachMutation, updateCoachStatusMutation],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <MessageSquare className="size-5 text-primary" aria-hidden />
            نظرات
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            moderation نظرات محصول و مربی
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
          setTab(v as "product" | "coach");
          setPage(1);
        }}
      >
        <TabsList className="grid w-full max-w-sm grid-cols-2">
          <TabsTrigger value="product">
            محصول
            {typeof productQuery.data?.pagination.total === "number" ? (
              <span className="ms-1 text-[10px] opacity-70">
                ({fa(productQuery.data.pagination.total)})
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="coach">
            مربی
            {typeof coachQuery.data?.pagination.total === "number" ? (
              <span className="ms-1 text-[10px] opacity-70">
                ({fa(coachQuery.data.pagination.total)})
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت نظرات ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "خطای ناشناخته"}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={refetch}>
            تلاش دوباره
          </Button>
        </div>
      ) : tab === "product" ? (
        <DataTable
          columns={productColumns}
          data={productItems}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          toolbarLeft={
            <FilterChips
              value={
                productApproved === "ALL"
                  ? "ALL"
                  : productApproved
                    ? "true"
                    : "false"
              }
              onChange={(v) => {
                setProductApproved(
                  v === "ALL" ? "ALL" : v === "true" ? true : false,
                );
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "true", label: "تأییدشده" },
                { id: "false", label: "ردشده" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} نظر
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
          emptyTitle="نظری یافت نشد"
        />
      ) : (
        <DataTable
          columns={coachColumns}
          data={coachItems}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          toolbarLeft={
            <FilterChips
              value={coachStatus}
              onChange={(v) => {
                setCoachStatus(v as CoachReviewStatus | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "PENDING", label: "در انتظار" },
                { id: "APPROVED", label: "تأیید" },
                { id: "REJECTED", label: "رد" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} نظر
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
          emptyTitle="نظری یافت نشد"
        />
      )}

      {/* Answer product review */}
      <Dialog
        open={Boolean(answerTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setAnswerTarget(null);
            setAnswerText("");
          }
        }}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>پاسخ به نظر</DialogTitle>
            <DialogDescription>
              {answerTarget?.productName
                ? `محصول: ${answerTarget.productName}`
                : "پاسخ رسمی فروشگاه/پلتفرم"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="answer-body">متن پاسخ</Label>
            <Textarea
              id="answer-body"
              rows={4}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              className="resize-none"
            />
          </div>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              variant="outline"
              disabled={answerMutation.isPending}
              onClick={() => {
                setAnswerTarget(null);
                setAnswerText("");
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={answerMutation.isPending || !answerText.trim()}
              onClick={() => void submitAnswer()}
            >
              {answerMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              ارسال پاسخ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteProduct)}
        onOpenChange={(open) => !open && setDeleteProduct(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف نظر محصول؟</AlertDialogTitle>
            <AlertDialogDescription>
              این نظر برای همیشه حذف می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteProductMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteProductMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteProduct) return;
                deleteProductMutation.mutate(deleteProduct.id, {
                  onSettled: () => setDeleteProduct(null),
                });
              }}
            >
              {deleteProductMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Trash2 className="me-2 size-4" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteCoach)}
        onOpenChange={(open) => !open && setDeleteCoach(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف نظر مربی؟</AlertDialogTitle>
            <AlertDialogDescription>
              این نظر برای همیشه حذف می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteCoachMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteCoachMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteCoach) return;
                deleteCoachMutation.mutate(deleteCoach.id, {
                  onSettled: () => setDeleteCoach(null),
                });
              }}
            >
              {deleteCoachMutation.isPending ? (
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
