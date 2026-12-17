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
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) {
      return d.toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    return d.toLocaleDateString("fa-IR", {
      month: "short",
      day: "numeric",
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
      limit: 20,
      order: "desc" as const,
      ...(status !== "all" ? { status: status as TicketStatus } : {}),
    }),
    [page, status],
  );

  const { data, isLoading, isFetching, isError, refetch, error } =
    useMyTickets(filters);

  const tickets = data?.tickets ?? [];
  const pagination = data?.pagination;
  const limit = filters.limit ?? 20;
  const total = pagination?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <section
      className="flex min-h-0 flex-1 flex-col"
      aria-label="فهرست تیکت‌ها"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-full rounded-xl sm:w-44">
            <SelectValue placeholder="وضعیت" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه</SelectItem>
            <SelectItem value="PENDING">در انتظار</SelectItem>
            <SelectItem value="WAITING">در حال بررسی</SelectItem>
            <SelectItem value="RESOLVED">حل‌شده</SelectItem>
            <SelectItem value="CLOSED">بسته</SelectItem>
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
        <Button asChild size="sm" className="ms-auto h-9 rounded-xl gap-1.5">
          <Link href="/support/new">
            <MessageSquarePlus className="size-4" />
            گفتگوی جدید
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center py-20">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive">
            {error instanceof Error
              ? error.message
              : "بارگذاری تیکت‌ها ناموفق بود"}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={() => void refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border px-4 py-16 text-center">
          <Inbox className="size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium">هنوز تیکتی ندارید</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            با ثبت درخواست، گفتگو با پشتیبانی اینجا نمایش داده می‌شود.
          </p>
          <Button asChild className="mt-1 h-10 rounded-xl gap-1.5">
            <Link href="/support/new">
              <MessageSquarePlus className="size-4" />
              شروع گفتگو
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card">
          {tickets.map((t) => (
            <li key={t.id}>
              <Link
                href={`/support/${t.id}`}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 transition-colors sm:px-4",
                  "hover:bg-muted/50 active:bg-muted/70",
                  !t.isUserRead && "bg-primary/5",
                )}
              >
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    !t.isUserRead
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {(t.title || "ت").slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        "truncate text-sm",
                        !t.isUserRead ? "font-bold" : "font-medium",
                      )}
                    >
                      {t.title || "بدون عنوان"}
                    </span>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      {formatFaDate(t.updatedAt || t.createdAt)}
                    </span>
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <Badge
                      className={cn(
                        "rounded-full border-0 px-1.5 py-0 text-[10px]",
                        statusClass(t.status),
                      )}
                    >
                      {statusLabel(t.status)}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {priorityLabel(t.priority)}
                    </span>
                    {t.trackingCode ? (
                      <span
                        dir="ltr"
                        className="font-mono text-[10px] text-muted-foreground"
                      >
                        {t.trackingCode}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground/60" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-xl"
            disabled={!canPrev}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            قبلی
          </Button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {page.toLocaleString("fa-IR")} /{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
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
