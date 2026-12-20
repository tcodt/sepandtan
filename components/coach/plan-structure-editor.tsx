/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Phase C3 — Plan structure editor (swagger APIs only)
 * Workout: Phase → Day → Exercise
 * Diet: Phase → Day → Meal → Food
 * Rules: Shadcn Select · AlertDialog · production Persian copy · no em-dash
 */

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Trash2,
  Dumbbell,
  Utensils,
  Search,
  Info,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  useCatalogFoodSearch,
  useCreateDietDay,
  useCreateDietPhase,
  useCreateWorkoutDay,
  useCreateWorkoutPhase,
  useDeleteDietDay,
  useDeleteDietMeal,
  useDeleteDietMealItem,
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
  MealType,
  WorkoutPhase,
} from "@/features/coach/plans/structure-types";
import { WEEKDAY_FA } from "@/features/coach/plans/structure-types";
import { cn } from "@/lib/utils";

type Props = {
  planId: string;
  kind: PlanKind;
};

const MEAL_TYPES: { id: MealType; label: string }[] = [
  { id: "BREAKFAST", label: "صبحانه" },
  { id: "LUNCH", label: "ناهار" },
  { id: "DINNER", label: "شام" },
  { id: "SNACK", label: "میان‌وعده" },
];

/** Inclusive week occupancy from existing phases (swagger: startWeek..endWeek). */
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

/**
 * Next free contiguous span after all occupied weeks.
 * Backend rejects any overlap with existing phases.
 */
