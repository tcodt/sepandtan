"use client";

import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getCoachPlans, activateCoachPlanForUser } from "@/lib/api/coach-plans";
import { toast } from "sonner";
import type { Plan } from "@/lib/types/plan";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/use-media-query";
import { CheckCircle2, Loader2 } from "lucide-react";

const LEVEL_FA: Record<Plan["level"], string> = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};

function formatPrice(price?: number | null): string {
  if (price == null || price <= 0) return "رایگان / توافقی";
  return `${price.toLocaleString("fa-IR")} تومان`;
}

function formatDuration(plan: Plan): string {
  if (plan.durationWeeks) {
    return `${plan.durationWeeks.toLocaleString("fa-IR")} هفته`;
  }
  if (plan.durationDays) {
    return `${plan.durationDays.toLocaleString("fa-IR")} روز`;
  }
  return "مدت نامشخص";
}

type Props = {
  open: boolean;
  onClose: () => void;
  clientId: string;
  clientRelationId: string;
  coachUserId: string;
  onSuccess?: () => void;
};

export function AssignPlanSheet({
  open,
  onClose,
  clientId,
  coachUserId,
  onSuccess,
}: Props) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const selectedPlan = plans.find((p) => p.id === selectedId) ?? null;

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedId(null);
      setConfirmOpen(false);
      setSubmitting(false);
      return;
    }

    async function load() {
      setLoading(true);
      try {
        // بدون db.coaches — coachUserId همان شناسه مربی در store/session است
        const all = await getCoachPlans(coachUserId);
        setPlans(
          all.filter((p) => p.status === "published" || p.status === "active"),
        );
      } catch (err) {
        console.error(err);
        toast.error("خطا در بارگذاری برنامه‌ها");
        setPlans([]);
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [open, coachUserId]);

  const handleConfirmActivate = async () => {
    if (!selectedId) return;
    setSubmitting(true);

    try {
      await activateCoachPlanForUser(selectedId, clientId);
      toast.success("برنامه فعال شد", {
        description: "هنرجو از این لحظه برنامه را در داشبورد می‌بیند.",
      });
      setConfirmOpen(false);
      onSuccess?.();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "خطا در فعال‌سازی برنامه";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(v) => {
          if (!v) onClose();
        }}
      >
        <SheetContent
          side={isDesktop ? "right" : "bottom"}
          className={cn(
            "overflow-y-auto border-white/10 bg-muted p-4 md:p-8",
            "h-[75vh] rounded-t-3xl",
            "md:h-full md:w-120 md:max-w-full md:rounded-none md:rounded-l-3xl",
          )}
        >
          <SheetHeader className="space-y-1.5 text-right">
            <SheetTitle>اختصاص برنامه به هنرجو</SheetTitle>
            <SheetDescription>
              یک برنامه منتشرشده انتخاب کنید. پس از تأیید، برنامه فعلی هنرجو
              آرشیو و این برنامه فعال می‌شود.
            </SheetDescription>
          </SheetHeader>

          <div className="mt-5 space-y-4">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-xl bg-white/5"
                  />
                ))}
              </div>
            ) : plans.length === 0 ? (
              <div className="space-y-2 py-12 text-center">
                <p className="text-sm font-medium text-foreground">
                  برنامه منتشرشده‌ای ندارید
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  ابتدا از بخش برنامه‌ها یک برنامه بسازید و منتشر کنید.
                </p>
              </div>
            ) : (
              <div className="max-h-[45vh] space-y-2 overflow-y-auto md:max-h-[60vh]">
                {plans.map((plan) => {
                  const active = selectedId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedId(plan.id)}
                      className={cn(
                        "w-full rounded-xl border px-4 py-3.5 text-right transition-colors",
                        active
                          ? "border-primary bg-primary/10"
                          : "border-white/10 bg-white/5 hover:bg-white/8",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="truncate text-sm font-medium">
                            {plan.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDuration(plan)}
                            {plan.level
                              ? ` • ${LEVEL_FA[plan.level] ?? plan.level}`
                              : ""}
                          </p>
                          <p
                            className={cn(
                              "text-xs font-semibold",
                              plan.priceToman && plan.priceToman > 0
                                ? "text-emerald-500"
                                : "text-muted-foreground",
                            )}
                          >
                            {formatPrice(plan.priceToman)}
                          </p>
                        </div>
                        {active ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedPlan ? (
              <div className="space-y-1.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  برنامه انتخاب‌شده
                </p>
                <p className="text-sm font-semibold">{selectedPlan.title}</p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <Badge variant="secondary" className="text-[10px]">
                    {formatDuration(selectedPlan)}
                  </Badge>
                  {selectedPlan.level ? (
                    <Badge variant="secondary" className="text-[10px]">
                      {LEVEL_FA[selectedPlan.level]}
                    </Badge>
                  ) : null}
                </div>
              </div>
            ) : null}

            <Button
              className="h-11 w-full font-semibold"
              disabled={!selectedId || submitting || loading}
              onClick={() => setConfirmOpen(true)}
            >
              {selectedId ? "ادامه و تأیید فعال‌سازی" : "یک برنامه انتخاب کنید"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="max-w-sm rounded-2xl">
          <AlertDialogHeader className="space-y-2 text-right">
            <AlertDialogTitle>فعال‌سازی برنامه؟</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-right text-sm text-muted-foreground">
                <p>
                  برنامه فعلی هنرجو (اگر داشته باشد) آرشیو می‌شود و این برنامه
                  فعال می‌شود.
                </p>
                {selectedPlan ? (
                  <div className="space-y-1 rounded-lg bg-muted/60 px-3 py-2.5 text-foreground">
                    <p className="text-sm font-medium">{selectedPlan.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDuration(selectedPlan)}
                    </p>
                  </div>
                ) : null}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse">
            <AlertDialogCancel disabled={submitting}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={submitting}
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmActivate();
              }}
              className="gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  در حال فعال‌سازی…
                </>
              ) : (
                "بله، فعال کن"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
