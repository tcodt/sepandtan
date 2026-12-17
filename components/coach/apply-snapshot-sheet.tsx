"use client";

/**
 * C4 — Apply published template snapshot onto a coach user-plan.
 * Uses real APIs only:
 *  GET template list + GET template detail
 *  PUT /user-plan/coach/{id}/snapshot/workout|diet
 */

import { useMemo, useState } from "react";
import { CheckCircle2, Dumbbell, Loader2, Utensils } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMyTemplatePlans } from "@/features/coach/plans/hooks";
import type { CoachTemplatePlan, PlanKind } from "@/features/coach/plans/types";
import { useApplyTemplateSnapshot } from "@/features/user-plan/snapshot-hooks";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/use-media-query";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Coach-side user-plan id (GET /user-plan/coach/{id}) */
  userPlanId: string;
  /** Optional: prefilter templates */
  preferredKind?: PlanKind | "all";
  onSuccess?: () => void;
};

function formatPrice(n: number): string {
  if (n <= 0) return "رایگان";
  return `${n.toLocaleString("fa-IR")} تومان`;
}

export function ApplySnapshotSheet({
  open,
  onClose,
  userPlanId,
  preferredKind = "all",
  onSuccess,
}: Props) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [kindFilter, setKindFilter] = useState<PlanKind | "all">(
    preferredKind === "all" ? "all" : preferredKind,
  );
  const [selected, setSelected] = useState<CoachTemplatePlan | null>(null);

  const listQ = useMyTemplatePlans({
    kind: kindFilter,
    published: "published",
    limit: 50,
  });

  const applyMut = useApplyTemplateSnapshot();

  const items = useMemo(() => listQ.data ?? [], [listQ.data]);

  const onOpenChange = (v: boolean) => {
    if (!v) {
      setSelected(null);
      onClose();
    }
  };

  const onApply = async () => {
    if (!selected || !userPlanId) return;
    try {
      await applyMut.mutateAsync({
        userPlanId,
        templateId: selected.id,
        kind: selected.kind,
      });
      onSuccess?.();
      onClose();
      setSelected(null);
    } catch {
      /* toast in hook */
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className={cn(
          "overflow-y-auto border-border bg-background p-4 md:p-6",
          "h-[80vh] rounded-t-3xl",
          "md:h-full md:w-md md:max-w-full md:rounded-none md:rounded-s-3xl",
        )}
        dir="rtl"
      >
        <SheetHeader className="space-y-1.5 text-right">
          <SheetTitle>اعمال قالب روی برنامه هنرجو</SheetTitle>
          <SheetDescription>
            یک قالب منتشرشده انتخاب کن. ساختار فاز/روز از همان قالب روی اسنپ‌شات
            برنامه هنرجو نوشته می‌شود (API واقعی snapshot).
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4">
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
                type="button"
                size="sm"
                variant={kindFilter === id ? "default" : "outline"}
                className="h-8 rounded-xl text-xs"
                onClick={() => {
                  setKindFilter(id);
                  setSelected(null);
                }}
              >
                {label}
              </Button>
            ))}
          </div>

          {listQ.isLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : listQ.isError ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center text-sm text-destructive">
              دریافت قالب‌ها ناموفق بود
              <div className="mt-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => void listQ.refetch()}
                >
                  تلاش دوباره
                </Button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-4 py-12 text-center">
              <p className="text-sm font-medium">قالب منتشرشده‌ای نیست</p>
              <p className="mt-1 text-xs text-muted-foreground">
                از بخش برنامه‌ها قالب بساز، فاز اضافه کن و منتشر کن.
              </p>
            </div>
          ) : (
            <ul className="max-h-[45vh] space-y-2 overflow-y-auto md:max-h-[55vh]">
              {items.map((plan) => {
                const active =
                  selected?.id === plan.id && selected.kind === plan.kind;
                const KindIcon = plan.kind === "workout" ? Dumbbell : Utensils;
                return (
                  <li key={`${plan.kind}-${plan.id}`}>
                    <button
                      type="button"
                      onClick={() => setSelected(plan)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-start transition-colors",
                        active
                          ? "border-primary bg-primary/10"
                          : "border-border/70 bg-card hover:border-primary/30 hover:bg-primary/5",
                      )}
                    >
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                        <KindIcon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block truncate text-sm font-semibold">
                          {plan.title}
                        </span>
                        <span className="flex flex-wrap gap-1.5">
                          <Badge variant="secondary" className="text-[10px]">
                            {plan.kind === "workout" ? "تمرین" : "تغذیه"}
                          </Badge>
                          {plan.durationWeeks != null ? (
                            <Badge variant="outline" className="text-[10px]">
                              {plan.durationWeeks.toLocaleString("fa-IR")} هفته
                            </Badge>
                          ) : null}
                          <span className="text-[11px] text-muted-foreground">
                            {formatPrice(plan.price)}
                          </span>
                        </span>
                      </span>
                      {active ? (
                        <CheckCircle2 className="mt-1 size-5 shrink-0 text-primary" />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {selected ? (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 px-3.5 py-3">
              <p className="text-[11px] text-muted-foreground">
                قالب انتخاب‌شده
              </p>
              <p className="text-sm font-semibold">{selected.title}</p>
            </div>
          ) : null}

          <Button
            type="button"
            className="h-11 w-full rounded-xl font-semibold"
            disabled={!selected || applyMut.isPending || !userPlanId}
            onClick={() => void onApply()}
          >
            {applyMut.isPending ? (
              <Loader2 className="me-2 size-4 animate-spin" />
            ) : null}
            {selected ? "اعمال اسنپ‌شات" : "یک قالب انتخاب کنید"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
