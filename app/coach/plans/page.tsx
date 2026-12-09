"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Utensils,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { CoachEmptyState } from "@/components/coach/empty-states";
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

function PlanCard({
  plan,
  busy,
  onTogglePublish,
  onDelete,
}: {
  plan: CoachTemplatePlan;
  busy: boolean;
  onTogglePublish: () => void;
  onDelete: () => void;
}) {
  const KindIcon = plan.kind === "workout" ? Dumbbell : Utensils;
  const cover = plan.coverImage[0];

  return (
    <Card
      className={cn(
        "overflow-hidden border-border/60 transition-colors",
        busy && "opacity-70",
      )}
    >
      <CardContent className="flex flex-col gap-3 p-0 sm:flex-row">
        <div className="relative h-36 w-full shrink-0 bg-muted sm:h-auto sm:w-32">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full min-h-28 items-center justify-center text-muted-foreground">
              <KindIcon className="size-8 opacity-40" />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{plan.title}</p>
              {plan.description ? (
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {plan.description}
                </p>
              ) : null}
            </div>
            <Badge
              variant="outline"
              className={cn(
                "shrink-0 gap-1 text-[10px]",
                plan.isPublished
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
              )}
            >
              {plan.isPublished ? (
                <CheckCircle2 className="size-3" />
              ) : (
                <Clock className="size-3" />
              )}
              {plan.isPublished ? "منتشرشده" : "پیش‌نویس"}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <KindIcon className="size-3" />
              {plan.kind === "workout" ? "تمرین" : "تغذیه"}
            </span>
            <span>{formatPrice(plan.price)}</span>
            {plan.durationWeeks != null ? (
              <span>{plan.durationWeeks.toLocaleString("fa-IR")} هفته</span>
            ) : null}
          </div>

          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <Button size="sm" variant="outline" className="h-9" asChild>
              <Link href={`/coach/plans/${plan.id}/edit?kind=${plan.kind}`}>
                ویرایش
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9"
              disabled={busy}
              onClick={onTogglePublish}
            >
              {plan.isPublished ? "لغو انتشار" : "انتشار"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9 text-destructive hover:text-destructive"
              disabled={busy}
              onClick={onDelete}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CoachPlansPage() {
  const [kind, setKind] = useState<KindFilter>("all");
  const [published, setPublished] = useState<PubFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<CoachTemplatePlan | null>(
    null,
  );

  const filters = useMemo(
    () => ({ kind, published, limit: 50 }),
    [kind, published],
  );

  const listQ = useMyTemplatePlans(filters);
  const deleteMut = useDeleteTemplatePlan();
  const publishMut = useTogglePublishTemplatePlan();

  const items = listQ.data ?? [];
  const busyId = deleteMut.isPending
    ? deleteMut.variables?.id
    : publishMut.isPending
      ? publishMut.variables?.id
      : null;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-4 px-4 py-5 sm:space-y-5 sm:px-6 sm:py-7"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">برنامه‌های من</h1>
          <p className="text-xs text-muted-foreground">
            قالب‌های تمرین و تغذیه — همگام با سرور
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9"
            onClick={() => void listQ.refetch()}
            disabled={listQ.isFetching}
          >
            <RefreshCw
              className={cn("size-3.5", listQ.isFetching && "animate-spin")}
            />
          </Button>
          <Button asChild size="sm" className="h-9 gap-1.5">
            <Link href="/coach/plans/new">
              <Plus className="size-4" />
              برنامه جدید
            </Link>
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="نوع">
          {(
            [
              ["all", "همه"],
              ["workout", "تمرین"],
              ["diet", "تغذیه"],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              size="sm"
              variant={kind === id ? "default" : "outline"}
              className="h-8 text-xs"
              onClick={() => setKind(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="وضعیت انتشار"
        >
          {(
            [
              ["all", "همه"],
              ["draft", "پیش‌نویس"],
              ["published", "منتشر"],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              size="sm"
              variant={published === id ? "default" : "outline"}
              className="h-8 text-xs"
              onClick={() => setPublished(id)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {listQ.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-sm font-medium text-destructive">
              دریافت برنامه‌ها ناموفق بود
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void listQ.refetch()}
            >
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <CoachEmptyState type="plans" />
      ) : (
        <ul className="space-y-3">
          {items.map((plan) => (
            <li key={`${plan.kind}-${plan.id}`}>
              <PlanCard
                plan={plan}
                busy={busyId === plan.id}
                onTogglePublish={() =>
                  publishMut.mutate({ id: plan.id, kind: plan.kind })
                }
                onDelete={() => setDeleteTarget(plan)}
              />
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>حذف برنامه؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» برای همیشه حذف می‌شود.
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
                deleteMut.mutate(
                  { id: deleteTarget.id, kind: deleteTarget.kind },
                  {
                    onSuccess: () => setDeleteTarget(null),
                  },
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
