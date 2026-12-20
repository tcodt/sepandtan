"use client";

/**
 * Create coach plan — swagger APIs + PriceInput + SepandTan UI
 * Mobile nav stays visible (not builder route).
 */

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Loader2,
  Utensils,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PriceInput } from "@/components/ui/price-input";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import {
  useCreateDietPlan,
  useCreateWorkoutPlan,
} from "@/features/coach/plans/hooks";
import type { PlanKind } from "@/features/coach/plans/types";
import { cn } from "@/lib/utils";

const schema = z.object({
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(120),
  description: z.string().trim().max(2000).optional(),
  price: z.number().min(0, "قیمت نامعتبر"),
  discountPrice: z.number().min(0).optional(),
  durationWeeks: z.number().min(1).max(52).optional(),
  coverUrl: z.string().trim().min(1, "کاور الزامی است"),
  note: z.string().trim().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

export default function NewCoachPlanPage() {
  const router = useRouter();
  const [kind, setKind] = useState<PlanKind>("workout");
  const createWorkout = useCreateWorkoutPlan();
  const createDiet = useCreateDietPlan();
  const titleId = useId();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      price: 0,
      discountPrice: 0,
      durationWeeks: 4,
      coverUrl: "",
      note: "",
    },
  });

  const pending = createWorkout.isPending || createDiet.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    const coverImage = values.coverUrl.trim() ? [values.coverUrl.trim()] : [];
    if (coverImage.length === 0) {
      form.setError("coverUrl", { message: "کاور الزامی است" });
      return;
    }

    const discount =
      typeof values.discountPrice === "number" &&
      values.discountPrice > 0 &&
      !Number.isNaN(values.discountPrice)
        ? values.discountPrice
        : undefined;
    const weeks =
      typeof values.durationWeeks === "number" &&
      !Number.isNaN(values.durationWeeks)
        ? values.durationWeeks
        : undefined;

    const base = {
      title: values.title,
      description: values.description || undefined,
      price: values.price,
      discountPrice: discount,
      durationWeeks: weeks,
      coverImage,
      note: values.note || undefined,
      source: "COACH" as const,
    };

    if (kind === "workout") {
      const plan = await createWorkout.mutateAsync(base);
      router.replace(`/coach/plans/${plan.id}/edit?kind=workout`);
      return;
    }

    const plan = await createDiet.mutateAsync(base);
    router.replace(`/coach/plans/${plan.id}/edit?kind=diet`);
  });

  return (
    <div dir="rtl" className="mx-auto w-full max-w-2xl space-y-4">
      <div className="flex items-center gap-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ms-2 h-9 gap-1.5 rounded-xl px-2"
        >
          <Link href="/coach/plans">
            <ArrowRight className="size-4" />
            برنامه‌ها
          </Link>
        </Button>
      </div>

      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight">برنامه جدید</h1>
        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          نوع و مشخصات پایه را وارد کنید. ساختار روزها را در مرحله بعد می‌سازید.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5">
        {(
          [
            {
              id: "workout" as const,
              label: "تمرین",
              desc: "فاز و حرکت",
              icon: Dumbbell,
            },
            {
              id: "diet" as const,
              label: "تغذیه",
              desc: "وعده و غذا",
              icon: Utensils,
            },
          ] as const
        ).map((opt) => {
          const Icon = opt.icon;
          const active = kind === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setKind(opt.id)}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border p-3 text-start transition-colors",
                active
                  ? "border-primary bg-primary/10 ring-1 ring-primary/20"
                  : "border-border/70 bg-card hover:bg-muted/50",
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  active
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-semibold">
                  {opt.label}
                  {active ? (
                    <CheckCircle2 className="size-3.5 text-primary" />
                  ) : null}
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  {opt.desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <Card className="border-border/70 shadow-none">
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={titleId}>عنوان</Label>
              <Input
                id={titleId}
                className="h-11 rounded-xl"
                placeholder={
                  kind === "workout"
                    ? "مثلاً هایپرتروفی ۸ هفته"
                    : "مثلاً کاهش وزن متعادل"
                }
                {...form.register("title")}
              />
              {form.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>توضیح (اختیاری)</Label>
              <Textarea
                rows={3}
                className="resize-none rounded-xl"
                placeholder="هدف و سطح برنامه"
                {...form.register("description")}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>قیمت (تومان)</Label>
                <Controller
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <PriceInput
                      value={field.value ?? 0}
                      onChange={(n) => field.onChange(n)}
                      placeholder="۰"
                    />
                  )}
                />
                {form.formState.errors.price ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.price.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label>قیمت با تخفیف</Label>
                <Controller
                  control={form.control}
                  name="discountPrice"
                  render={({ field }) => (
                    <PriceInput
                      value={field.value ?? 0}
                      onChange={(n) => field.onChange(n)}
                      placeholder="اختیاری"
                    />
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>مدت (هفته)</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                {...form.register("durationWeeks", { valueAsNumber: true })}
              />
            </div>

            <Controller
              control={form.control}
              name="coverUrl"
              render={({ field }) => (
                <ImageUploadField
                  label="کاور برنامه"
                  value={field.value || null}
                  onChange={(url) => {
                    field.onChange(url ?? "");
                    if (url) form.clearErrors("coverUrl");
                  }}
                  useCase="THUMBNAIL"
                  alt={form.getValues("title") || "کاور"}
                  hint="تصویر کاور را آپلود کنید"
                />
              )}
            />
            {form.formState.errors.coverUrl ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.coverUrl.message}
              </p>
            ) : null}

            <div className="space-y-1.5">
              <Label>یادداشت داخلی</Label>
              <Textarea
                rows={2}
                className="resize-none rounded-xl"
                placeholder="فقط برای خودتان"
                {...form.register("note")}
              />
            </div>

            <Button
              type="submit"
              className="h-11 w-full rounded-xl font-semibold"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              ایجاد و ادامه
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
