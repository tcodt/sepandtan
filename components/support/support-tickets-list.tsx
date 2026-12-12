"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ChevronLeft,
  Inbox,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMyTickets } from "@/features/tickets/hooks";
import type { TicketStatus } from "@/features/tickets/types";
import { cn } from "@/lib/utils";
import { priorityLabel, statusClass, statusLabel } from "./support-labels";

function formatFaDate(iso: string) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SupportTicketsList() {
  const [status, setStatus] = useState<string>("all");
  const [page, setPage] = useState(1);

  const filters = useMemo(
    () => ({
      page,
      limit: 10,
      order: "desc" as const,
      ...(status !== "all" ? { status: status as TicketStatus } : {}),
    }),
    [page, status],
  );

  const { data, isLoading, isFetching, isError, refetch, error } =
    useMyTickets(filters);

  const tickets = data?.tickets ?? [];
  const pagination = data?.pagination;
  const limit = filters.limit ?? 10;
  const total = pagination?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
  const canPrev = page > 1 || Boolean(pagination?.prevPage);
  const canNext = page < totalPages || Boolean(pagination?.nextPage);

  return (
    <section className="space-y-4" aria-labelledby="my-tickets-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="my-tickets-heading"
            className="text-base font-bold text-foreground"
          >
            تیکت‌های من
          </h2>
          <p className="text-xs text-muted-foreground">
            پیگیری درخواست‌های پشتیبانی از حساب شما
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-35 rounded-xl text-xs">
              <SelectValue placeholder="وضعیت" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              <SelectItem value="PENDING">در انتظار</SelectItem>
              <SelectItem value="WAITING">در حال بررسی</SelectItem>
              <SelectItem value="RESOLVED">حل‌شده</SelectItem>
              <SelectItem value="CLOSED">بسته‌شده</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 rounded-xl"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="بروزرسانی"
          >
            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
          </Button>
          <Button asChild size="sm" className="h-9 rounded-xl gap-1.5">
            <Link href="/contact">
              <MessageSquarePlus className="size-4" />
              تیکت جدید
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          {error instanceof Error ? error.message : "خطا در دریافت تیکت‌ها"}
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              تلاش دوباره
            </Button>
          </div>
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-12 text-center">
          <Inbox className="size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-foreground">هنوز تیکتی نیست</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            از صفحه تماس یک درخواست پشتیبانی ثبت کن تا اینجا پیگیری شود.
          </p>
          <Button asChild className="mt-1 rounded-xl gap-1.5">
            <Link href="/contact">ثبت اولین تیکت</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-2">
          {tickets.map((t) => (
            <li key={t.id}>
              <Link
                href={`/support/${t.id}`}
                className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-card/90 p-3.5 transition-colors hover:border-primary/35 hover:bg-card sm:p-4"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-foreground">
                      {t.title || "بدون عنوان"}
                    </h3>
                    {!t.isUserRead ? (
                      <span
                        className="size-2 shrink-0 rounded-full bg-primary"
                        title="خوانده‌نشده"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "rounded-full border-0 text-[10px] font-medium ring-1",
                        statusClass(t.status),
                      )}
                    >
                      {statusLabel(t.status)}
                    </Badge>
                    <span>·</span>
                    <span>{priorityLabel(t.priority)}</span>
                    {t.trackingCode ? (
                      <>
                        <span>·</span>
                        <span className="font-mono" dir="ltr">
                          {t.trackingCode}
                        </span>
                      </>
                    ) : null}
                    <span className="hidden sm:inline">·</span>
                    <span className="w-full sm:w-auto">
                      {formatFaDate(t.updatedAt || t.createdAt)}
                    </span>
                  </div>
                </div>
                <ChevronLeft className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={!canPrev}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            قبلی
          </Button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {page.toLocaleString("fa-IR")}
            {total > 0 ? ` / ${totalPages.toLocaleString("fa-IR")}` : ""}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={!canNext}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
          </Button>
        </div>
      ) : null}
    </section>
  );
}
