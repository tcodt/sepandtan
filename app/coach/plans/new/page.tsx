"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateDietPlan,
  useCreateWorkoutPlan,
} from "@/features/coach/plans/hooks";
import type { PlanKind } from "@/features/coach/plans/types";
import { cn } from "@/lib/utils";

/**
 * Do NOT use z.coerce.number() with zodResolver — input/output types diverge
 * and break Resolver generics. Use z.number() + register({ valueAsNumber: true }).
 */
const schema = z.object({
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(120),
  description: z.string().trim().max(2000).optional(),
  price: z.number().min(0, "قیمت نامعتبر"),
  discountPrice: z.number().min(0).optional(),
  durationWeeks: z.number().min(1).max(52).optional(),
  coverUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\//i.test(v), {
      message: "آدرس تصویر معتبر نیست",
    }),
  note: z.string().trim().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

export default function NewCoachPlanPage() {
  const router = useRouter();
  const [kind, setKind] = useState<PlanKind>("workout");
  const createWorkout = useCreateWorkoutPlan();
  const createDiet = useCreateDietPlan();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      price: 0,
      discountPrice: undefined,
      durationWeeks: 4,
      coverUrl: "",
      note: "",
    },
  });

  const pending = createWorkout.isPending || createDiet.isPending;
  const titleId = useId();

  const coverUrl = useWatch({
    control: form.control,
    name: "coverUrl",
    defaultValue: "",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const coverImage = values.coverUrl?.trim() ? [values.coverUrl.trim()] : [];
    if (coverImage.length === 0) {
      form.setError("coverUrl", { message: "کاور الزامی است" });
      return;
    }

    const discount =
      typeof values.discountPrice === "number" &&
      !Number.isNaN(values.discountPrice)
        ? values.discountPrice
        : undefined;
    const weeks =
      typeof values.durationWeeks === "number" &&
      !Number.isNaN(values.durationWeeks)
        ? values.durationWeeks
        : undefined;

    if (kind === "workout") {
      const plan = await createWorkout.mutateAsync({
        title: values.title,
        description: values.description || undefined,
        price: values.price,
        discountPrice: discount,
        durationWeeks: weeks,
        coverImage,
        note: values.note || undefined,
        source: "COACH",
      });
      router.replace(`/coach/plans/${plan.id}/edit?kind=workout`);
      return;
    }

    const plan = await createDiet.mutateAsync({
      title: values.title,
      description: values.description || undefined,
      price: values.price,
      discountPrice: discount,
      durationWeeks: weeks,
      coverImage,
      note: values.note || undefined,
      source: "COACH",
    });
    router.replace(`/coach/plans/${plan.id}/edit?kind=diet`);
  });

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-lg space-y-5 px-4 py-5 sm:px-6 sm:py-7"
    >
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight">برنامه جدید</h1>
        <p className="text-xs text-muted-foreground">
          مشخصات پایه را وارد کنید؛ جزئیات روزها را بعداً ویرایش می‌کنید.
        </p>
      </header>

      <div className="flex gap-2">
        {(
          [
            ["workout", "تمرین"],
            ["diet", "تغذیه"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={kind === id ? "default" : "outline"}
            className="h-9 flex-1"
            onClick={() => setKind(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      <Card className="border-border/70">
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={titleId}>عنوان</Label>
              <Input
                id={titleId}
                className="h-11"
                {...form.register("title")}
              />
              {form.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>توضیح</Label>
              <Textarea
                rows={3}
                className="resize-none"
                {...form.register("description")}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>قیمت (تومان)</Label>
                <Input
                  type="number"
                  className="h-11"
                  {...form.register("price", { valueAsNumber: true })}
                />
                {form.formState.errors.price ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.price.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label>قیمت با تخفیف</Label>
                <Input
                  type="number"
                  className="h-11"
                  {...form.register("discountPrice", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>مدت (هفته)</Label>
                <Input
                  type="number"
                  className="h-11"
                  {...form.register("durationWeeks", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>آدرس تصویر کاور</Label>
              <Input
                className="h-11 font-mono text-xs"
                dir="ltr"
                placeholder="https://…"
                {...form.register("coverUrl")}
              />
              {form.formState.errors.coverUrl ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.coverUrl.message}
                </p>
              ) : null}
              {coverUrl?.trim() ? (
                <div className="overflow-hidden rounded-lg border border-border/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt=""
                    className="h-32 w-full object-cover"
                  />
                </div>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>یادداشت داخلی</Label>
              <Textarea
                rows={2}
                className="resize-none"
                {...form.register("note")}
              />
            </div>

            <Button type="submit" className="h-11 w-full" disabled={pending}>
              {pending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              ایجاد و ادامه ویرایش
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className={cn("text-center text-[11px] text-muted-foreground")}>
        برای انتشار، بعداً فاز و روزها را کامل کنید.
      </p>
    </div>
  );
}
