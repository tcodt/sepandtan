"use client";

/**
 * Phase C — plan edit (swagger only)
 * Flow: /coach/plans/new → create → /coach/plans/[planId]/edit?kind=
 * Meta: PUT /workout|diet/plan/{id}
 * Publish: PATCH .../publish
 * Structure: PlanStructureEditor
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Loader2,
  Save,
  Send,
  AlertTriangle,
  Layers,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PriceInput } from "@/components/ui/price-input";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { PlanStructureEditor } from "@/components/coach/plan-structure-editor";
import {
  fetchMyTemplatePlanById,
  updateDietPlan,
  updateWorkoutPlan,
  togglePublishTemplatePlan,
} from "@/features/coach/plans/api";
import type { PlanKind } from "@/features/coach/plans/types";
import { getErrorMessage } from "@/lib/api/client";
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

function parseKind(raw: string | null): PlanKind {
  return raw === "diet" ? "diet" : "workout";
}

export default function EditPlanPage() {
  const params = useParams();
  const search = useSearchParams();
  const router = useRouter();
  const planId = String(params.planId ?? "");
  const kind = parseKind(search.get("kind"));

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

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

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!planId) return;
      setLoading(true);
      setLoadError(null);
      try {
        const plan = await fetchMyTemplatePlanById(planId, kind);
        if (cancelled) return;
        setPublished(plan.isPublished);
        form.reset({
          title: plan.title,
          description: plan.description ?? "",
          price: plan.price,
          discountPrice: plan.discountPrice ?? 0,
          durationWeeks: plan.durationWeeks ?? 4,
          coverUrl: plan.coverImage[0] ?? "",
          note: typeof plan.raw.note === "string" ? plan.raw.note : "",
        });
      } catch (e) {
        if (cancelled) return;
        setLoadError(getErrorMessage(e, "بارگذاری برنامه ناموفق بود"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [planId, kind, form]);

  const kindLabel = kind === "workout" ? "تمرین" : "تغذیه";

  const onSave = form.handleSubmit(async (values) => {
    const coverImage = values.coverUrl?.trim() ? [values.coverUrl.trim()] : [];
    if (coverImage.length === 0) {
      form.setError("coverUrl", { message: "کاور الزامی است" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: values.title,
        description: values.description || undefined,
        price: values.price,
        discountPrice:
          typeof values.discountPrice === "number" &&
          values.discountPrice > 0 &&
          !Number.isNaN(values.discountPrice)
            ? values.discountPrice
            : undefined,
        durationWeeks:
          typeof values.durationWeeks === "number" &&
          !Number.isNaN(values.durationWeeks)
            ? values.durationWeeks
            : undefined,
        coverImage,
        note: values.note || undefined,
      };
      if (kind === "workout") {
        await updateWorkoutPlan(planId, payload);
      } else {
        await updateDietPlan(planId, payload);
      }
      toast.success("ذخیره شد");
    } catch (e) {
      toast.error(getErrorMessage(e, "ذخیره ناموفق بود"));
    } finally {
      setSaving(false);
    }
  });

  const onTogglePublish = async () => {
    setPublishing(true);
    try {
      const res = await togglePublishTemplatePlan(planId, kind);
      if (res) setPublished(res.isPublished);
      else setPublished((p) => !p);
      toast.success(published ? "انتشار لغو شد" : "برنامه منتشر شد");
    } catch (e) {
      toast.error(getErrorMessage(e, "تغییر وضعیت انتشار ناموفق بود"));
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div
        dir="rtl"
        className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 sm:px-0"
      >
        <Skeleton className="h-10 w-40 rounded-xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        dir="rtl"
        className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 sm:px-0"
      >
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl"
        >
          <Link href="/coach/plans">
            <ArrowRight className="size-4" />
            بازگشت
          </Link>
        </Button>
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <AlertTriangle className="size-8 text-destructive/70" />
            <p className="text-sm font-semibold text-destructive">
              {loadError}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => router.refresh()}
            >
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ms-2 gap-1.5 rounded-xl"
        >
          <Link href="/coach/plans">
            <ArrowRight className="size-4" />
            برنامه‌ها
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="rounded-full text-[10px]">
            {kindLabel}
          </Badge>
          <Badge
            variant="outline"
            className={cn(
              "rounded-full text-[10px]",
              published
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
            )}
          >
            {published ? "منتشرشده" : "پیش‌نویس"}
          </Badge>
        </div>
      </div>

      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          ویرایش برنامه
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          مشخصات پایه را ذخیره کنید، سپس فاز و روزها را در بخش ساختار بسازید.
        </p>
      </header>

      <Card className="border-border/70">
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={onSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">عنوان</Label>
              <Input
                id="title"
                className="h-11 rounded-xl"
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
                className="resize-none rounded-xl"
                {...form.register("description")}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>قیمت (تومان)</Label>
                <Controller
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <PriceInput
                      value={field.value ?? 0}
                      onChange={(n) => field.onChange(n)}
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
              <div className="space-y-1.5 sm:col-span-2 sm:max-w-xs">
                <Label>مدت (هفته)</Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  className="h-11 rounded-xl"
                  {...form.register("durationWeeks", { valueAsNumber: true })}
                />
              </div>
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
                {...form.register("note")}
              />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="submit"
                className="h-11 flex-1 rounded-xl"
                disabled={saving || publishing}
              >
                {saving ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : (
                  <Save className="me-2 size-4" />
                )}
                ذخیره مشخصات
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 flex-1 rounded-xl"
                disabled={saving || publishing}
                onClick={() => void onTogglePublish()}
              >
                {publishing ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : (
                  <Send className="me-2 size-4" />
                )}
                {published ? "لغو انتشار" : "انتشار"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Layers className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">ساختار برنامه</h2>
            <p className="text-[11px] text-muted-foreground">
              {kind === "workout" ? "فاز، روز و حرکت" : "فاز، روز، وعده و غذا"}
            </p>
          </div>
        </div>
        <PlanStructureEditor planId={planId} kind={kind} />
      </section>
    </div>
  );
}
