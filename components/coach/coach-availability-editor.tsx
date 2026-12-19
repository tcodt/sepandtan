"use client";

/**
 * D4 — Coach availability
 * weekday API: 1..7 (CreateAvailabilityDto.minimum = 1)
 * Shadcn Select + TimePicker · AlertDialog · no em-dash
 */

import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarClock, Loader2, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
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
import { TimePicker } from "@/components/shared/time-picker";
import {
  useCreateAvailability,
  useDeleteAvailability,
  useMyAvailability,
} from "@/features/coaches/availability-hooks";
import {
  WEEKDAY_FA,
  weekdayLabel,
  type AvailabilityItem,
} from "@/features/coaches/availability-api";

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;

const schema = z
  .object({
    weekday: z.number().int().min(1, "روز هفته لازم است").max(7),
    startTime: z.string().regex(timeRe, "فرمت ساعت: HH:MM"),
    endTime: z.string().regex(timeRe, "فرمت ساعت: HH:MM"),
  })
  .refine((v) => v.startTime < v.endTime, {
    message: "ساعت پایان باید بعد از شروع باشد",
    path: ["endTime"],
  });

type FormValues = z.infer<typeof schema>;

const WEEKDAY_OPTIONS = ([1, 2, 3, 4, 5, 6, 7] as const).map((d) => ({
  value: d,
  label: WEEKDAY_FA[d]!,
}));

export function CoachAvailabilityEditor() {
  const listQ = useMyAvailability(true);
  const createMut = useCreateAvailability();
  const deleteMut = useDeleteAvailability();

  const [openForm, setOpenForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AvailabilityItem | null>(
    null,
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      weekday: 1,
      startTime: "09:00",
      endTime: "13:00",
    },
  });

  const weekday = useWatch({ control: form.control, name: "weekday" });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMut.mutateAsync({
      weekday: values.weekday,
      startTime: values.startTime,
      endTime: values.endTime,
    });
    form.reset({
      weekday: values.weekday,
      startTime: "09:00",
      endTime: "13:00",
    });
    setOpenForm(false);
  });

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteMut.mutateAsync(pendingDelete.id);
    setPendingDelete(null);
  };

  if (listQ.isLoading) {
    return <Skeleton className="h-40 w-full rounded-2xl" />;
  }

  if (listQ.isError) {
    return (
      <Card className="border-destructive/25 bg-destructive/5">
        <CardContent className="space-y-2 py-8 text-center">
          <p className="text-sm text-destructive">
            دریافت بازه‌های حضور ناموفق بود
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
    );
  }

  const items = listQ.data ?? [];

  return (
    <>
      <Card className="border-border/70">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <CalendarClock className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-sm font-semibold">زمان‌های حضور</h2>
                <p className="text-[11px] text-muted-foreground">
                  روز و بازه ساعتی قابل مشاهده برای هنرجو
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant={openForm ? "secondary" : "default"}
              className="rounded-xl"
              onClick={() => setOpenForm((v) => !v)}
            >
              <Plus className="me-1 size-3.5" />
              {openForm ? "بستن" : "افزودن"}
            </Button>
          </div>

          {openForm ? (
            <form
              onSubmit={onSubmit}
              className="space-y-3 rounded-2xl border border-border/70 bg-muted/15 p-3 sm:p-4"
            >
              <div className="space-y-1.5">
                <Label>روز هفته</Label>
                <Select
                  value={String(weekday)}
                  onValueChange={(v) =>
                    form.setValue("weekday", Number(v), {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger className="h-11 w-full rounded-xl">
                    <SelectValue placeholder="انتخاب روز" />
                  </SelectTrigger>
                  <SelectContent>
                    {WEEKDAY_OPTIONS.map((d) => (
                      <SelectItem key={d.value} value={String(d.value)}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.weekday ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.weekday.message}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>از ساعت</Label>
                  <Controller
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <TimePicker
                        value={field.value}
                        onChange={field.onChange}
                        aria-label="ساعت شروع"
                      />
                    )}
                  />
                  {form.formState.errors.startTime ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.startTime.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label>تا ساعت</Label>
                  <Controller
                    control={form.control}
                    name="endTime"
                    render={({ field }) => (
                      <TimePicker
                        value={field.value}
                        onChange={field.onChange}
                        aria-label="ساعت پایان"
                      />
                    )}
                  />
                  {form.formState.errors.endTime ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.endTime.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <Button
                type="submit"
                className="h-11 w-full rounded-xl font-semibold"
                disabled={createMut.isPending}
              >
                {createMut.isPending ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : null}
                ثبت بازه
              </Button>
            </form>
          ) : null}

          {items.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              هنوز بازه حضوری تعریف نشده است
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {weekdayLabel(row.weekday)}
                    </p>
                    <p className="text-[11px] tabular-nums text-muted-foreground">
                      {row.startTime} تا {row.endTime}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0 rounded-xl text-destructive hover:text-destructive"
                    aria-label="حذف بازه"
                    onClick={() => setPendingDelete(row)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف بازه حضور؟</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `${weekdayLabel(pendingDelete.weekday)} · از ${pendingDelete.startTime} تا ${pendingDelete.endTime} حذف می‌شود.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">انصراف</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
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
    </>
  );
}
