/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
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

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const STATUS_CHIPS: {
  id: NonNullable<AdminStoreReviewFilters["status"]>;
  label: string;
}[] = [
  { id: "ALL", label: "همه" },
  { id: "PENDING", label: "در انتظار" },
  { id: "APPROVED", label: "تأییدشده" },
  { id: "REJECTED", label: "ردشده" },
];

const STATUS_STYLE: Record<string, string> = {
  PENDING:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  APPROVED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  REJECTED:
    "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
};

function formatDate(iso: string): string {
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

function Stars({ value }: { value: number }) {
  const v = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${v} از ۵`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "size-3.5",
            i < v
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30",
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

function ReviewCard({
  item,
  busy,
  onApprove,
  onReject,
  onAnswer,
  onDelete,
}: {
  item: AdminStoreReview;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onAnswer: () => void;
  onDelete: () => void;
}) {
  const status = String(item.status || "PENDING").toUpperCase();
  const isPending = status === "PENDING";

  return (
    <article className="rounded-2xl border border-border/70 bg-card">
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className={cn(
                  "h-5 text-[10px] font-medium",
                  STATUS_STYLE[status] ?? STATUS_STYLE.PENDING,
                )}
              >
                {STATUS_LABEL[status] ?? status}
              </Badge>
              {item.verifiedPurchase ? (
                <Badge
                  variant="secondary"
                  className="h-5 gap-1 text-[10px] font-medium"
                >
                  <ShieldCheck className="size-3" aria-hidden />
                  خریدار واقعی
                </Badge>
              ) : null}
            </div>
            <p className="text-sm font-medium">
              {item.userName ?? "کاربر"}
              {item.storeName || item.storeSlug ? (
                <span className="text-muted-foreground">
                  {" "}
                  · {item.storeName ?? item.storeSlug}
                </span>
              ) : null}
            </p>
          </div>
          <p className="text-[11px] text-muted-foreground shrink-0">
            {formatDate(item.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="text-muted-foreground">امتیاز کلی</span>
            <Stars value={item.rating} />
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="text-muted-foreground">کیفیت محصول</span>
            <Stars value={item.productQuality} />
          </span>
        </div>

        {item.productName ? (
          <p className="text-[11px] text-muted-foreground">
            محصول: {item.productName}
          </p>
        ) : null}

        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {item.body}
        </p>

        {item.answerReview ? (
          <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5">
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">
              پاسخ فروشگاه / ادمین
              {item.answerAt ? ` · ${formatDate(item.answerAt)}` : ""}
            </p>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {item.answerReview}
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-1.5 pt-1">
          {isPending ? (
            <>
              <Button
                type="button"
                size="sm"
                className="h-9 gap-1.5"
                disabled={busy}
                onClick={onApprove}
              >
                <Check className="size-3.5" aria-hidden />
                تأیید
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-9 gap-1.5 text-destructive"
                disabled={busy}
                onClick={onReject}
              >
                <X className="size-3.5" aria-hidden />
                رد
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9 gap-1.5"
            disabled={busy}
            onClick={onAnswer}
          >
            <MessageSquare className="size-3.5" aria-hidden />
            {item.answerReview ? "ویرایش پاسخ" : "پاسخ"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-9 w-9 text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={busy}
            onClick={onDelete}
            aria-label="حذف نظر"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminStoreReviewsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] =
    useState<NonNullable<AdminStoreReviewFilters["status"]>>("ALL");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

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
      limit: 20,
      order: "desc",
      status,
      verifiedPurchase: verifiedOnly ? true : undefined,
    }),
    [page, status, verifiedOnly],
  );

  useEffect(() => {
    setPage(1);
  }, [status, verifiedOnly]);

  const listQ = useAdminStoreReviews(filters);
  const approveMut = useApproveStoreReview();
  const rejectMut = useRejectStoreReview();
  const answerMut = useAnswerStoreReview();
  const deleteMut = useDeleteStoreReview();

  const items = listQ.data?.data ?? [];
  const pagination = listQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;

  const anyBusy =
    approveMut.isPending ||
    rejectMut.isPending ||
    answerMut.isPending ||
    deleteMut.isPending;

  const openAnswer = (item: AdminStoreReview) => {
    setAnswerTarget(item);
    setAnswerText(item.answerReview ?? "");
  };

  const submitAnswer = async () => {
    if (!answerTarget) return;
    await answerMut.mutateAsync({
      id: answerTarget.id,
      answer: answerText,
    });
    setAnswerTarget(null);
    setAnswerText("");
  };

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Store className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              نظرات فروشگاه
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              تأیید، رد و پاسخ به نظرات کاربران درباره فروشگاه‌ها.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0 self-start"
          onClick={() => void listQ.refetch()}
          disabled={listQ.isFetching}
          aria-label="بروزرسانی"
        >
          <RefreshCw
            className={cn("size-4", listQ.isFetching && "animate-spin")}
          />
        </Button>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="فیلتر وضعیت"
        >
          {STATUS_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              role="tab"
              aria-selected={status === chip.id}
              onClick={() => setStatus(chip.id)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                status === chip.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setVerifiedOnly((v) => !v)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            verifiedOnly
              ? "border-primary bg-primary/10 text-primary"
              : "border-border/80 text-muted-foreground hover:text-foreground",
          )}
        >
          <ShieldCheck className="size-3.5" aria-hidden />
          فقط خریداران واقعی
        </button>
      </div>

      {!listQ.isLoading && !listQ.isError && total > 0 ? (
        <p className="text-xs text-muted-foreground">
          {total.toLocaleString("fa-IR")} نظر
        </p>
      ) : null}

      {listQ.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت نظرات ممکن نشد
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {listQ.error instanceof Error
                ? listQ.error.message
                : "لطفاً دوباره تلاش کنید."}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void listQ.refetch()}
            >
              <RefreshCw className="me-1.5 size-3.5" aria-hidden />
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-border/80">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <MessageSquare className="size-7" aria-hidden />
            </span>
            <p className="text-sm font-semibold">نظری یافت نشد</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              با فیلتر فعلی موردی وجود ندارد.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2.5" aria-label="فهرست نظرات فروشگاه">
          {items.map((item) => (
            <li key={item.id}>
              <ReviewCard
                item={item}
                busy={anyBusy}
                onApprove={() => approveMut.mutate(item.id)}
                onReject={() => rejectMut.mutate(item.id)}
                onAnswer={() => openAnswer(item)}
                onDelete={() => setDeleteTarget(item)}
              />
            </li>
          ))}
        </ul>
      )}

      {!listQ.isLoading && !listQ.isError && totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="صفحه قبل"
          >
            <ChevronRight className="size-4" />
          </Button>
          <span className="text-sm tabular-nums text-muted-foreground">
            {page.toLocaleString("fa-IR")} /{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="صفحه بعد"
          >
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      ) : null}

      {/* Answer dialog — controlled state, no form.watch */}
      <Dialog
        open={Boolean(answerTarget)}
        onOpenChange={(o) => {
          if (!o && !answerMut.isPending) {
            setAnswerTarget(null);
            setAnswerText("");
          }
        }}
      >
        <DialogContent className="gap-0 p-0 sm:max-w-md" dir="rtl">
          <DialogHeader className="space-y-1 border-b border-border/60 px-5 py-4 text-right">
            <DialogTitle className="text-base">پاسخ به نظر</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              {answerTarget?.userName
                ? `پاسخ به نظر ${answerTarget.userName}`
                : "پاسخ شما زیر نظر کاربر نمایش داده می‌شود."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 px-5 py-4">
            {answerTarget?.body ? (
              <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground line-clamp-4">
                {answerTarget.body}
              </p>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="store-review-answer">متن پاسخ</Label>
              <Textarea
                id="store-review-answer"
                rows={4}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="پاسخ خود را بنویسید…"
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 border-t border-border/60 px-5 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 sm:flex-none"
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
              className="h-10 flex-1 sm:flex-none"
              disabled={answerMut.isPending || !answerText.trim()}
              onClick={() => void submitAnswer()}
            >
              {answerMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              ثبت پاسخ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o && !deleteMut.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="sm:max-w-md">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>حذف این نظر؟</AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed">
              این عمل قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={deleteMut.isPending} className="h-10">
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                void deleteMut
                  .mutateAsync(deleteTarget.id)
                  .then(() => setDeleteTarget(null));
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
