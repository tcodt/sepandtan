/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Inbox,
  Loader2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Wallet,
  PackageCheck,
  AlertCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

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

function initialsOf(name: string | null | undefined) {
  if (!name) return "ه";
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("") || "ه"
  );
}

/* -------------------------------------------------------------------------- */
/* Stat card                                                                  */
/* -------------------------------------------------------------------------- */

function StatCard({
  icon: Icon,
  label,
  value,
  gradient,
  iconClass,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number;
  gradient: string;
  iconClass: string;
}) {
  return (
    <Card className="overflow-hidden border-border/70">
      <CardContent className="relative p-3.5 sm:p-4">
        <div
          className={cn(
            "pointer-events-none absolute inset-0 bg-linear-to-br opacity-80",
            gradient,
          )}
          aria-hidden
        />
        <div className="relative flex items-center gap-3">
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl bg-background/70 shadow-inner",
              iconClass,
            )}
          >
            <Icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">{label}</p>
            <p className="text-xl font-bold tabular-nums tracking-tight sm:text-2xl">
              {value.toLocaleString("fa-IR")}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Request card                                                               */
/* -------------------------------------------------------------------------- */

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
  const name = item.clientName ?? item.client?.name ?? "هنرجو";
  const avatar = item.client?.avatar ?? null;

  return (
    <article
      className={cn(
        "group overflow-hidden rounded-2xl border border-border/70 bg-card transition-all",
        "hover:border-primary/30 hover:shadow-md hover:shadow-primary/5",
      )}
    >
      <div className="h-1 bg-linear-to-l from-primary/80 via-emerald-500/60 to-transparent opacity-70 transition-opacity group-hover:opacity-100" />
      <div className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <Avatar className="size-11 border border-border/60 shadow-sm">
            {avatar ? <AvatarImage src={avatar} alt={name} /> : null}
            <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
              {initialsOf(name)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1 space-y-1">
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
              <span className="text-[11px] text-muted-foreground">
                {formatDate(item.createdAt)}
              </span>
            </div>
            <h2 className="truncate text-sm font-bold sm:text-base">{name}</h2>
            {item.note ? (
              <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {item.note}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground/70">بدون یادداشت</p>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9 shrink-0 rounded-xl"
            asChild
          >
            <Link href={`/coach/requests/${item.id}`}>
              جزئیات
              <ChevronLeft className="ms-1 size-3.5 opacity-60" aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {item.workoutTemplateId ? (
            <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground">
              برنامه تمرینی
            </span>
          ) : null}
          {item.dietTemplateId ? (
            <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground">
              برنامه غذایی
            </span>
          ) : null}
          {item.payableUntil && item.status === "ACCEPTED" ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] text-amber-800 dark:text-amber-300">
              <Clock className="size-3" aria-hidden />
              مهلت پرداخت: {formatDate(item.payableUntil)}
            </span>
          ) : null}
          {item.images?.length ? (
            <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground">
              {item.images.length.toLocaleString("fa-IR")} تصویر
            </span>
          ) : null}
        </div>

        {isPending ? (
          <div className="flex flex-wrap gap-2 pt-0.5">
            <Button
              type="button"
              size="sm"
              className="h-9 flex-1 rounded-xl sm:flex-none"
              disabled={busy}
              onClick={onAccept}
            >
              {busy ? (
                <Loader2 className="me-1.5 size-3.5 animate-spin" aria-hidden />
              ) : (
                <CheckCircle2 className="me-1.5 size-3.5" aria-hidden />
              )}
              پذیرش
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 flex-1 rounded-xl text-destructive hover:text-destructive sm:flex-none"
              disabled={busy}
              onClick={onReject}
            >
              <XCircle className="me-1.5 size-3.5" aria-hidden />
              رد
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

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

  const items = useMemo(() => listQ.data?.data ?? [], [listQ.data?.data]);
  const pagination = listQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;
  const busy = acceptMut.isPending || rejectMut.isPending;

  /** Counts from current page — lightweight UX signal (not global totals). */
  const pageStats = useMemo(() => {
    let pending = 0;
    let paid = 0;
    let delivered = 0;
    for (const it of items) {
      if (it.status === "PENDING") pending += 1;
      if (it.status === "PAID") paid += 1;
      if (it.status === "DELIVERED") delivered += 1;
    }
    return { pending, paid, delivered, total };
  }, [items, total]);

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
    <div dir="rtl" className="mx-auto w-full max-w-4xl space-y-5 sm:space-y-6">
      {/* Hero */}
      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden
        >
          <div className="absolute -inset-e-16 -top-16 size-48 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -inset-s-10 bottom-0 size-40 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-amber-500 to-orange-400" />
        </div>

        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-inner">
              <ClipboardList className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                درخواست‌های برنامه
              </h1>
              <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                درخواست‌های هنرجویان را بررسی کن، بپذیر یا رد کن. بعد از پذیرش،
                هنرجو مهلت پرداخت دارد و پس از پرداخت می‌توانی برنامه بسازی.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 shrink-0 self-start rounded-xl sm:self-center"
            onClick={() => void listQ.refetch()}
            disabled={listQ.isFetching}
            aria-label="بروزرسانی"
          >
            <RefreshCw
              className={cn("size-4", listQ.isFetching && "animate-spin")}
            />
          </Button>
        </div>
      </header>

      {/* Stats (page-level signals) */}
      {!listQ.isLoading && !listQ.isError ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <StatCard
            icon={Inbox}
            label="کل در این فیلتر"
            value={pageStats.total}
            gradient="from-primary/20 to-primary/5"
            iconClass="text-primary"
          />
          <StatCard
            icon={Clock}
            label="در انتظار (صفحه)"
            value={pageStats.pending}
            gradient="from-amber-500/20 to-amber-500/5"
            iconClass="text-amber-600 dark:text-amber-400"
          />
          <StatCard
            icon={Wallet}
            label="پرداخت‌شده (صفحه)"
            value={pageStats.paid}
            gradient="from-violet-500/20 to-violet-500/5"
            iconClass="text-violet-600 dark:text-violet-400"
          />
          <StatCard
            icon={PackageCheck}
            label="تحویل‌شده (صفحه)"
            value={pageStats.delivered}
            gradient="from-emerald-500/20 to-emerald-500/5"
            iconClass="text-emerald-600 dark:text-emerald-400"
          />
        </div>
      ) : null}

      {/* Filters */}
      <div
        className="flex flex-wrap gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="فیلتر وضعیت"
      >
        {STATUS_CHIPS.map((chip) => {
          const active = status === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatus(chip.id)}
              className={cn(
                "h-9 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border/80 bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      {listQ.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <AlertCircle className="size-8 text-destructive/70" aria-hidden />
            <p className="text-sm font-semibold text-destructive">
              دریافت درخواست‌ها ممکن نشد
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {listQ.error instanceof Error
                ? listQ.error.message
                : "لطفاً دوباره تلاش کن."}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => void listQ.refetch()}
            >
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
              <Inbox className="size-7 text-muted-foreground/60" aria-hidden />
            </span>
            <p className="text-sm font-semibold">درخواستی نیست</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              با این فیلتر موردی پیدا نشد. فیلتر دیگری را امتحان کن یا کمی بعد
              دوباره چک کن.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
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

      {/* Pagination */}
      {!listQ.isLoading && !listQ.isError && totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 rounded-xl"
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
            className="size-9 rounded-xl"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="صفحه بعد"
          >
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      ) : null}

      {/* Reject dialog */}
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
            <p className="text-xs leading-relaxed text-muted-foreground">
              دلیل رد برای هنرجو نمایش داده می‌شود. واضح و محترمانه بنویس.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">دلیل</Label>
              <Textarea
                id="reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="مثلاً ظرفیت تکمیل است…"
                className="resize-none rounded-xl"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 border-t border-border/60 px-5 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 rounded-xl sm:flex-none"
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
              className="h-10 flex-1 rounded-xl sm:flex-none"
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
