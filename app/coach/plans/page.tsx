"use client";

/**
 * Coach plans list — compact, manageable (not endless tall cards)
 * SepandTan UI · real swagger APIs · production Persian copy
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Utensils,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  useDeleteTemplatePlan,
  useMyTemplatePlans,
  useTogglePublishTemplatePlan,
} from "@/features/coach/plans/hooks";
import type { CoachTemplatePlan, PlanKind } from "@/features/coach/plans/types";
import { cn } from "@/lib/utils";

type KindFilter = "all" | PlanKind;
type PubFilter = "all" | "published" | "draft";

function formatPrice(n: number): string {
  if (n <= 0) return "رایگان";
  return `${n.toLocaleString("fa-IR")} تومان`;
}

export default function CoachPlansPage() {
  const [kind, setKind] = useState<KindFilter>("all");
  const [published, setPublished] = useState<PubFilter>("all");
  const [query, setQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CoachTemplatePlan | null>(
    null,
  );

  const filters = useMemo(
    () => ({ kind, published, limit: 100 }),
    [kind, published],
  );

  const listQ = useMyTemplatePlans(filters);
  const deleteMut = useDeleteTemplatePlan();
  const publishMut = useTogglePublishTemplatePlan();

  const items = useMemo(() => {
    const all = listQ.data ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q),
    );
  }, [listQ.data, query]);

  const busyId = deleteMut.isPending
    ? deleteMut.variables?.id
    : publishMut.isPending
      ? publishMut.variables?.id
      : null;

  const counts = useMemo(() => {
    const all = listQ.data ?? [];
    return {
      total: all.length,
      workout: all.filter((p) => p.kind === "workout").length,
      diet: all.filter((p) => p.kind === "diet").length,
      published: all.filter((p) => p.isPublished).length,
    };
  }, [listQ.data]);

  return (
    <div dir="rtl" className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-5">
      {/* Compact header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <FileText className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">
              برنامه‌های من
            </h1>
            <p className="text-xs text-muted-foreground">
              {(counts.total || 0).toLocaleString("fa-IR")} برنامه ·{" "}
              {counts.published.toLocaleString("fa-IR")} منتشرشده
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 rounded-xl"
            onClick={() => void listQ.refetch()}
            disabled={listQ.isFetching}
            aria-label="به‌روزرسانی"
          >
            <RefreshCw
              className={cn("size-4", listQ.isFetching && "animate-spin")}
            />
          </Button>
          <Button asChild className="h-10 gap-1.5 rounded-xl">
            <Link href="/coach/plans/new">
              <Plus className="size-4" />
              جدید
            </Link>
          </Button>
        </div>
      </header>

      {/* Search + filters in one bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-border/70 bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-10 rounded-xl border-0 bg-muted/40 ps-9 shadow-none focus-visible:ring-1"
            placeholder="جستجو در عنوان…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "همه"],
              ["workout", "تمرین"],
              ["diet", "تغذیه"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={cn(
                "h-8 rounded-full border px-3 text-xs font-medium transition-colors",
                kind === id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
              {id === "workout" && counts.workout > 0
                ? ` ${counts.workout.toLocaleString("fa-IR")}`
                : null}
              {id === "diet" && counts.diet > 0
                ? ` ${counts.diet.toLocaleString("fa-IR")}`
                : null}
            </button>
          ))}
          <span className="mx-0.5 hidden h-8 w-px bg-border sm:inline-block" />
          {(
            [
              ["all", "همه وضعیت"],
              ["draft", "پیش‌نویس"],
              ["published", "منتشر"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPublished(id)}
              className={cn(
                "h-8 rounded-full border px-3 text-xs font-medium transition-colors",
                published === id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {listQ.isLoading ? (
        <div className="space-y-2" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت برنامه‌ها ممکن نشد
            </p>
            <Button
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
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <FileText className="size-8 text-muted-foreground/50" />
            <p className="text-sm font-semibold">
              {query.trim() ? "نتیجه‌ای پیدا نشد" : "برنامه‌ای نیست"}
            </p>
            <p className="max-w-xs text-xs text-muted-foreground">
              {query.trim()
                ? "عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
                : "اولین برنامه تمرین یا تغذیه را بسازید."}
            </p>
            {!query.trim() ? (
              <Button asChild className="h-10 gap-1.5 rounded-xl">
                <Link href="/coach/plans/new">
                  <Plus className="size-4" />
                  برنامه جدید
                </Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-card">
          {items.map((plan) => {
            const KindIcon = plan.kind === "workout" ? Dumbbell : Utensils;
            const busy = busyId === plan.id;
            return (
              <li
                key={`${plan.kind}-${plan.id}`}
                className={cn(
                  "flex flex-col gap-2 px-3 py-3 transition-colors sm:flex-row sm:items-center sm:gap-3 sm:px-4",
                  "hover:bg-muted/30",
                  busy && "opacity-60",
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      plan.kind === "workout"
                        ? "bg-primary/10 text-primary"
                        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                    )}
                  >
                    <KindIcon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/coach/plans/${plan.id}/edit?kind=${plan.kind}`}
                        className="truncate text-sm font-semibold hover:text-primary"
                      >
                        {plan.title}
                      </Link>
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 shrink-0 rounded-full text-[10px]",
                          plan.isPublished
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                        )}
                      >
                        {plan.isPublished ? (
                          <CheckCircle2 className="me-0.5 size-2.5" />
                        ) : (
                          <Clock className="me-0.5 size-2.5" />
                        )}
                        {plan.isPublished ? "منتشر" : "پیش‌نویس"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {plan.kind === "workout" ? "تمرین" : "تغذیه"}
                      {" · "}
                      {formatPrice(plan.price)}
                      {plan.durationWeeks != null
                        ? ` · ${plan.durationWeeks.toLocaleString("fa-IR")} هفته`
                        : null}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-lg px-2.5 text-xs"
                    asChild
                  >
                    <Link
                      href={`/coach/plans/${plan.id}/edit?kind=${plan.kind}`}
                    >
                      ویرایش
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 rounded-lg px-2.5 text-xs"
                    disabled={busy}
                    onClick={() =>
                      publishMut.mutate({ id: plan.id, kind: plan.kind })
                    }
                  >
                    {busy && publishMut.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : plan.isPublished ? (
                      "لغو انتشار"
                    ) : (
                      "انتشار"
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-destructive hover:text-destructive"
                    disabled={busy}
                    aria-label="حذف"
                    onClick={() => setDeleteTarget(plan)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="rounded-2xl sm:max-w-md">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>حذف برنامه</AlertDialogTitle>
            <AlertDialogDescription className="text-right leading-relaxed">
              {deleteTarget
                ? `برنامه «${deleteTarget.title}» حذف می‌شود و قابل بازگشت نیست.`
                : "این برنامه حذف می‌شود."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:justify-start">
            <AlertDialogCancel
              className="rounded-xl"
              disabled={deleteMut.isPending}
            >
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending || !deleteTarget}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                deleteMut.mutate(
                  { id: deleteTarget.id, kind: deleteTarget.kind },
                  { onSettled: () => setDeleteTarget(null) },
                );
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
