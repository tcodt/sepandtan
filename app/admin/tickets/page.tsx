"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Archive,
  Flame,
  ArrowUp,
  Minus,
  CircleAlert,
  ExternalLink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminTickets,
  useTicketStats,
} from "@/features/admin/tickets/hooks/use-admin-tickets";
import type {
  AdminTicketListItem,
  TicketPriority,
  TicketStatus,
} from "@/features/admin/tickets/types";

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  WAITING: "در حال بررسی",
  RESOLVED: "حل‌شده",
  CLOSED: "بسته",
};

const STATUS_STYLES: Record<string, string> = {
  PENDING:
    "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-400",
  WAITING: "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-400",
  RESOLVED:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-400",
  CLOSED: "bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:text-zinc-400",
};

const STATUS_ICON: Record<string, typeof Clock> = {
  PENDING: Clock,
  WAITING: MessageSquare,
  RESOLVED: CheckCircle2,
  CLOSED: Archive,
};

const PRIORITY_LABEL: Record<string, string> = {
  LOW: "کم",
  MEDIUM: "متوسط",
  HIGH: "زیاد",
  URGENT: "فوری",
  CRITICAL: "بحرانی",
};

const PRIORITY_STYLES: Record<string, string> = {
  LOW: "bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:text-zinc-400",
  MEDIUM: "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-400",
  HIGH: "bg-orange-500/10 text-orange-700 border-orange-500/25 dark:text-orange-400",
  URGENT: "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-400",
  CRITICAL:
    "bg-rose-500/15 text-rose-800 border-rose-500/40 dark:text-rose-300",
};

const PRIORITY_ICON: Record<string, typeof Flame> = {
  LOW: Minus,
  MEDIUM: Minus,
  HIGH: ArrowUp,
  URGENT: Flame,
  CRITICAL: CircleAlert,
};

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

function StatusBadge({ status }: { status: string }) {
  const key = status.toUpperCase();
  const Icon = STATUS_ICON[key] ?? MessageSquare;
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 text-[10px] font-medium",
        STATUS_STYLES[key] ?? "border-border",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {STATUS_LABEL[key] ?? status}
    </Badge>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const key = priority.toUpperCase();
  const Icon = PRIORITY_ICON[key] ?? Minus;
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 text-[10px] font-medium",
        PRIORITY_STYLES[key] ?? "border-border",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {PRIORITY_LABEL[key] ?? priority}
    </Badge>
  );
}

const col = createDataTableColumnHelper<AdminTicketListItem>();

export default function AdminTicketsPage() {
  const router = useRouter();
  const [status, setStatus] = useState<TicketStatus | "ALL">("ALL");
  const [priority, setPriority] = useState<TicketPriority | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const filters = useMemo(
    () => ({
      status,
      priority,
      search: search || undefined,
      page,
      limit: pageSize,
      order: "desc" as const,
    }),
    [status, priority, search, page, pageSize],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminTickets(filters);
  const { data: stats, isLoading: statsLoading } = useTicketStats();

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "ticket",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="تیکت" />
          ),
          cell: ({ row }) => {
            const t = row.original;
            return (
              <div className="min-w-0 max-w-[16rem]">
                <p className="truncate text-sm font-medium">{t.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {t.trackingCode ? (
                    <span className="font-mono" dir="ltr">
                      {t.trackingCode}
                    </span>
                  ) : (
                    "—"
                  )}
                  {" · "}
                  {formatDate(t.createdAt)}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "user",
          header: "کاربر",
          cell: ({ row }) => (
            <span className="text-xs">{row.original.userName ?? "—"}</span>
          ),
        }),
        col.accessor("status", {
          header: "وضعیت",
          cell: ({ row }) => (
            <StatusBadge status={String(row.original.status)} />
          ),
        }),
        col.accessor("priority", {
          header: "اولویت",
          cell: ({ row }) => (
            <PriorityBadge priority={String(row.original.priority)} />
          ),
        }),
        col.display({
          id: "order",
          header: "سفارش",
          cell: ({ row }) => {
            const o = row.original.orderNumber;
            return o ? (
              <span className="font-mono text-[11px]" dir="ltr">
                {o}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">—</span>
            );
          },
        }),
        col.display({
          id: "read",
          header: "خوانده",
          cell: ({ row }) => (
            <span className="text-[11px] text-muted-foreground">
              {row.original.isUserRead ? "بله" : "خیر"}
            </span>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8"
              asChild
              onClick={(e) => e.stopPropagation()}
            >
              <Link
                href={`/admin/tickets/${row.original.id}`}
                aria-label="مشاهده تیکت"
              >
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          ),
        }),
      ]) as AppColumnDef<AdminTicketListItem>[],
    [],
  );

  const hasFilters = status !== "ALL" || priority !== "ALL" || Boolean(search);

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <MessageSquare className="size-5 text-primary" aria-hidden />
            تیکت‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            پشتیبانی کاربران — مشاهده و پیگیری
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

      {/* Compact stats */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {(
          [
            { key: "total", label: "کل" },
            { key: "pending", label: "در انتظار" },
            { key: "waiting", label: "بررسی" },
            { key: "resolved", label: "حل‌شده" },
            { key: "closed", label: "بسته" },
          ] as const
        ).map((s) => (
          <div
            key={s.key}
            className="rounded-xl border border-border/60 bg-card px-3 py-2 text-center"
          >
            <p className="text-[10px] text-muted-foreground">{s.label}</p>
            <p className="text-sm font-semibold tabular-nums">
              {statsLoading
                ? "…"
                : (stats?.[s.key] ?? 0).toLocaleString("fa-IR")}
            </p>
          </div>
        ))}
      </div>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت تیکت‌ها ناموفق بود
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
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="عنوان، کد پیگیری…"
          toolbarLeft={
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterChips
                value={status}
                onChange={(v) => {
                  setStatus(v as TicketStatus | "ALL");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه وضعیت" },
                  { id: "PENDING", label: "در انتظار" },
                  { id: "WAITING", label: "بررسی" },
                  { id: "RESOLVED", label: "حل‌شده" },
                  { id: "CLOSED", label: "بسته" },
                ]}
              />
              <FilterChips
                value={priority}
                onChange={(v) => {
                  setPriority(v as TicketPriority | "ALL");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه اولویت" },
                  { id: "LOW", label: "کم" },
                  { id: "MEDIUM", label: "متوسط" },
                  { id: "HIGH", label: "زیاد" },
                  { id: "URGENT", label: "فوری" },
                  { id: "CRITICAL", label: "بحرانی" },
                ]}
              />
              {hasFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setStatus("ALL");
                    setPriority("ALL");
                    setSearch("");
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
              {total.toLocaleString("fa-IR")} تیکت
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
          emptyTitle="تیکتی یافت نشد"
          emptyDescription="فیلتر یا جستجو را تغییر دهید."
          onRowClick={(row) => {
            router.push(`/admin/tickets/${row.original.id}`);
          }}
        />
      )}
    </div>
  );
}
