"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Check,
  ExternalLink,
  Loader2,
  Medal,
  RefreshCw,
  Trophy,
  X,
  AlertTriangle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useAdminAchievements,
  useVerifyAchievement,
} from "@/features/admin/achievements/hooks/use-admin-achievements";
import type {
  AdminAchievement,
  AdminAchievementsFilters,
} from "@/features/admin/achievements/types";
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
  MEDAL: "مدال",
  TROPHY: "جام",
  TITLE: "عنوان",
  AWARD: "جایزه",
  RECORD: "رکورد",
  OTHER: "سایر",
};

const SCOPE_FA: Record<string, string> = {
  LOCAL: "محلی",
  NATIONAL: "ملی",
  INTERNATIONAL: "بین‌المللی",
  ACADEMIC: "آکادمیک",
  OTHER: "سایر",
};

function yearLabel(iso: string): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 4) || iso;
    return d.toLocaleDateString("fa-IR", { year: "numeric" });
  } catch {
    return iso.slice(0, 4) || "—";
  }
}

function TypeIcon({ type }: { type: string }) {
  if (type === "MEDAL") return <Medal className="size-4" />;
  if (type === "TROPHY") return <Trophy className="size-4" />;
  return <Award className="size-4" />;
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<AdminAchievement>();

export default function AdminAchievementsPage() {
  const [search, setSearch] = useState("");
  const [verified, setVerified] =
    useState<NonNullable<AdminAchievementsFilters["verified"]>>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const filters = useMemo<AdminAchievementsFilters>(
    () => ({
      page,
      limit: pageSize,
      order: "desc",
      search: search || undefined,
      verified,
    }),
    [page, pageSize, search, verified],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminAchievements(filters);
  const verifyMutation = useVerifyAchievement();

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;

  const verifyingId = verifyMutation.isPending
    ? (verifyMutation.variables?.id ?? null)
    : null;

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "achievement",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="دستاورد" />
          ),
          cell: ({ row }) => {
            const a = row.original;
            return (
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <TypeIcon type={String(a.type)} />
                </span>
                <div className="min-w-0 max-w-56">
                  <p className="truncate text-sm font-medium">{a.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {a.coachName ?? a.coachId}
                    {a.issuer ? ` · ${a.issuer}` : ""}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "meta",
          header: "نوع",
          cell: ({ row }) => {
            const a = row.original;
            return (
              <div className="space-y-0.5 text-[11px]">
                <p>{TYPE_FA[String(a.type)] ?? a.type}</p>
                <p className="text-muted-foreground">
                  {SCOPE_FA[String(a.scope)] ?? a.scope}
                  {" · "}
                  {yearLabel(a.year)}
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
                row.original.isVerified
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
              )}
            >
              {row.original.isVerified ? "تأییدشده" : "در انتظار"}
            </Badge>
          ),
        }),
        col.display({
          id: "doc",
          header: "مدرک",
          cell: ({ row }) => {
            const url = row.original.documentUrl;
            if (!url) {
              return (
                <span className="text-[11px] text-muted-foreground">—</span>
              );
            }
            return (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                مشاهده
                <ExternalLink className="size-3" />
              </a>
            );
          },
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const a = row.original;
            const busy = verifyingId === a.id;
            return (
              <div className="flex justify-end gap-0.5">
                {!a.isVerified ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-emerald-600"
                    disabled={busy || verifyMutation.isPending}
                    onClick={(e) => {
                      e.stopPropagation();
                      verifyMutation.mutate({ id: a.id, isVerified: true });
                    }}
                    aria-label="تأیید"
                  >
                    {busy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-rose-600"
                    disabled={busy || verifyMutation.isPending}
                    onClick={(e) => {
                      e.stopPropagation();
                      verifyMutation.mutate({ id: a.id, isVerified: false });
                    }}
                    aria-label="لغو تأیید"
                  >
                    {busy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <X className="size-3.5" />
                    )}
                  </Button>
                )}
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminAchievement>[],
    [verifyingId, verifyMutation],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Award className="size-5 text-primary" aria-hidden />
            دستاوردهای مربیان
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            تأیید مدارک و افتخارات ثبت‌شده توسط مربیان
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
            دریافت دستاوردها ناموفق بود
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
          searchPlaceholder="عنوان، مربی، صادرکننده…"
          toolbarLeft={
            <FilterChips
              value={verified}
              onChange={(v) => {
                setVerified(
                  v as NonNullable<AdminAchievementsFilters["verified"]>,
                );
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "UNVERIFIED", label: "در انتظار" },
                { id: "VERIFIED", label: "تأییدشده" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} مورد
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
          emptyTitle="دستاوردی یافت نشد"
        />
      )}
    </div>
  );
}
