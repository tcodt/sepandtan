/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Inbox,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAcceptCoachPlanRequest,
  useCoachPlanRequests,
  useRejectCoachPlanRequest,
} from "@/features/coach/plan-requests/hooks/use-coach-plan-requests";
import type {
  CoachPlanRequest,
  CoachPlanRequestFilters,
  PlanRequestStatus,
} from "@/features/coach/plan-requests/types";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const STATUS_CHIPS: { id: PlanRequestStatus | "ALL"; label: string }[] = [
  { id: "ALL", label: "همه" },
  { id: "PENDING", label: "در انتظار" },
  { id: "ACCEPTED", label: "پذیرفته" },
  { id: "PAID", label: "پرداخت‌شده" },
  { id: "DELIVERED", label: "تحویل‌شده" },
  { id: "REJECTED", label: "ردشده" },
  { id: "CANCELLED", label: "لغو" },
];

const STATUS_STYLE: Record<string, string> = {
  PENDING:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  ACCEPTED: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  PAID: "border-violet-500/30 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  DELIVERED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  REJECTED:
    "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
  CANCELLED: "border-border bg-muted text-muted-foreground",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  ACCEPTED: "پذیرفته‌شده",
  PAID: "پرداخت‌شده",
  DELIVERED: "تحویل‌شده",
  REJECTED: "ردشده",
  CANCELLED: "لغو شده",
};

function formatDate(iso: string | null | undefined): string {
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

function RequestCard({
  item,
  busy,
  onAccept,
  onReject,
}: {
  item: CoachPlanRequest;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
}) {
  const isPending = item.status === "PENDING";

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
                  STATUS_STYLE[item.status] ?? STATUS_STYLE.PENDING,
                )}
              >
                {STATUS_LABEL[item.status] ?? item.status}
              </Badge>
            </div>
            <h2 className="text-sm font-semibold sm:text-base">
              {item.clientName ?? "کاربر"}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {formatDate(item.createdAt)}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9"
            asChild
          >
            <Link href={`/coach/requests/${item.id}`}>جزئیات</Link>
          </Button>
        </div>

        {item.note ? (
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {item.note}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
          {item.workoutTemplateId ? (
            <span className="rounded-full border border-border/70 px-2 py-0.5">
              برنامه تمرینی
            </span>
          ) : null}
          {item.dietTemplateId ? (
            <span className="rounded-full border border-border/70 px-2 py-0.5">
              برنامه غذایی
            </span>
          ) : null}
        </div>

        {isPending ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Button
              type="button"
              size="sm"
              className="h-9"
              disabled={busy}
              onClick={onAccept}
            >
              پذیرش
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 text-destructive"
              disabled={busy}
              onClick={onReject}
            >
              رد
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default function CoachPlanRequestsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<PlanRequestStatus | "ALL">("PENDING");
  const [rejectTarget, setRejectTarget] = useState<CoachPlanRequest | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    setPage(1);
  }, [status]);

  const filters = useMemo<CoachPlanRequestFilters>(
    () => ({ page, limit: 20, order: "desc", status }),
    [page, status],
  );

  const listQ = useCoachPlanRequests(filters);
  const acceptMut = useAcceptCoachPlanRequest();
  const rejectMut = useRejectCoachPlanRequest();

  const items = listQ.data?.data ?? [];
  const pagination = listQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;
  const busy = acceptMut.isPending || rejectMut.isPending;

  const submitReject = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    await rejectMut.mutateAsync({
      id: rejectTarget.id,
      input: { reason: rejectReason.trim() },
    });
    setRejectTarget(null);
    setRejectReason("");
  };

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ClipboardList className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              درخواست‌های برنامه
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              درخواست‌های شاگردان را بررسی، پذیرش یا رد کنید. پس از پذیرش، کاربر
              مهلت پرداخت دارد.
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

      <div
        className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
        role="tablist"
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

      {!listQ.isLoading && !listQ.isError && total > 0 ? (
        <p className="text-xs text-muted-foreground">
          {total.toLocaleString("fa-IR")} درخواست
        </p>
      ) : null}

      {listQ.isLoading ? (
        <div className="space-y-2.5" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت درخواست‌ها ممکن نشد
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
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-border/80">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Inbox className="size-7" aria-hidden />
            </span>
            <p className="text-sm font-semibold">درخواستی نیست</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              با این فیلتر موردی یافت نشد.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.id}>
              <RequestCard
                item={item}
                busy={busy}
                onAccept={() => acceptMut.mutate(item.id)}
                onReject={() => {
                  setRejectTarget(item);
                  setRejectReason("");
                }}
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

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(o) => {
          if (!o && !rejectMut.isPending) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent className="gap-0 p-0 sm:max-w-md" dir="rtl">
          <DialogHeader className="space-y-1 border-b border-border/60 px-5 py-4 text-right">
            <DialogTitle className="text-base">رد درخواست</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 px-5 py-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              دلیل رد برای شاگرد نمایش داده می‌شود.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">دلیل</Label>
              <Textarea
                id="reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="مثلاً ظرفیت تکمیل است…"
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 border-t border-border/60 px-5 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 sm:flex-none"
              disabled={rejectMut.isPending}
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="h-10 flex-1 sm:flex-none"
              disabled={rejectMut.isPending || !rejectReason.trim()}
              onClick={() => void submitReject()}
            >
              {rejectMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              رد درخواست
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
