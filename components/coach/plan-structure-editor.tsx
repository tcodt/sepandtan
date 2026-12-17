"use client";

/**
 * Real-API plan structure editor (Phase C3).
 * Workout: Phase → Day → Exercise (catalog)
 * Diet: Phase → Day → Meal → Food item (catalog)
 */

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Trash2,
  Dumbbell,
  Utensils,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
      <div className="space-y-3">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQ.isError) {
    return (
      <Card className="border-destructive/25 bg-destructive/5">
        <CardContent className="py-8 text-center text-sm text-destructive">
          بارگذاری ساختار برنامه ناموفق بود
          <div className="mt-3">
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => void detailQ.refetch()}
            >
              تلاش دوباره
            </Button>
          </div>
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

/* ================================================================== */
/* Workout                                                            */
/* ================================================================== */

function WorkoutStructure({
  planId,
  phases,
}: {
  planId: string;
  phases: WorkoutPhase[];
}) {
  const createPhase = useCreateWorkoutPhase(planId);
  const deletePhase = useDeleteWorkoutPhase(planId);
  const [title, setTitle] = useState("");
  const [startWeek, setStartWeek] = useState(1);
  const [endWeek, setEndWeek] = useState(2);
  const [openPhaseId, setOpenPhaseId] = useState<string | null>(
    phases[0]?.id ?? null,
  );

  const onAddPhase = () => {
    if (!title.trim()) return;
    createPhase.mutate(
      {
        title: title.trim(),
        startWeek,
        endWeek: Math.max(endWeek, startWeek),
        order: startWeek,
      },
      {
        onSuccess: () => {
          setTitle("");
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Dumbbell className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold">فازها و روزهای تمرین</h2>
          <p className="text-[11px] text-muted-foreground">
            قرارداد سرور: فاز → روز هفته → حرکت از کاتالوگ
          </p>
        </div>
      </div>

      <Card className="border-border/70">
        <CardContent className="space-y-3 p-4">
          <p className="text-xs font-medium text-muted-foreground">فاز جدید</p>
          <div className="grid gap-2 sm:grid-cols-[1fr_5rem_5rem_auto]">
            <Input
              className="h-10 rounded-xl"
              placeholder="عنوان فاز (مثلاً پایه)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              type="number"
              className="h-10 rounded-xl"
              placeholder="از هفته"
              value={startWeek}
              onChange={(e) => setStartWeek(Number(e.target.value) || 1)}
            />
            <Input
              type="number"
              className="h-10 rounded-xl"
              placeholder="تا هفته"
              value={endWeek}
              onChange={(e) => setEndWeek(Number(e.target.value) || 1)}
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
              <span className="ms-1">فاز</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {phases.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border/80 px-4 py-10 text-center text-xs text-muted-foreground">
          هنوز فازی نیست. یک فاز بساز، بعد روزهای هفته را اضافه کن.
        </p>
      ) : (
        <ul className="space-y-3">
          {phases.map((ph) => {
            const open = openPhaseId === ph.id;
            return (
              <li key={ph.id}>
                <Card className="overflow-hidden border-border/70">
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
                        هفته {ph.startWeek.toLocaleString("fa-IR")}–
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
                          onClick={() => deletePhase.mutate(ph.id)}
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
      <div className="grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
        <select
          className="h-10 rounded-xl border border-input bg-background px-2 text-sm"
          value={weekday}
          onChange={(e) => setWeekday(Number(e.target.value))}
        >
          {Object.entries(WEEKDAY_FA).map(([k, label]) => (
            <option key={k} value={k} disabled={usedWeekdays.has(Number(k))}>
              {label}
            </option>
          ))}
        </select>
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
        <p className="text-center text-xs text-muted-foreground py-4">
          روزی ثبت نشده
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
                    onClick={() => deleteDay.mutate(day.id)}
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
  const searchQ = useCatalogExerciseSearch(query, query.trim().length >= 1);

  const onPick = (exerciseId: string, title: string) => {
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
      {
        onSuccess: () => setQuery(""),
      },
    );
    void title;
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
              onClick={() => delEx.mutate(ex.id)}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-xl border border-border/60 bg-background p-3">
        <p className="text-xs font-medium text-muted-foreground">
          افزودن از کاتالوگ حرکات
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px]">ست</Label>
            <Input
              type="number"
              className="h-9 rounded-xl"
              value={sets}
              onChange={(e) => setSets(Number(e.target.value) || 1)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">تکرار</Label>
            <Input
              className="h-9 rounded-xl"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              placeholder="8-12"
            />
          </div>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute inset-e-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-10 rounded-xl pe-10"
            placeholder="جستجوی حرکت…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {query.trim() ? (
          <ul className="max-h-40 space-y-1 overflow-y-auto">
            {searchQ.isLoading ? (
              <li className="py-3 text-center text-xs text-muted-foreground">
                <Loader2 className="mx-auto size-4 animate-spin" />
              </li>
            ) : (searchQ.data ?? []).length === 0 ? (
              <li className="py-3 text-center text-xs text-muted-foreground">
                نتیجه‌ای نیست
              </li>
            ) : (
              (searchQ.data ?? []).slice(0, 12).map((ex) => (
                <li key={ex.id}>
                  <button
                    type="button"
                    disabled={addEx.isPending}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-sm",
                      "hover:bg-accent",
                    )}
                    onClick={() => onPick(ex.id, ex.title)}
                  >
                    <span className="truncate">{ex.title}</span>
                    <Plus className="size-3.5 shrink-0 text-primary" />
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

/* ================================================================== */
/* Diet                                                               */
/* ================================================================== */

function DietStructure({
  planId,
  phases,
}: {
  planId: string;
  phases: DietPhase[];
}) {
  const createPhase = useCreateDietPhase(planId);
  const deletePhase = useDeleteDietPhase(planId);
  const [title, setTitle] = useState("");
  const [startWeek, setStartWeek] = useState(1);
  const [endWeek, setEndWeek] = useState(2);
  const [openPhaseId, setOpenPhaseId] = useState<string | null>(
    phases[0]?.id ?? null,
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <Utensils className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold">فازها و وعده‌های غذایی</h2>
          <p className="text-[11px] text-muted-foreground">
            قرارداد سرور: فاز → روز → وعده → ماده از کاتالوگ
          </p>
        </div>
      </div>

      <Card className="border-border/70">
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-2 sm:grid-cols-[1fr_5rem_5rem_auto]">
            <Input
              className="h-10 rounded-xl"
              placeholder="عنوان فاز"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              type="number"
              className="h-10 rounded-xl"
              value={startWeek}
              onChange={(e) => setStartWeek(Number(e.target.value) || 1)}
            />
            <Input
              type="number"
              className="h-10 rounded-xl"
              value={endWeek}
              onChange={(e) => setEndWeek(Number(e.target.value) || 1)}
            />
            <Button
              type="button"
              className="h-10 rounded-xl"
              disabled={createPhase.isPending || !title.trim()}
              onClick={() =>
                createPhase.mutate(
                  {
                    title: title.trim(),
                    startWeek,
                    endWeek: Math.max(endWeek, startWeek),
                  },
                  { onSuccess: () => setTitle("") },
                )
              }
            >
              {createPhase.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {phases.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border/80 px-4 py-10 text-center text-xs text-muted-foreground">
          فازی نیست — اول یک فاز بساز.
        </p>
      ) : (
        <ul className="space-y-3">
          {phases.map((ph) => {
            const open = openPhaseId === ph.id;
            return (
              <li key={ph.id}>
                <Card className="border-border/70">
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
                        هفته {ph.startWeek.toLocaleString("fa-IR")}–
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
                          className="h-8 rounded-xl text-destructive"
                          disabled={deletePhase.isPending}
                          onClick={() => deletePhase.mutate(ph.id)}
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
  const used = new Set(
    phase.days.map((d) => d.weekday).filter((w): w is number => w != null),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select
          className="h-10 rounded-xl border border-input bg-background px-2 text-sm"
          value={weekday}
          onChange={(e) => setWeekday(Number(e.target.value))}
        >
          {Object.entries(WEEKDAY_FA).map(([k, label]) => (
            <option key={k} value={k} disabled={used.has(Number(k))}>
              {label}
            </option>
          ))}
        </select>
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
                  onClick={() => deleteDay.mutate(day.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              {open ? (
                <div className="border-t border-border/50 p-3">
                  <DayMeals planId={planId} dayId={day.id} meals={day.meals} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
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
    items: { id: string; foodName: string | null; quantityGrams: number }[];
  }[];
}) {
  const addMeal = useAddDietMeal(planId);
  const delMeal = useDeleteDietMeal(planId);
  const addItem = useAddDietMealItem(planId);
  const delItem = useDeleteDietMealItem(planId);
  const [mealType, setMealType] = useState<MealType>("BREAKFAST");
  const [foodQuery, setFoodQuery] = useState("");
  const [grams, setGrams] = useState(100);
  const [targetMealId, setTargetMealId] = useState<string | null>(
    meals[0]?.id ?? null,
  );
  const foodQ = useCatalogFoodSearch(foodQuery, foodQuery.trim().length >= 1);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select
          className="h-9 rounded-xl border border-input bg-background px-2 text-sm"
          value={mealType}
          onChange={(e) => setMealType(e.target.value as MealType)}
        >
          {MEAL_TYPES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <Button
          type="button"
          size="sm"
          className="h-9 rounded-xl"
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
          <Plus className="me-1 size-3.5" />
          وعده
        </Button>
      </div>

      <ul className="space-y-2">
        {meals.map((meal) => {
          const label =
            MEAL_TYPES.find((m) => m.id === meal.type)?.label ?? meal.type;
          const active = targetMealId === meal.id;
          return (
            <li
              key={meal.id}
              className={cn(
                "rounded-lg border border-border/50 bg-card p-2.5",
                active && "ring-1 ring-primary/30",
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="text-sm font-medium"
                  onClick={() => setTargetMealId(meal.id)}
                >
                  {label}
                  <Badge variant="secondary" className="ms-2 text-[10px]">
                    {meal.items.length.toLocaleString("fa-IR")} آیتم
                  </Badge>
                </button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7 text-destructive"
                  disabled={delMeal.isPending}
                  onClick={() => delMeal.mutate(meal.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              <ul className="space-y-1">
                {meal.items.map((it) => (
                  <li
                    key={it.id}
                    className="flex items-center justify-between text-xs text-muted-foreground"
                  >
                    <span>
                      {it.foodName || "غذا"} ·{" "}
                      {it.quantityGrams.toLocaleString("fa-IR")} گرم
                    </span>
                    <button
                      type="button"
                      className="text-destructive"
                      disabled={delItem.isPending}
                      onClick={() => delItem.mutate(it.id)}
                    >
                      حذف
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>

      {targetMealId ? (
        <div className="space-y-2 rounded-xl border border-border/60 p-3">
          <p className="text-xs text-muted-foreground">
            افزودن ماده به وعده انتخاب‌شده
          </p>
          <div className="flex gap-2">
            <Input
              type="number"
              className="h-9 w-24 rounded-xl"
              value={grams}
              onChange={(e) => setGrams(Number(e.target.value) || 1)}
            />
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute inset-e-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-9 rounded-xl pe-9"
                placeholder="جستجوی غذا…"
                value={foodQuery}
                onChange={(e) => setFoodQuery(e.target.value)}
              />
            </div>
          </div>
          {foodQuery.trim() ? (
            <ul className="max-h-32 space-y-1 overflow-y-auto">
              {(foodQ.data ?? []).slice(0, 10).map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-accent"
                    disabled={addItem.isPending}
                    onClick={() =>
                      addItem.mutate(
                        {
                          mealId: targetMealId,
                          input: {
                            foodId: f.id,
                            quantityGrams: grams,
                          },
                        },
                        { onSuccess: () => setFoodQuery("") },
                      )
                    }
                  >
                    <span>{f.name}</span>
                    <Plus className="size-3.5 text-primary" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
