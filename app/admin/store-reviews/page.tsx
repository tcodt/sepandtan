"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Check,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  useAdminStoreReviews,
  useAnswerStoreReview,
  useApproveStoreReview,
  useDeleteStoreReview,
  useRejectStoreReview,
} from "@/features/admin/store-reviews/hooks/use-admin-store-reviews";
import type {
  AdminStoreReview,
  AdminStoreReviewFilters,
} from "@/features/admin/store-reviews/types";
import { cn } from "@/lib/utils";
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
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  APPROVED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  REJECTED:
    "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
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

function Stars({ value }: { value: number }) {
  const n = Math.max(0, Math.min(5, Math.round(value)));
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

const col = createDataTableColumnHelper<AdminStoreReview>();

export default function AdminStoreReviewsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [status, setStatus] =
    useState<NonNullable<AdminStoreReviewFilters["status"]>>("ALL");
  const [verifiedOnly, setVerifiedOnly] = useState<"all" | "yes">("all");

  const [answerTarget, setAnswerTarget] = useState<AdminStoreReview | null>(
    null,
  );
  const [answerText, setAnswerText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminStoreReview | null>(
    null,
  );

  const filters = useMemo<AdminStoreReviewFilters>(
    () => ({
      page,
      limit: pageSize,
      order: "desc",
      status,
      verifiedPurchase: verifiedOnly === "yes" ? true : undefined,
    }),
    [page, pageSize, status, verifiedOnly],
  );

  const listQ = useAdminStoreReviews(filters);
  const approveMut = useApproveStoreReview();
  const rejectMut = useRejectStoreReview();
  const answerMut = useAnswerStoreReview();
  const deleteMut = useDeleteStoreReview();

  const items = listQ.data?.data ?? [];
  const total = listQ.data?.pagination.total ?? items.length;

  const anyBusy =
    approveMut.isPending ||
    rejectMut.isPending ||
    answerMut.isPending ||
    deleteMut.isPending;

  const openAnswer = useCallback((item: AdminStoreReview) => {
    setAnswerTarget(item);
    setAnswerText(item.answerReview ?? "");
  }, []);

  const submitAnswer = useCallback(async () => {
    if (!answerTarget || !answerText.trim()) return;
    try {
      await answerMut.mutateAsync({
        id: answerTarget.id,
        answer: answerText.trim(),
      });
      setAnswerTarget(null);
      setAnswerText("");
    } catch {
      // toast
    }
  }, [answerTarget, answerText, answerMut]);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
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
                <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                  {r.body}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "store",
          header: "فروشگاه / کاربر",
          cell: ({ row }) => (
            <div className="min-w-0 text-xs">
              <p className="truncate font-medium">
                {row.original.storeName ?? "—"}
              </p>
              <p className="truncate text-muted-foreground">
                {row.original.userName ?? "—"}
              </p>
              {row.original.productName ? (
                <p className="truncate text-[11px] text-muted-foreground">
                  {row.original.productName}
                </p>
              ) : null}
            </div>
          ),
        }),
        col.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => {
            const s = String(row.original.status);
            return (
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  STATUS_STYLE[s] ?? "border-border",
                )}
              >
                {STATUS_LABEL[s] ?? s}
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
            const r = row.original;
            const st = String(r.status).toUpperCase();
            return (
              <div className="flex justify-end gap-0.5">
                {st !== "APPROVED" ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-emerald-600"
                    disabled={anyBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      approveMut.mutate(r.id);
                    }}
                    aria-label="تأیید"
                  >
                    <Check className="size-3.5" />
                  </Button>
                ) : null}
                {st !== "REJECTED" ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-rose-600"
                    disabled={anyBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      rejectMut.mutate(r.id);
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
                  disabled={anyBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    openAnswer(r);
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
                  disabled={anyBusy}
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
      ]) as AppColumnDef<AdminStoreReview>[],
    [anyBusy, approveMut, rejectMut, openAnswer],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Store className="size-5 text-primary" aria-hidden />
            نظرات فروشگاه
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            moderation نظرات کاربران روی فروشگاه‌ها
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10"
          onClick={() => void listQ.refetch()}
          disabled={listQ.isFetching}
          aria-label="به‌روزرسانی"
        >
          {listQ.isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
        </Button>
      </header>

      {listQ.isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت نظرات ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {listQ.error instanceof Error
              ? listQ.error.message
              : "خطای ناشناخته"}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void listQ.refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={items}
          getRowId={(r) => r.id}
          isLoading={listQ.isLoading}
          isFetching={listQ.isFetching}
          toolbarLeft={
            <div className="flex flex-wrap gap-1.5">
              <FilterChips
                value={status}
                onChange={(v) => {
                  setStatus(
                    v as NonNullable<AdminStoreReviewFilters["status"]>,
                  );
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
              <FilterChips
                value={verifiedOnly}
                onChange={(v) => {
                  setVerifiedOnly(v as "all" | "yes");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "all", label: "همه خرید" },
                  { id: "yes", label: "فقط تأییدشده" },
                ]}
              />
            </div>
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
            <DialogTitle>پاسخ فروشگاه</DialogTitle>
            <DialogDescription>
              {answerTarget?.storeName
                ? `فروشگاه: ${answerTarget.storeName}`
                : "پاسخ رسمی به نظر کاربر"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="store-answer">متن پاسخ</Label>
            <Textarea
              id="store-answer"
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
              disabled={answerMut.isPending}
              onClick={() => {
                setAnswerTarget(null);
                setAnswerText("");
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={answerMut.isPending || !answerText.trim()}
              onClick={() => void submitAnswer()}
            >
              {answerMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              ارسال پاسخ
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
            <AlertDialogTitle>حذف نظر فروشگاه؟</AlertDialogTitle>
            <AlertDialogDescription>
              این نظر برای همیشه حذف می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteMut.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                deleteMut.mutate(deleteTarget.id, {
                  onSettled: () => setDeleteTarget(null),
                });
              }}
            >
              {deleteMut.isPending ? (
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