function nextFreeWeekRange(
  phases: { startWeek: number; endWeek: number }[],
  span = 2,
): { startWeek: number; endWeek: number } {
  const taken = occupiedWeeks(phases);
  let start = 1;
  while (taken.has(start)) start += 1;
  // find contiguous free block of `span` weeks if possible
  let end = start;
  let need = Math.max(1, span) - 1;
  while (need > 0) {
    const candidate = end + 1;
    if (taken.has(candidate)) {
      // restart after the blocked week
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

function formatOccupiedSummary(
  phases: { title: string; startWeek: number; endWeek: number }[],
): string {
  if (phases.length === 0) return "";
  return phases
    .map(
      (ph) =>
        `«${ph.title}»: هفته ${ph.startWeek.toLocaleString("fa-IR")} تا ${ph.endWeek.toLocaleString("fa-IR")}`,
    )
    .join(" · ");
}

type ConfirmState = null | {
  title: string;
  description: string;
  onConfirm: () => void;
  pending?: boolean;
};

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

function GuideBanner({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div className="flex gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <div>
        <p className="font-medium text-foreground">{title}</p>
        <ol className="mt-1 list-decimal space-y-0.5 ps-4">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </div>
    </div>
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
      <SelectTrigger className="h-10 w-full rounded-xl sm:w-36">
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

export function PlanStructureEditor({ planId, kind }: Props) {
  const detailQ = usePlanDetail(planId, kind);
  const raw = detailQ.data?.raw ?? null;

  const workoutPhases = useMemo(
    () => (kind === "workout" && raw ? extractWorkoutPhases(raw) : []),
    [kind, raw],
  );
  const dietPhases = useMemo(
    () => (kind === "diet" && raw ? extractDietPhases(raw) : []),
    [kind, raw],
  );

  if (detailQ.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQ.isError) {
    return (
      <Card className="border-destructive/25 bg-destructive/5">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm font-semibold text-destructive">
            بارگذاری ساختار برنامه ممکن نشد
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

  // Always lock form to next free range whenever occupied phases change
  useEffect(() => {
    setStartWeek(suggested.startWeek);
    setEndWeek(suggested.endWeek);
    setRangeError(null);
  }, [suggested.startWeek, suggested.endWeek]);

  const onAddPhase = () => {
    if (!title.trim()) return;
    const s = Math.min(startWeek, endWeek);
    const e = Math.max(startWeek, endWeek);
    const conflict = findOverlappingPhaseTitle(phases, s, e);
    if (conflict) {
      setRangeError(
        `بازه هفته با فاز «${conflict}» تداخل دارد. هفته‌های آزاد از ${suggested.startWeek.toLocaleString("fa-IR")} شروع می‌شود.`,
      );
      setStartWeek(suggested.startWeek);
      setEndWeek(suggested.endWeek);
      return;
    }
    setRangeError(null);
    createPhase.mutate(
      {
        title: title.trim(),
        startWeek: s,
        endWeek: e,
        order: s,
      },
      {
        onSuccess: () => {
          setTitle("");
          setRangeError(null);
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <GuideBanner
        title="ساخت برنامه تمرینی"
        steps={[
          "فاز زمانی را مشخص کنید، مثل هفته‌های پایه یا پیشرفته",
          "روزهای تمرین را برای همان فاز اضافه کنید",
          "حرکت‌های هر روز را از فهرست تمرین‌ها انتخاب کنید",
        ]}
      />

      <Card className="border-border/70">
        <CardContent className="space-y-3 p-4">
          <p className="text-xs font-medium text-muted-foreground">فاز جدید</p>
          <div className="grid gap-2 sm:grid-cols-[1fr_5.5rem_5.5rem_auto]">
            <Input
              className="h-10 rounded-xl"
              placeholder="عنوان فاز"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">
                از هفته
              </Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-10 rounded-xl"
                value={startWeek}
                onChange={(e) => {
                  setStartWeek(Number(e.target.value) || 1);
                  setRangeError(null);
                }}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">
                تا هفته
              </Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-10 rounded-xl"
                value={endWeek}
                onChange={(e) => {
                  setEndWeek(Number(e.target.value) || 1);
                  setRangeError(null);
                }}
              />
            </div>
            <Button
              type="button"
              className="h-10 rounded-xl sm:self-end"
              disabled={createPhase.isPending || !title.trim()}
              onClick={onAddPhase}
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
            <p className="text-xs text-destructive">{rangeError}</p>
          ) : (
            <div className="space-y-1 text-[11px] text-muted-foreground">
              <p>
                بازه آزاد: هفته {suggested.startWeek.toLocaleString("fa-IR")} تا{" "}
                {suggested.endWeek.toLocaleString("fa-IR")}
              </p>
              {phases.length > 0 ? (
                <p className="leading-relaxed">
                  اشغال‌شده: {formatOccupiedSummary(phases)}
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {phases.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Dumbbell className="size-8 text-muted-foreground/50" />
            <p className="text-sm font-semibold">هنوز فازی ثبت نشده</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              با افزودن فاز می‌توانید روزها و حرکت‌ها را کامل کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {phases.map((ph) => {
            const open = openPhaseId === ph.id;
            return (
              <li key={ph.id}>
                <Card className="overflow-hidden border-border/70">
                  <div className="h-1 bg-linear-to-l from-primary/70 via-emerald-500/50 to-transparent" />
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 p-4 text-start"
                    onClick={() =>
                      setOpenPhaseId((id) => (id === ph.id ? null : ph.id))
                    }
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {ph.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        هفته {ph.startWeek.toLocaleString("fa-IR")} تا{" "}
                        {ph.endWeek.toLocaleString("fa-IR")} ·{" "}
                        {ph.days.length.toLocaleString("fa-IR")} روز
                      </p>
                    </div>
                    {open ? (
                      <ChevronUp className="size-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="size-4 text-muted-foreground" />
                    )}
                  </button>
                  {open ? (
                    <CardContent className="space-y-3 border-t border-border/60 p-4 pt-3">
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-xl text-destructive hover:text-destructive"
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
                    </CardContent>
                  ) : null}
                </Card>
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
  const [dayTitle, setDayTitle] = useState("");
  const [openDayId, setOpenDayId] = useState<string | null>(
    phase.days[0]?.id ?? null,
  );
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const usedWeekdays = new Set(
    phase.days.map((d) => d.weekday).filter((w): w is number => w != null),
  );

  const onAddDay = () => {
    createDay.mutate({
      workoutPhaseId: phase.id,
      weekday,
      title: dayTitle.trim() || WEEKDAY_FA[weekday] || `روز ${weekday}`,
      isRestDay: false,
    });
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[9rem_1fr_auto]">
        <WeekdaySelect
          value={weekday}
          onChange={setWeekday}
          used={usedWeekdays}
        />
        <Input
          className="h-10 rounded-xl"
          placeholder="عنوان روز (اختیاری)"
          value={dayTitle}
          onChange={(e) => setDayTitle(e.target.value)}
        />
        <Button
          type="button"
          className="h-10 rounded-xl"
          disabled={createDay.isPending || usedWeekdays.has(weekday)}
          onClick={onAddDay}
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
          روزی برای این فاز ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-2">
          {phase.days.map((day) => {
            const open = openDayId === day.id;
            return (
              <li
                key={day.id}
                className="rounded-xl border border-border/60 bg-muted/20"
              >
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-start"
                    onClick={() =>
                      setOpenDayId((id) => (id === day.id ? null : day.id))
                    }
                  >
                    <p className="text-sm font-medium">
                      {day.title ||
                        (day.weekday != null ? WEEKDAY_FA[day.weekday] : "روز")}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {day.isRestDay
                        ? "استراحت"
                        : `${day.exercises.length.toLocaleString("fa-IR")} حرکت`}
                    </p>
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    disabled={updateDay.isPending}
                    onClick={() =>
                      updateDay.mutate({
                        dayId: day.id,
                        input: { isRestDay: !day.isRestDay },
                      })
                    }
                  >
                    {day.isRestDay ? "تمرین" : "استراحت"}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-destructive"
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
                {open && !day.isRestDay ? (
                  <div className="border-t border-border/50 p-3">
                    <DayExercises
                      planId={planId}
                      dayId={day.id}
                      exercises={day.exercises}
                    />
                  </div>
                ) : null}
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
    order: number;
  }[];
}) {
  const addEx = useAddWorkoutExercise(planId);
  const delEx = useDeleteWorkoutExercise(planId);
  const [query, setQuery] = useState("");
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState("10");
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const searchQ = useCatalogExerciseSearch(query, query.trim().length >= 1);

  const onPick = (exerciseId: string) => {
    addEx.mutate(
      {
        dayId,
        input: {
          exerciseId,
          order: exercises.length + 1,
          sets,
          reps: reps.trim() || "10",
        },
      },
      { onSuccess: () => setQuery("") },
    );
  };

  return (
    <div className="space-y-3">
      <ul className="space-y-1.5">
        {exercises.map((ex) => (
          <li
            key={ex.id}
            className="flex items-center justify-between gap-2 rounded-lg bg-card px-2.5 py-2 text-sm"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">
                {ex.exerciseTitle || "حرکت"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {ex.sets != null
                  ? `${ex.sets.toLocaleString("fa-IR")} ست`
                  : null}
                {ex.reps ? ` · ${ex.reps} تکرار` : null}
              </p>
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 text-destructive"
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

      <div className="space-y-2 rounded-xl border border-border/60 bg-background p-3">
        <p className="text-[11px] font-medium text-muted-foreground">
          افزودن حرکت
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_4.5rem_4.5rem]">
          <div className="relative col-span-2 sm:col-span-1">
            <Search className="pointer-events-none absolute inset-s-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-10 rounded-xl ps-8"
              placeholder="نام حرکت را بنویسید"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Input
            type="number"
            inputMode="numeric"
            className="h-10 rounded-xl"
            placeholder="ست"
            value={sets}
            onChange={(e) => setSets(Number(e.target.value) || 1)}
          />
          <Input
            className="h-10 rounded-xl"
            placeholder="تکرار"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
          />
        </div>
        {query.trim().length >= 1 ? (
          <div className="max-h-40 overflow-y-auto rounded-lg border border-border/50">
            {searchQ.isLoading ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                در حال جستجو
              </p>
            ) : (searchQ.data ?? []).length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                حرکتی با این عبارت پیدا نشد
              </p>
            ) : (
              <ul>
                {(searchQ.data ?? []).slice(0, 12).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm",
                        "hover:bg-muted/60",
                        addEx.isPending && "opacity-60",
                      )}
                      disabled={addEx.isPending}
                      onClick={() => onPick(item.id)}
                    >
                      <span className="truncate font-medium">{item.title}</span>
                      <Plus className="size-3.5 shrink-0 text-primary" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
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

  const onAddPhase = () => {
    if (!title.trim()) return;
    const s = Math.min(startWeek, endWeek);
    const e = Math.max(startWeek, endWeek);
    const conflict = findOverlappingPhaseTitle(phases, s, e);
    if (conflict) {
      setRangeError(
        `بازه هفته با فاز «${conflict}» تداخل دارد. هفته‌های آزاد از ${suggested.startWeek.toLocaleString("fa-IR")} شروع می‌شود.`,
      );
      setStartWeek(suggested.startWeek);
      setEndWeek(suggested.endWeek);
      return;
    }
    setRangeError(null);
    createPhase.mutate(
      {
        title: title.trim(),
        startWeek: s,
        endWeek: e,
      },
      {
        onSuccess: () => {
          setTitle("");
          setRangeError(null);
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <GuideBanner
        title="ساخت برنامه تغذیه"
        steps={[
          "فاز تغذیه را با بازه هفته مشخص کنید",
          "روزهای هفته را به فاز اضافه کنید",
          "برای هر روز وعده‌ها و مواد غذایی را انتخاب کنید",
        ]}
      />

      <Card className="border-border/70">
        <CardContent className="space-y-3 p-4">
          <p className="text-xs font-medium text-muted-foreground">فاز جدید</p>
          <div className="grid gap-2 sm:grid-cols-[1fr_5.5rem_5.5rem_auto]">
            <Input
              className="h-10 rounded-xl"
              placeholder="عنوان فاز"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              type="number"
              inputMode="numeric"
              className="h-10 rounded-xl"
              value={startWeek}
              onChange={(e) => {
                setStartWeek(Number(e.target.value) || 1);
                setRangeError(null);
              }}
              aria-label="از هفته"
            />
            <Input
              type="number"
              inputMode="numeric"
              className="h-10 rounded-xl"
              value={endWeek}
              onChange={(e) => {
                setEndWeek(Number(e.target.value) || 1);
                setRangeError(null);
              }}
              aria-label="تا هفته"
            />
            <Button
              type="button"
              className="h-10 rounded-xl"
              disabled={createPhase.isPending || !title.trim()}
              onClick={onAddPhase}
            >
              {createPhase.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
            </Button>
          </div>
          {rangeError ? (
            <p className="text-xs text-destructive">{rangeError}</p>
          ) : (
            <div className="space-y-1 text-[11px] text-muted-foreground">
              <p>
                بازه آزاد: هفته {suggested.startWeek.toLocaleString("fa-IR")} تا{" "}
                {suggested.endWeek.toLocaleString("fa-IR")}
              </p>
              {phases.length > 0 ? (
                <p className="leading-relaxed">
                  اشغال‌شده: {formatOccupiedSummary(phases)}
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {phases.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Utensils className="size-8 text-muted-foreground/50" />
            <p className="text-sm font-semibold">هنوز فازی ثبت نشده</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              با افزودن فاز می‌توانید روزها و وعده‌ها را تنظیم کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {phases.map((ph) => {
            const open = openPhaseId === ph.id;
            return (
              <li key={ph.id}>
                <Card className="overflow-hidden border-border/70">
                  <div className="h-1 bg-linear-to-l from-emerald-500/70 via-primary/40 to-transparent" />
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 p-4 text-start"
                    onClick={() =>
                      setOpenPhaseId((id) => (id === ph.id ? null : ph.id))
                    }
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{ph.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        هفته {ph.startWeek.toLocaleString("fa-IR")} تا{" "}
                        {ph.endWeek.toLocaleString("fa-IR")}
                      </p>
                    </div>
                    {open ? (
                      <ChevronUp className="size-4" />
                    ) : (
                      <ChevronDown className="size-4" />
                    )}
                  </button>
                  {open ? (
                    <CardContent className="space-y-3 border-t border-border/60 p-4">
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-xl text-destructive hover:text-destructive"
                          disabled={deletePhase.isPending}
                          onClick={() =>
                            setConfirm({
                              title: "حذف فاز",
                              description:
                                "این فاز و تمام روزها و وعده‌های آن حذف می‌شوند.",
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
                      <DietPhaseDays planId={planId} phase={ph} />
                    </CardContent>
                  ) : null}
                </Card>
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
  const [openDayId, setOpenDayId] = useState<string | null>(
    phase.days[0]?.id ?? null,
  );
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const used = new Set(
    phase.days.map((d) => d.weekday).filter((w): w is number => w != null),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <WeekdaySelect value={weekday} onChange={setWeekday} used={used} />
        <Button
          type="button"
          className="h-10 rounded-xl"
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
          روزی برای این فاز ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-2">
          {phase.days.map((day) => {
            const open = openDayId === day.id;
            return (
              <li
                key={day.id}
                className="rounded-xl border border-border/60 bg-muted/20"
              >
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-start"
                    onClick={() =>
                      setOpenDayId((id) => (id === day.id ? null : day.id))
                    }
                  >
                    <p className="text-sm font-medium">
                      {day.title ||
                        (day.weekday != null ? WEEKDAY_FA[day.weekday] : "روز")}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {day.meals.length.toLocaleString("fa-IR")} وعده
                    </p>
                  </button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-destructive"
                    disabled={deleteDay.isPending}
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
                {open ? (
                  <div className="border-t border-border/50 p-3">
                    <DayMeals
                      planId={planId}
                      dayId={day.id}
                      meals={day.meals}
                    />
                  </div>
                ) : null}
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

function DayMeals({
  planId,
  dayId,
  meals,
}: {
  planId: string;
  dayId: string;
  meals: {
    id: string;
    type: string;
    order: number;
    items: {
      id: string;
      foodName: string | null;
      quantityGrams: number;
    }[];
  }[];
}) {
  const addMeal = useAddDietMeal(planId);
  const delMeal = useDeleteDietMeal(planId);
  const [mealType, setMealType] = useState<MealType>("BREAKFAST");
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Select
          value={mealType}
          onValueChange={(v) => setMealType(v as MealType)}
        >
          <SelectTrigger className="h-10 w-36 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent dir="rtl">
            {MEAL_TYPES.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          className="h-10 rounded-xl"
          disabled={addMeal.isPending}
          onClick={() =>
            addMeal.mutate({
              dayId,
              input: {
                type: mealType,
                order: meals.length + 1,
                priority: "PRIMARY",
              },
            })
          }
        >
          {addMeal.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          <span className="ms-1">وعده</span>
        </Button>
      </div>

      {meals.length === 0 ? (
        <p className="py-3 text-center text-xs text-muted-foreground">
          هنوز وعده‌ای اضافه نشده است.
        </p>
      ) : (
        <ul className="space-y-2">
          {meals.map((meal) => {
            const typeLabel =
              MEAL_TYPES.find((m) => m.id === meal.type)?.label ?? meal.type;
            return (
              <li
                key={meal.id}
                className="rounded-lg border border-border/50 bg-card p-2.5"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[10px]"
                  >
                    {typeLabel}
                  </Badge>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive"
                    disabled={delMeal.isPending}
                    onClick={() =>
                      setConfirm({
                        title: "حذف وعده",
                        description: "این وعده و مواد غذایی آن حذف می‌شوند.",
                        onConfirm: () => {
                          delMeal.mutate(meal.id, {
                            onSettled: () => setConfirm(null),
                          });
                        },
                        pending: delMeal.isPending,
                      })
                    }
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
                <MealItems
                  planId={planId}
                  mealId={meal.id}
                  items={meal.items}
                />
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

function MealItems({
  planId,
  mealId,
  items,
}: {
  planId: string;
  mealId: string;
  items: { id: string; foodName: string | null; quantityGrams: number }[];
}) {
  const addItem = useAddDietMealItem(planId);
  const delItem = useDeleteDietMealItem(planId);
  const [query, setQuery] = useState("");
  const [grams, setGrams] = useState(100);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const searchQ = useCatalogFoodSearch(query, query.trim().length >= 1);

  return (
    <div className="space-y-2">
      <ul className="space-y-1">
        {items.map((it) => (
          <li
            key={it.id}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span className="min-w-0 truncate">
              {it.foodName || "غذا"}{" "}
              <span className="text-[11px] text-muted-foreground">
                ({it.quantityGrams.toLocaleString("fa-IR")} گرم)
              </span>
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 text-destructive"
              disabled={delItem.isPending}
              onClick={() =>
                setConfirm({
                  title: "حذف غذا",
                  description: "این مورد از وعده حذف می‌شود.",
                  onConfirm: () => {
                    delItem.mutate(it.id, {
                      onSettled: () => setConfirm(null),
                    });
                  },
                  pending: delItem.isPending,
                })
              }
            >
              <Trash2 className="size-3" />
            </Button>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-lg border border-dashed border-border/60 p-2">
        <div className="grid grid-cols-[1fr_5rem] gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute inset-s-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 rounded-xl ps-8 text-sm"
              placeholder="نام غذا را بنویسید"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Input
            type="number"
            inputMode="numeric"
            className="h-9 rounded-xl"
            placeholder="گرم"
            value={grams}
            onChange={(e) => setGrams(Number(e.target.value) || 1)}
          />
        </div>
        {query.trim().length >= 1 ? (
          <div className="max-h-32 overflow-y-auto">
            {searchQ.isLoading ? (
              <p className="py-2 text-center text-[11px] text-muted-foreground">
                در حال جستجو
              </p>
            ) : (searchQ.data ?? []).length === 0 ? (
              <p className="py-2 text-center text-[11px] text-muted-foreground">
                غذایی با این عبارت پیدا نشد
              </p>
            ) : (
              <ul>
                {(searchQ.data ?? []).slice(0, 10).map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-2 py-1.5 text-start text-sm hover:bg-muted/50"
                      disabled={addItem.isPending}
                      onClick={() =>
                        addItem.mutate(
                          {
                            mealId,
                            input: {
                              foodId: f.id,
                              quantityGrams: grams,
                            },
                          },
                          { onSuccess: () => setQuery("") },
                        )
                      }
                    >
                      <span className="truncate">{f.name}</span>
                      <Plus className="size-3.5 text-primary" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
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
