/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Plan structure editor — timeline + table UX redesign
 * Workout/Diet phases · days · exercises/meals · catalog library
 * Rules: Shadcn Select · AlertDialog · RTL · no em-dash · production Persian
 */

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  ChevronDown,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Dumbbell,
  Utensils,
  Search,
  Info,
  X,
  CalendarRange,
  LayoutList,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  extractDietPhases,
  extractWorkoutPhases,
} from "@/features/coach/plans/structure-api";
import {
  useAddDietMeal,
  useAddDietMealItem,
  useAddWorkoutExercise,
  useCatalogExerciseSearch,
  useCatalogExerciseBrowse,
  useCatalogFoodSearch,
  useCreateDietDay,
  useCreateDietPhase,
  useCreateWorkoutDay,
  useCreateWorkoutPhase,
  useDeleteDietDay,
  useDeleteDietMeal,
  useDeleteDietMealItem,
  useUpdateDietMeal,
  useUpdateDietMealItem,
  useCopyDietDay,
  useDeleteDietPhase,
  useDeleteWorkoutDay,
  useDeleteWorkoutExercise,
  useDeleteWorkoutPhase,
  usePlanDetail,
  useUpdateWorkoutDay,
} from "@/features/coach/plans/structure-hooks";
import type { PlanKind } from "@/features/coach/plans/types";
import type {
  DietPhase,
  WorkoutPhase,
} from "@/features/coach/plans/structure-types";
import { WEEKDAY_FA } from "@/features/coach/plans/structure-types";
import { cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/components/shared/image-upload-field";

type Props = { planId: string; kind: PlanKind };

type ConfirmState = {
  title: string;
  description: string;
  onConfirm: () => void;
  pending?: boolean;
} | null;

const SCROLL_THIN =
  "[scrollbar-width:thin] [scrollbar-color:hsl(var(--muted-foreground)/0.25)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-muted-foreground/25";

// const MEAL_TYPE_FA: Record<string, string> = {
//   BREAKFAST: "صبحانه",
//   LUNCH: "ناهار",
//   DINNER: "شام",
//   SNACK: "میان‌وعده",
// };

function occupiedWeeks(
  phases: { startWeek: number; endWeek: number }[],
): Set<number> {
  const set = new Set<number>();
  for (const ph of phases) {
    const s = Math.max(1, Math.floor(ph.startWeek || 1));
    const e = Math.max(s, Math.floor(ph.endWeek || s));
    for (let w = s; w <= e; w++) set.add(w);
  }
  return set;
}

function nextFreeWeekRange(
  phases: { startWeek: number; endWeek: number }[],
  span = 2,
): { startWeek: number; endWeek: number } {
  const taken = occupiedWeeks(phases);
  let start = 1;
  while (taken.has(start)) start += 1;
  let end = start;
  let need = Math.max(1, span) - 1;
  while (need > 0) {
    const candidate = end + 1;
    if (taken.has(candidate)) {
      start = candidate + 1;
      while (taken.has(start)) start += 1;
      end = start;
      need = Math.max(1, span) - 1;
      continue;
    }
    end = candidate;
    need -= 1;
  }
  return { startWeek: start, endWeek: end };
}

function phasesWeekKey(
  phases: { startWeek: number; endWeek: number; id?: string }[],
): string {
  return phases
    .map((p) => `${p.id ?? ""}:${p.startWeek}-${p.endWeek}`)
    .join("|");
}

function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

function findOverlappingPhaseTitle(
  phases: { title: string; startWeek: number; endWeek: number }[],
  startWeek: number,
  endWeek: number,
): string | null {
  const s = Math.min(startWeek, endWeek);
  const e = Math.max(startWeek, endWeek);
  for (const ph of phases) {
    if (rangesOverlap(s, e, ph.startWeek, ph.endWeek)) return ph.title;
  }
  return null;
}

function useIsMd() {
  const [isMd, setIsMd] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const apply = () => setIsMd(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return isMd;
}

function ConfirmDeleteDialog({
  state,
  onOpenChange,
}: {
  state: ConfirmState;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <AlertDialog open={Boolean(state)} onOpenChange={onOpenChange}>
      <AlertDialogContent dir="rtl" className="rounded-2xl sm:max-w-md">
        <AlertDialogHeader className="text-right">
          <AlertDialogTitle>{state?.title ?? "حذف"}</AlertDialogTitle>
          <AlertDialogDescription className="text-right leading-relaxed">
            {state?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row-reverse gap-2 sm:justify-start">
          <AlertDialogCancel className="rounded-xl">انصراف</AlertDialogCancel>
          <AlertDialogAction
            className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={state?.pending}
            onClick={(e) => {
              e.preventDefault();
              state?.onConfirm();
            }}
          >
            {state?.pending ? (
              <Loader2 className="me-2 size-4 animate-spin" />
            ) : null}
            حذف
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function WeekdaySelect({
  value,
  onChange,
  used,
}: {
  value: number;
  onChange: (v: number) => void;
  used: Set<number>;
}) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger className="h-10 w-full min-w-0 rounded-xl">
        <SelectValue placeholder="روز هفته" />
      </SelectTrigger>
      <SelectContent dir="rtl">
        {Object.entries(WEEKDAY_FA).map(([k, label]) => {
          const n = Number(k);
          return (
            <SelectItem key={k} value={k} disabled={used.has(n) && n !== value}>
              {label}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

function dayDisplayTitle(day: {
  title: string | null;
  weekday: number | null;
}): string {
  if (day.title?.trim()) return day.title.trim();
  if (day.weekday != null) return WEEKDAY_FA[day.weekday] ?? "روز";
  return "روز";
}

/** Visual week occupancy strip */
function WeekTimeline({
  phases,
}: {
  phases: { title: string; startWeek: number; endWeek: number }[];
}) {
  const maxWeek = Math.max(8, ...phases.map((p) => p.endWeek || 1), 1);
  const weeks = Array.from({ length: maxWeek }, (_, i) => i + 1);
  const colorFor = (w: number) => {
    const idx = phases.findIndex((p) => w >= p.startWeek && w <= p.endWeek);
    if (idx < 0) return null;
    const palette = [
      "bg-primary/70",
      "bg-emerald-500/70",
      "bg-sky-500/70",
      "bg-amber-500/70",
      "bg-violet-500/70",
    ];
    return palette[idx % palette.length];
  };

  return (
    <div className="w-full min-w-0 space-y-2 overflow-hidden rounded-2xl border border-border/60 bg-card/80 p-2.5 sm:p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <CalendarRange className="size-3.5 shrink-0" />
        نقشه هفتگی فازها
      </div>
      <div className="flex w-full gap-0.5 overflow-x-auto pb-1 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden">
        {weeks.map((w) => {
          const c = colorFor(w);
          return (
            <div
              key={w}
              className="flex w-6 shrink-0 flex-col items-center gap-1 sm:w-7"
              title={`هفته ${w}`}
            >
              <div className={cn("h-2 w-full rounded-full", c ?? "bg-muted")} />
              <span className="text-[9px] tabular-nums text-muted-foreground">
                {w.toLocaleString("fa-IR")}
              </span>
            </div>
          );
        })}
      </div>
      {phases.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {phases.map((p, i) => (
            <Badge
              key={`${p.title}-${i}`}
              variant="outline"
              className="max-w-full truncate rounded-full text-[10px] font-normal"
            >
              {p.title}
              {" · "}
              {p.startWeek.toLocaleString("fa-IR")}
              {" تا "}
              {p.endWeek.toLocaleString("fa-IR")}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          هنوز فازی نیست؛ اولین فاز بازه آزاد را می‌گیرد.
        </p>
      )}
    </div>
  );
}

export function PlanStructureEditor({ planId, kind }: Props) {
  const detailQ = usePlanDetail(planId, kind);
  const raw = detailQ.data?.raw ?? null;
  const hydrated = (detailQ.data as { phases?: unknown } | undefined)?.phases;

  const workoutPhases = useMemo(() => {
    if (kind !== "workout") return [] as WorkoutPhase[];
    if (Array.isArray(hydrated) && hydrated.length > 0) {
      return hydrated as WorkoutPhase[];
    }
    return raw ? extractWorkoutPhases(raw) : [];
  }, [kind, hydrated, raw]);

  const dietPhases = useMemo(() => {
    if (kind !== "diet") return [] as DietPhase[];
    if (Array.isArray(hydrated) && hydrated.length > 0) {
      return hydrated as DietPhase[];
    }
    return raw ? extractDietPhases(raw) : [];
  }, [kind, hydrated, raw]);

  if (detailQ.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQ.isError) {
    return (
      <Card className="border-destructive/25 bg-destructive/5">
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <p className="text-sm font-semibold text-destructive">
            بارگذاری ساختار ممکن نشد
          </p>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl"
            onClick={() => void detailQ.refetch()}
          >
            تلاش دوباره
          </Button>
        </CardContent>
      </Card>
    );
  }

  return kind === "workout" ? (
    <WorkoutStructure planId={planId} phases={workoutPhases} />
  ) : (
    <DietStructure planId={planId} phases={dietPhases} />
  );
}

/* ============================== Workout ============================== */

function WorkoutStructure({
  planId,
  phases,
}: {
  planId: string;
  phases: WorkoutPhase[];
}) {
  const createPhase = useCreateWorkoutPhase(planId);
  const deletePhase = useDeleteWorkoutPhase(planId);
  const weekKey = phasesWeekKey(phases);
  const suggested = useMemo(
    () => nextFreeWeekRange(phases, 2),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weekKey],
  );
  const [title, setTitle] = useState("");
  const [startWeek, setStartWeek] = useState(1);
  const [endWeek, setEndWeek] = useState(2);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [openPhaseId, setOpenPhaseId] = useState<string | null>(
    phases[0]?.id ?? null,
  );
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  useEffect(() => {
    setStartWeek(suggested.startWeek);
    setEndWeek(suggested.endWeek);
    setRangeError(null);
  }, [suggested.startWeek, suggested.endWeek]);

  useEffect(() => {
    if (phases.length && !phases.some((p) => p.id === openPhaseId)) {
      setOpenPhaseId(phases[0]?.id ?? null);
    }
  }, [phases, openPhaseId]);

  const onCreate = () => {
    const s = Math.min(startWeek, endWeek);
    const e = Math.max(startWeek, endWeek);
    const overlap = findOverlappingPhaseTitle(phases, s, e);
    if (overlap) {
      setRangeError(`بازه با فاز «${overlap}» تداخل دارد`);
      return;
    }
    if (!title.trim()) return;
    createPhase.mutate(
      { title: title.trim(), startWeek: s, endWeek: e },
      {
        onSuccess: () => {
          setTitle("");
          setRangeError(null);
        },
      },
    );
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden">
      <div className="flex gap-2.5 overflow-hidden rounded-2xl border border-primary/15 bg-primary/5 px-3 py-3 text-xs leading-relaxed text-muted-foreground sm:px-3.5">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0">
          <p className="font-medium text-foreground">ساخت ساختار تمرین</p>
          <p className="mt-1">
            فاز زمانی بسازید، روزها را در جدول هر فاز بچینید، بعد از کتابخانه
            حرکت‌ها را اضافه کنید.
          </p>
        </div>
      </div>

      <WeekTimeline phases={phases} />

      {/* Composer */}
      <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border/50 bg-muted/20 px-3 py-2.5">
          <LayoutList className="size-4 shrink-0 text-primary" />
          <p className="text-xs font-semibold">فاز جدید</p>
          <span className="w-full text-[11px] text-muted-foreground sm:w-auto">
            آزاد: هفته {suggested.startWeek.toLocaleString("fa-IR")} تا{" "}
            {suggested.endWeek.toLocaleString("fa-IR")}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_auto]">
          <Input
            className="col-span-2 h-10 min-w-0 rounded-xl sm:col-span-1"
            placeholder="عنوان فاز"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="min-w-0 space-y-1">
            <Label className="text-[10px] text-muted-foreground">از هفته</Label>
            <Input
              type="number"
              inputMode="numeric"
              className="h-10 min-w-0 rounded-xl"
              value={startWeek}
              onChange={(e) => {
                setStartWeek(Number(e.target.value) || 1);
                setRangeError(null);
              }}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label className="text-[10px] text-muted-foreground">تا هفته</Label>
            <Input
              type="number"
              inputMode="numeric"
              className="h-10 min-w-0 rounded-xl"
              value={endWeek}
              onChange={(e) => {
                setEndWeek(Number(e.target.value) || 1);
                setRangeError(null);
              }}
            />
          </div>
          <Button
            type="button"
            className="col-span-2 h-10 w-full rounded-xl sm:col-span-1 sm:w-auto sm:self-end"
            disabled={createPhase.isPending || !title.trim()}
            onClick={onCreate}
          >
            {createPhase.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            <span className="ms-1">فاز</span>
          </Button>
        </div>
        {rangeError ? (
          <p className="px-3 pb-3 text-xs text-destructive">{rangeError}</p>
        ) : null}
      </div>

      {phases.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 py-12 text-center">
          <Dumbbell className="mx-auto size-8 text-muted-foreground/40" />
          <p className="mt-2 text-sm font-medium">هنوز فازی ندارید</p>
          <p className="mt-1 text-xs text-muted-foreground">
            اولین فاز را با بازه آزاد بالا بسازید.
          </p>
        </div>
      ) : (
        <ul className="w-full min-w-0 space-y-3">
          {phases.map((ph, index) => {
            const open = openPhaseId === ph.id;
            return (
              <li
                key={ph.id}
                className="w-full min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card"
              >
                <button
                  type="button"
                  className="flex w-full min-w-0 items-center gap-2 px-2.5 py-3 text-start sm:px-3"
                  onClick={() =>
                    setOpenPhaseId((id) => (id === ph.id ? null : ph.id))
                  }
                  aria-expanded={open}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold sm:size-9 sm:text-xs",
                      open
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    {(index + 1).toLocaleString("fa-IR")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{ph.title}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      هفته {ph.startWeek.toLocaleString("fa-IR")} تا{" "}
                      {ph.endWeek.toLocaleString("fa-IR")}
                      {" · "}
                      {ph.days.length.toLocaleString("fa-IR")} روز
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform",
                      open && "rotate-180",
                    )}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden border-t border-border/50"
                    >
                      <div className="w-full min-w-0 space-y-3 p-2.5 sm:p-3">
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs text-destructive"
                            disabled={deletePhase.isPending}
                            onClick={() =>
                              setConfirm({
                                title: "حذف فاز",
                                description:
                                  "این فاز و تمام روزها و حرکت‌های داخل آن حذف می‌شوند.",
                                onConfirm: () => {
                                  deletePhase.mutate(ph.id, {
                                    onSettled: () => setConfirm(null),
                                  });
                                },
                                pending: deletePhase.isPending,
                              })
                            }
                          >
                            <Trash2 className="me-1 size-3.5" />
                            حذف فاز
                          </Button>
                        </div>
                        <PhaseDays planId={planId} phase={ph} />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDeleteDialog
        state={confirm}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      />
    </div>
  );
}

function PhaseDays({ planId, phase }: { planId: string; phase: WorkoutPhase }) {
  const createDay = useCreateWorkoutDay(planId);
  const deleteDay = useDeleteWorkoutDay(planId);
  const updateDay = useUpdateWorkoutDay(planId);
  const [weekday, setWeekday] = useState(0);
  const [customTitleOpen, setCustomTitleOpen] = useState(false);
  const [newDayTitle, setNewDayTitle] = useState("");
  const [editingDayId, setEditingDayId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [expandedDayId, setExpandedDayId] = useState<string | null>(
    phase.days.find((d) => !d.isRestDay)?.id ?? phase.days[0]?.id ?? null,
  );
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const usedWeekdays = new Set(
    phase.days.map((d) => d.weekday).filter((w): w is number => w != null),
  );

  const onAddDay = () => {
    const title =
      customTitleOpen && newDayTitle.trim()
        ? newDayTitle.trim()
        : WEEKDAY_FA[weekday] || `روز ${weekday}`;
    createDay.mutate(
      {
        workoutPhaseId: phase.id,
        weekday,
        title,
        isRestDay: false,
      },
      {
        onSuccess: () => {
          setNewDayTitle("");
          setCustomTitleOpen(false);
          for (let w = 0; w <= 6; w++) {
            if (!usedWeekdays.has(w) && w !== weekday) {
              setWeekday(w);
              break;
            }
          }
        },
      },
    );
  };

  const startEditTitle = (day: WorkoutPhase["days"][number]) => {
    setEditingDayId(day.id);
    setEditTitle(day.title?.trim() || WEEKDAY_FA[day.weekday ?? 0] || "");
  };

  const saveEditTitle = (dayId: string) => {
    const title = editTitle.trim();
    if (!title) return;
    updateDay.mutate(
      { dayId, input: { title } },
      {
        onSuccess: () => {
          setEditingDayId(null);
          setEditTitle("");
        },
      },
    );
  };

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="w-full min-w-0 space-y-2 overflow-hidden rounded-xl border border-border/50 bg-muted/10 p-2.5">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="w-full min-w-0 sm:w-40 sm:flex-none">
            <WeekdaySelect
              value={weekday}
              onChange={setWeekday}
              used={usedWeekdays}
            />
          </div>
          <Button
            type="button"
            className="h-10 w-full rounded-xl sm:w-auto"
            disabled={createDay.isPending || usedWeekdays.has(weekday)}
            onClick={onAddDay}
          >
            {createDay.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            <span className="ms-1">افزودن روز</span>
          </Button>
        </div>
        <button
          type="button"
          className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
          onClick={() => setCustomTitleOpen((v) => !v)}
        >
          {customTitleOpen ? "بستن عنوان سفارشی" : "عنوان سفارشی"}
        </button>
        {customTitleOpen ? (
          <Input
            className="h-10 min-w-0 rounded-xl"
            placeholder="مثلاً سینه و پشت‌بازو"
            value={newDayTitle}
            onChange={(e) => setNewDayTitle(e.target.value)}
          />
        ) : null}
      </div>

      {phase.days.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">
          روزی در این فاز نیست. یک روز هفته اضافه کنید.
        </p>
      ) : (
        <div className="w-full min-w-0 overflow-hidden rounded-xl border border-border/60">
          {/* table header (desktop only) */}
          <div className="hidden grid-cols-[minmax(0,1fr)_5rem_5rem_auto] gap-2 border-b border-border/50 bg-muted/30 px-3 py-2 text-[10px] font-medium text-muted-foreground sm:grid">
            <span>روز / عنوان</span>
            <span className="text-center">وضعیت</span>
            <span className="text-center">حرکت‌ها</span>
            <span className="text-end">عملیات</span>
          </div>
          <ul className="w-full min-w-0 divide-y divide-border/50">
            {phase.days.map((day) => {
              const isEditing = editingDayId === day.id;
              const expanded = expandedDayId === day.id;
              return (
                <li key={day.id} className="w-full min-w-0 bg-card">
                  <div className="flex min-w-0 flex-col gap-2 px-2.5 py-2.5 sm:grid sm:grid-cols-[minmax(0,1fr)_5rem_5rem_auto] sm:items-center sm:gap-2 sm:px-3">
                    <div className="min-w-0">
                      {isEditing ? (
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Input
                            className="h-9 min-w-0 flex-1 rounded-xl text-sm"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                saveEditTitle(day.id);
                              }
                              if (e.key === "Escape") setEditingDayId(null);
                            }}
                            autoFocus
                          />
                          <Button
                            type="button"
                            size="icon"
                            className="size-9 shrink-0 rounded-xl"
                            disabled={updateDay.isPending || !editTitle.trim()}
                            onClick={() => saveEditTitle(day.id)}
                          >
                            <Check className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-9 shrink-0 rounded-xl"
                            onClick={() => setEditingDayId(null)}
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div
                          role="button"
                          tabIndex={0}
                          className="flex w-full min-w-0 cursor-pointer items-center gap-1.5 text-start"
                          onClick={() =>
                            setExpandedDayId((id) =>
                              id === day.id ? null : day.id,
                            )
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setExpandedDayId((id) =>
                                id === day.id ? null : day.id,
                              );
                            }
                          }}
                        >
                          <ChevronDown
                            className={cn(
                              "size-3.5 shrink-0 text-muted-foreground transition-transform",
                              expanded && "rotate-180",
                            )}
                          />
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">
                            {dayDisplayTitle(day)}
                          </span>
                          <button
                            type="button"
                            className="size-7 shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditTitle(day);
                            }}
                            aria-label="ویرایش عنوان"
                          >
                            <Pencil className="mx-auto size-3.5" />
                          </button>
                        </div>
                      )}
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground sm:hidden">
                        {day.weekday != null ? WEEKDAY_FA[day.weekday] : null}
                        {day.isRestDay
                          ? " · استراحت"
                          : ` · ${day.exercises.length.toLocaleString("fa-IR")} حرکت`}
                      </p>
                    </div>
                    <div className="hidden justify-center sm:flex">
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-full text-[10px]",
                          day.isRestDay
                            ? "border-amber-500/30 bg-amber-500/10"
                            : "border-emerald-500/30 bg-emerald-500/10",
                        )}
                      >
                        {day.isRestDay ? "استراحت" : "تمرین"}
                      </Badge>
                    </div>
                    <div className="hidden text-center text-xs tabular-nums text-muted-foreground sm:block">
                      {day.isRestDay
                        ? "-"
                        : day.exercises.length.toLocaleString("fa-IR")}
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center gap-1 sm:justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 min-w-0 flex-1 rounded-lg text-[11px] sm:flex-none"
                        disabled={updateDay.isPending}
                        onClick={() =>
                          updateDay.mutate({
                            dayId: day.id,
                            input: { isRestDay: !day.isRestDay },
                          })
                        }
                      >
                        {day.isRestDay ? "تبدیل به تمرین" : "تبدیل به استراحت"}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8 shrink-0 text-destructive"
                        disabled={deleteDay.isPending}
                        onClick={() =>
                          setConfirm({
                            title: "حذف روز",
                            description: "این روز و حرکت‌های آن حذف می‌شوند.",
                            onConfirm: () => {
                              deleteDay.mutate(day.id, {
                                onSettled: () => setConfirm(null),
                              });
                            },
                            pending: deleteDay.isPending,
                          })
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {expanded && !day.isRestDay ? (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="w-full min-w-0 overflow-hidden border-t border-border/40 bg-muted/10"
                      >
                        <div className="w-full min-w-0 p-2.5 sm:p-3">
                          <DayExercises
                            planId={planId}
                            dayId={day.id}
                            exercises={day.exercises}
                          />
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ConfirmDeleteDialog
        state={confirm}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      />
    </div>
  );
}

function DayExercises({
  planId,
  dayId,
  exercises,
}: {
  planId: string;
  dayId: string;
  exercises: {
    id: string;
    exerciseTitle: string | null;
    sets: number | null;
    reps: string | null;
    restSec?: number | null;
    order: number;
  }[];
}) {
  const addEx = useAddWorkoutExercise(planId);
  const delEx = useDeleteWorkoutExercise(planId);
  const isMd = useIsMd();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState("10");
  const [restSec, setRestSec] = useState(60);
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const searchQ = useCatalogExerciseSearch(query, query.trim().length >= 1);
  const browseQ = useCatalogExerciseBrowse(
    libraryOpen && query.trim().length < 1,
  );

  const filtered = useMemo(() => {
    const sourceList =
      query.trim().length >= 1 ? (searchQ.data ?? []) : (browseQ.data ?? []);
    if (levelFilter === "all") return sourceList;
    return sourceList.filter((item) => item.level === levelFilter);
  }, [query, searchQ.data, browseQ.data, levelFilter]);

  const onPick = (exerciseId: string) => {
    addEx.mutate(
      {
        dayId,
        input: {
          exerciseId,
          order: exercises.length + 1,
          sets,
          reps: reps.trim() || "10",
          restSec: restSec > 0 ? restSec : undefined,
        },
      },
      {
        onSuccess: () => {
          setQuery("");
          setLibraryOpen(false);
        },
      },
    );
  };

  const levelChips = [
    { id: "all", label: "همه" },
    { id: "BEGINNER", label: "مبتدی" },
    { id: "INTERMEDIATE", label: "متوسط" },
    { id: "ADVANCED", label: "پیشرفته" },
  ] as const;

  return (
    <div className="w-full min-w-0 space-y-3">
      {exercises.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border/60 px-3 py-4 text-center text-[11px] text-muted-foreground">
          حرکتی ثبت نشده. ست و تکرار را تنظیم کنید و از کتابخانه انتخاب کنید.
        </p>
      ) : (
        <div className="w-full min-w-0 overflow-hidden rounded-xl border border-border/50">
          {/* desktop header */}
          <div className="hidden grid-cols-[2rem_minmax(0,1fr)_3.5rem_3.5rem_4rem_2rem] gap-1 border-b border-border/40 bg-muted/20 px-2 py-1.5 text-[10px] text-muted-foreground sm:grid">
            <span>#</span>
            <span>حرکت</span>
            <span className="text-center">ست</span>
            <span className="text-center">تکرار</span>
            <span className="text-center">استراحت</span>
            <span />
          </div>
          <ul className="w-full min-w-0 divide-y divide-border/40">
            {exercises.map((ex, index) => (
              <li
                key={ex.id}
                className="flex w-full min-w-0 items-center gap-2 px-2 py-2 text-sm sm:grid sm:grid-cols-[2rem_minmax(0,1fr)_3.5rem_3.5rem_4rem_2rem] sm:gap-1"
              >
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                  {(index + 1).toLocaleString("fa-IR")}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">
                  {ex.exerciseTitle || "حرکت"}
                  <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground sm:hidden">
                    {ex.sets != null
                      ? `${ex.sets.toLocaleString("fa-IR")} ست`
                      : null}
                    {ex.reps ? ` · ${ex.reps}` : null}
                    {ex.restSec
                      ? ` · ${ex.restSec.toLocaleString("fa-IR")}ث`
                      : null}
                  </span>
                </span>
                <span className="hidden text-center text-xs tabular-nums sm:block">
                  {ex.sets?.toLocaleString("fa-IR") ?? "-"}
                </span>
                <span className="hidden text-center text-xs sm:block">
                  {ex.reps ?? "-"}
                </span>
                <span className="hidden text-center text-xs tabular-nums sm:block">
                  {ex.restSec != null
                    ? `${ex.restSec.toLocaleString("fa-IR")}ث`
                    : "-"}
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7 shrink-0 text-destructive"
                  disabled={delEx.isPending}
                  onClick={() =>
                    setConfirm({
                      title: "حذف حرکت",
                      description: "این حرکت از روز حذف می‌شود.",
                      onConfirm: () => {
                        delEx.mutate(ex.id, {
                          onSettled: () => setConfirm(null),
                        });
                      },
                      pending: delEx.isPending,
                    })
                  }
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="w-full min-w-0 space-y-2 rounded-xl border border-border/60 bg-background p-2.5">
        <div className="grid grid-cols-3 gap-2">
          <div className="min-w-0 space-y-1">
            <Label className="text-[10px] text-muted-foreground">ست</Label>
            <Input
              type="number"
              inputMode="numeric"
              className="h-10 min-w-0 rounded-xl"
              value={sets}
              onChange={(e) => setSets(Number(e.target.value) || 1)}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label className="text-[10px] text-muted-foreground">تکرار</Label>
            <Input
              className="h-10 min-w-0 rounded-xl"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label className="text-[10px] text-muted-foreground">استراحت</Label>
            <Input
              type="number"
              inputMode="numeric"
              className="h-10 min-w-0 rounded-xl"
              value={restSec}
              onChange={(e) => setRestSec(Number(e.target.value) || 0)}
            />
          </div>
        </div>
        <Button
          type="button"
          className="h-11 w-full gap-1.5 rounded-xl"
          onClick={() => setLibraryOpen(true)}
        >
          <Dumbbell className="size-3.5" />
          کتابخانه حرکات
        </Button>
      </div>

      <Sheet open={libraryOpen} onOpenChange={setLibraryOpen}>
        <SheetContent
          side={isMd ? "right" : "bottom"}
          dir="rtl"
          className={cn(
            "flex flex-col gap-0 overflow-hidden p-0",
            isMd
              ? "inset-y-0 h-full w-full border-s sm:max-w-md"
              : "max-h-[88vh] w-full rounded-t-3xl border-t",
          )}
        >
          <SheetHeader className="shrink-0 space-y-1 border-b border-border/50 px-4 py-3 text-right sm:px-5">
            <SheetTitle className="p-5">کتابخانه حرکات</SheetTitle>
            <SheetDescription className="p-5">
              جستجو یا انتخاب از فهرست. با انتخاب، با ست و تکرار فعلی اضافه
              می‌شود.
            </SheetDescription>
          </SheetHeader>
          <div
            className={cn(
              "min-h-0 w-full min-w-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto px-4 py-3 sm:px-5",
              SCROLL_THIN,
            )}
          >
            <div className="relative w-full min-w-0">
              <Search className="pointer-events-none absolute inset-s-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-11 min-w-0 rounded-xl ps-8"
                placeholder="جستجوی نام حرکت"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex w-full min-w-0 gap-1.5 overflow-x-auto pb-0.5">
              {levelChips.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setLevelFilter(c.id)}
                  className={cn(
                    "h-8 shrink-0 rounded-full border px-3 text-[11px] font-medium",
                    levelFilter === c.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border/80 text-muted-foreground",
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div
              className={cn(
                "w-full min-w-0 overflow-hidden rounded-2xl border border-border/60",
                SCROLL_THIN,
              )}
            >
              {searchQ.isLoading || browseQ.isLoading ? (
                <p className="px-3 py-10 text-center text-xs text-muted-foreground">
                  در حال بارگذاری
                </p>
              ) : filtered.length === 0 ? (
                <p className="px-3 py-10 text-center text-xs text-muted-foreground">
                  حرکتی پیدا نشد
                </p>
              ) : (
                <ul className="w-full min-w-0 divide-y divide-border/50">
                  {filtered.slice(0, 30).map((item) => {
                    const gifUrl = item.gif?.trim()
                      ? resolveMediaUrl(item.gif)
                      : "";
                    const coverUrl = item.coverImg?.trim()
                      ? resolveMediaUrl(item.coverImg)
                      : "";
                    const videoUrl = item.video?.trim()
                      ? resolveMediaUrl(item.video)
                      : "";
                    const visual = gifUrl || coverUrl;
                    return (
                      <li key={item.id} className="w-full min-w-0">
                        <button
                          type="button"
                          className={cn(
                            "flex w-full min-w-0 items-center gap-3 px-3 py-2.5 text-start hover:bg-muted/50",
                            addEx.isPending && "opacity-60",
                          )}
                          disabled={addEx.isPending}
                          onClick={() => onPick(item.id)}
                        >
                          <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                            {visual ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={visual}
                                alt=""
                                className="size-full object-cover"
                                loading="lazy"
                              />
                            ) : videoUrl ? (
                              <video
                                src={videoUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="size-full object-cover"
                              />
                            ) : (
                              <span className="flex size-full items-center justify-center">
                                <Dumbbell className="size-5 text-muted-foreground/40" />
                              </span>
                            )}
                            {videoUrl ? (
                              <span className="absolute bottom-1 inset-s-1 rounded bg-black/60 px-1 text-[9px] text-white">
                                ویدیو
                              </span>
                            ) : gifUrl ? (
                              <span className="absolute bottom-1 inset-s-1 rounded bg-black/60 px-1 text-[9px] text-white">
                                گیف
                              </span>
                            ) : null}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {item.level === "BEGINNER"
                                ? "مبتدی"
                                : item.level === "INTERMEDIATE"
                                  ? "متوسط"
                                  : item.level === "ADVANCED"
                                    ? "پیشرفته"
                                    : "تمرین"}
                            </span>
                          </span>
                          <Plus className="size-4 shrink-0 text-primary" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        state={confirm}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      />
    </div>
  );
}

/* ============================== Diet ============================== */

function DietStructure({
  planId,
  phases,
}: {
  planId: string;
  phases: DietPhase[];
}) {
  const createPhase = useCreateDietPhase(planId);
  const deletePhase = useDeleteDietPhase(planId);
  const weekKey = phasesWeekKey(phases);
  const suggested = useMemo(
    () => nextFreeWeekRange(phases, 2),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weekKey],
  );
  const [title, setTitle] = useState("");
  const [startWeek, setStartWeek] = useState(1);
  const [endWeek, setEndWeek] = useState(2);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [openPhaseId, setOpenPhaseId] = useState<string | null>(
    phases[0]?.id ?? null,
  );
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  useEffect(() => {
    setStartWeek(suggested.startWeek);
    setEndWeek(suggested.endWeek);
    setRangeError(null);
  }, [suggested.startWeek, suggested.endWeek]);

  const onCreate = () => {
    const s = Math.min(startWeek, endWeek);
    const e = Math.max(startWeek, endWeek);
    const overlap = findOverlappingPhaseTitle(phases, s, e);
    if (overlap) {
      setRangeError(`بازه با فاز «${overlap}» تداخل دارد`);
      return;
    }
    if (!title.trim()) return;
    createPhase.mutate(
      { title: title.trim(), startWeek: s, endWeek: e },
      { onSuccess: () => setTitle("") },
    );
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden">
      <div className="flex gap-2.5 overflow-hidden rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-3 text-xs text-muted-foreground sm:px-3.5">
        <Utensils className="mt-0.5 size-4 shrink-0 text-emerald-600" />
        <p className="min-w-0">
          فاز تغذیه را بسازید، روزها را اضافه کنید و برای هر روز وعده و مواد
          غذایی تعریف کنید.
        </p>
      </div>

      <WeekTimeline phases={phases} />

      <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div className="border-b border-border/50 bg-muted/20 px-3 py-2.5 text-xs font-semibold">
          فاز تغذیه جدید
        </div>
        <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_auto]">
          <Input
            className="col-span-2 h-10 min-w-0 rounded-xl sm:col-span-1"
            placeholder="عنوان فاز"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            type="number"
            className="h-10 min-w-0 rounded-xl"
            value={startWeek}
            onChange={(e) => setStartWeek(Number(e.target.value) || 1)}
            aria-label="از هفته"
          />
          <Input
            type="number"
            className="h-10 min-w-0 rounded-xl"
            value={endWeek}
            onChange={(e) => setEndWeek(Number(e.target.value) || 1)}
            aria-label="تا هفته"
          />
          <Button
            type="button"
            className="col-span-2 h-10 w-full rounded-xl sm:col-span-1 sm:w-auto"
            disabled={createPhase.isPending || !title.trim()}
            onClick={onCreate}
          >
            {createPhase.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            <span className="ms-1">فاز</span>
          </Button>
        </div>
        {rangeError ? (
          <p className="px-3 pb-3 text-xs text-destructive">{rangeError}</p>
        ) : null}
      </div>

      {phases.length === 0 ? (
        <p className="py-10 text-center text-xs text-muted-foreground">
          فازی ثبت نشده است.
        </p>
      ) : (
        <ul className="w-full min-w-0 space-y-3">
          {phases.map((ph, index) => {
            const open = openPhaseId === ph.id;
            return (
              <li
                key={ph.id}
                className="w-full min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card"
              >
                <button
                  type="button"
                  className="flex w-full min-w-0 items-center gap-2 px-2.5 py-3 text-start sm:px-3"
                  onClick={() =>
                    setOpenPhaseId((id) => (id === ph.id ? null : ph.id))
                  }
                  aria-expanded={open}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {(index + 1).toLocaleString("fa-IR")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{ph.title}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      هفته {ph.startWeek.toLocaleString("fa-IR")} تا{" "}
                      {ph.endWeek.toLocaleString("fa-IR")}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform",
                      open && "rotate-180",
                    )}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="w-full min-w-0 overflow-hidden border-t border-border/50"
                    >
                      <div className="w-full min-w-0 space-y-3 p-2.5 sm:p-3">
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs text-destructive"
                            onClick={() =>
                              setConfirm({
                                title: "حذف فاز",
                                description:
                                  "این فاز و روزها و وعده‌های آن حذف می‌شوند.",
                                onConfirm: () => {
                                  deletePhase.mutate(ph.id, {
                                    onSettled: () => setConfirm(null),
                                  });
                                },
                                pending: deletePhase.isPending,
                              })
                            }
                          >
                            <Trash2 className="me-1 size-3.5" />
                            حذف
                          </Button>
                        </div>
                        <DietPhaseDays planId={planId} phase={ph} />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDeleteDialog
        state={confirm}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      />
    </div>
  );
}

function DietPhaseDays({
  planId,
  phase,
}: {
  planId: string;
  phase: DietPhase;
}) {
  const createDay = useCreateDietDay(planId);
  const deleteDay = useDeleteDietDay(planId);
  const [weekday, setWeekday] = useState(0);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const used = new Set(
    phase.days.map((d) => d.weekday).filter((w): w is number => w != null),
  );

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="w-full min-w-0 sm:w-40 sm:flex-none">
          <WeekdaySelect value={weekday} onChange={setWeekday} used={used} />
        </div>
        <Button
          type="button"
          className="h-10 w-full rounded-xl sm:w-auto"
          disabled={createDay.isPending || used.has(weekday)}
          onClick={() =>
            createDay.mutate({
              dietPhaseId: phase.id,
              weekday,
              title: WEEKDAY_FA[weekday],
            })
          }
        >
          {createDay.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          <span className="ms-1">روز</span>
        </Button>
      </div>

      {phase.days.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">
          روزی ثبت نشده است.
        </p>
      ) : (
        <ul className="w-full min-w-0 space-y-3">
          {phase.days.map((day) => (
            <li
              key={day.id}
              className="w-full min-w-0 overflow-hidden rounded-xl border border-border/60"
            >
              <div className="flex min-w-0 items-center gap-2 border-b border-border/40 bg-muted/15 px-3 py-2">
                <p className="min-w-0 flex-1 truncate text-sm font-medium">
                  {day.title ||
                    (day.weekday != null ? WEEKDAY_FA[day.weekday] : "روز")}
                </p>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 shrink-0 text-destructive"
                  onClick={() =>
                    setConfirm({
                      title: "حذف روز",
                      description: "این روز و وعده‌های آن حذف می‌شوند.",
                      onConfirm: () => {
                        deleteDay.mutate(day.id, {
                          onSettled: () => setConfirm(null),
                        });
                      },
                      pending: deleteDay.isPending,
                    })
                  }
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              <div className="w-full min-w-0 p-2.5 sm:p-3">
                <DayMeals
                  planId={planId}
                  dayId={day.id}
                  phaseId={day.phaseId}
                  weekday={day.weekday}
                  meals={day.meals}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDeleteDialog
        state={confirm}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      />
    </div>
  );
}

function DayMeals({
  planId,
  dayId,
  phaseId,
  weekday,
  meals,
}: {
  planId: string;
  dayId: string;
  phaseId?: string | null;
  weekday?: number | null;
  meals: {
    id: string;
    type: string;
    order: number;
    notes?: string | null;
    priority?: string;
    items: {
      id: string;
      foodId?: string;
      foodName: string | null;
      quantityGrams: number;
      notes?: string | null;
    }[];
  }[];
}) {
  const addMeal = useAddDietMeal(planId);
  const delMeal = useDeleteDietMeal(planId);
  const updateMeal = useUpdateDietMeal(planId);
  const copyDay = useCopyDietDay(planId);
  const [mealType, setMealType] = useState("LUNCH");
  const [confirm, setConfirm] = useState<{
    title: string;
    description: string;
    onConfirm: () => void;
    pending?: boolean;
  } | null>(null);
  const [copyWeekday, setCopyWeekday] = useState<string>(
    weekday != null ? String(weekday) : "1",
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={mealType} onValueChange={setMealType}>
          <SelectTrigger className="h-9 w-34 rounded-xl text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(
              [
                ["BREAKFAST", "صبحانه"],
                ["LUNCH", "ناهار"],
                ["DINNER", "شام"],
                ["SNACK", "میان‌وعده"],
              ] as const
            ).map(([v, l]) => (
              <SelectItem key={v} value={v}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          size="sm"
          className="h-9 rounded-xl"
          disabled={addMeal.isPending}
          onClick={() =>
            addMeal.mutate({
              dayId,
              input: {
                type: mealType as "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK",
                order: meals.length + 1,
              },
            })
          }
        >
          {addMeal.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Plus className="size-3.5" />
          )}
          <span className="ms-1">وعده</span>
        </Button>

        <div className="ms-auto flex flex-wrap items-center gap-1.5">
          <Select value={copyWeekday} onValueChange={setCopyWeekday}>
            <SelectTrigger className="h-9 w-30 rounded-xl text-xs">
              <SelectValue placeholder="روز هدف" />
            </SelectTrigger>
            <SelectContent>
              {[
                [0, "شنبه"],
                [1, "یکشنبه"],
                [2, "دوشنبه"],
                [3, "سه‌شنبه"],
                [4, "چهارشنبه"],
                [5, "پنجشنبه"],
                [6, "جمعه"],
              ].map(([v, l]) => (
                <SelectItem key={String(v)} value={String(v)}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9 rounded-xl text-xs"
            disabled={copyDay.isPending}
            onClick={() =>
              copyDay.mutate({
                dayId,
                input: {
                  weekday: Number(copyWeekday),
                  dietPhaseId: phaseId || undefined,
                },
              })
            }
          >
            {copyDay.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : null}
            کپی روز
          </Button>
        </div>
      </div>

      {meals.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          هنوز وعده‌ای ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-2">
          {meals.map((meal) => (
            <li
              key={meal.id}
              className="rounded-xl border border-border/60 bg-card/50 p-2.5"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <Select
                    value={String(meal.type)}
                    onValueChange={(v) =>
                      updateMeal.mutate({
                        mealId: meal.id,
                        input: {
                          type: v as "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK",
                        },
                      })
                    }
                    disabled={updateMeal.isPending}
                  >
                    <SelectTrigger className="h-8 w-30 rounded-lg text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(
                        [
                          ["BREAKFAST", "صبحانه"],
                          ["LUNCH", "ناهار"],
                          ["DINNER", "شام"],
                          ["SNACK", "میان‌وعده"],
                        ] as const
                      ).map(([v, l]) => (
                        <SelectItem key={v} value={v}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-[10px] text-muted-foreground">
                    ترتیب {meal.order}
                  </span>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  onClick={() =>
                    setConfirm({
                      title: "حذف وعده؟",
                      description: "آیتم‌های این وعده هم حذف می‌شوند.",
                      onConfirm: () =>
                        delMeal.mutate(meal.id, {
                          onSettled: () => setConfirm(null),
                        }),
                      pending: delMeal.isPending,
                    })
                  }
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              <MealItems planId={planId} mealId={meal.id} items={meal.items} />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDeleteDialog
        state={confirm}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      />
    </div>
  );
}

function MealItems({
  planId,
  mealId,
  items,
}: {
  planId: string;
  mealId: string;
  items: {
    id: string;
    foodId?: string;
    foodName: string | null;
    quantityGrams: number;
    notes?: string | null;
  }[];
}) {
  const addItem = useAddDietMealItem(planId);
  const delItem = useDeleteDietMealItem(planId);
  const updateItem = useUpdateDietMealItem(planId);
  const [query, setQuery] = useState("");
  const [grams, setGrams] = useState(100);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editGrams, setEditGrams] = useState(100);
  const searchQ = useCatalogFoodSearch(query, query.trim().length >= 1);
  const [confirm, setConfirm] = useState<{
    title: string;
    description: string;
    onConfirm: () => void;
    pending?: boolean;
  } | null>(null);

  return (
    <div className="space-y-2">
      {items.length > 0 ? (
        <ul className="space-y-1.5">
          {items.map((it) => (
            <li
              key={it.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-muted/30 px-2 py-1.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {it.foodName || "خوراکی"}
                </p>
                {editingId === it.id ? (
                  <div className="mt-1 flex items-center gap-1.5">
                    <Input
                      type="number"
                      inputMode="numeric"
                      className="h-8 w-20 rounded-lg text-xs"
                      value={editGrams}
                      onChange={(e) =>
                        setEditGrams(Number(e.target.value) || 0)
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 rounded-lg px-2 text-[11px]"
                      disabled={updateItem.isPending}
                      onClick={() =>
                        updateItem.mutate(
                          {
                            itemId: it.id,
                            input: { quantityGrams: editGrams },
                          },
                          {
                            onSuccess: () => setEditingId(null),
                          },
                        )
                      }
                    >
                      ذخیره
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg px-2 text-[11px]"
                      onClick={() => setEditingId(null)}
                    >
                      انصراف
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
                    onClick={() => {
                      setEditingId(it.id);
                      setEditGrams(it.quantityGrams);
                    }}
                  >
                    {it.quantityGrams.toLocaleString("fa-IR")} گرم
                  </button>
                )}
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 shrink-0 text-destructive"
                onClick={() =>
                  setConfirm({
                    title: "حذف خوراکی؟",
                    description: "این آیتم از وعده حذف می‌شود.",
                    onConfirm: () =>
                      delItem.mutate(it.id, {
                        onSettled: () => setConfirm(null),
                      }),
                    pending: delItem.isPending,
                  })
                }
              >
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="space-y-1.5 rounded-lg border border-dashed border-border/60 p-2">
        <div className="flex flex-wrap gap-1.5">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی خوراکی…"
            className="h-8 min-w-32 flex-1 rounded-lg text-xs"
          />
          <Input
            type="number"
            inputMode="numeric"
            className="h-8 w-20 rounded-lg text-xs"
            value={grams}
            onChange={(e) => setGrams(Number(e.target.value) || 0)}
            aria-label="گرم"
          />
        </div>
        {query.trim().length >= 1 && searchQ.data && searchQ.data.length > 0 ? (
          <ul className="max-h-32 space-y-1 overflow-y-auto">
            {searchQ.data.slice(0, 8).map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-start text-xs hover:bg-muted/50"
                  disabled={addItem.isPending}
                  onClick={() =>
                    addItem.mutate(
                      {
                        mealId,
                        input: {
                          foodId: f.id,
                          quantityGrams: grams > 0 ? grams : 100,
                        },
                      },
                      { onSuccess: () => setQuery("") },
                    )
                  }
                >
                  <span className="truncate">{f.name}</span>
                  <Plus className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <ConfirmDeleteDialog
        state={confirm}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      />
    </div>
  );
}
