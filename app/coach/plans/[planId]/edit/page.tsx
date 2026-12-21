"use client";

/**
 * Coach plan edit — interactive redesign
 * Swagger: PUT /workout/plan/{id} · dietPlanId link · structure editor
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Loader2,
  Save,
  Send,
  AlertTriangle,
  Layers,
  Sparkles,
  Eye,
  EyeOff,
  Link2,
  Utensils,
  Dumbbell,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PriceInput } from "@/components/ui/price-input";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { PlanStructureEditor } from "@/components/coach/plan-structure-editor";
import { PlanPreviewCard } from "@/components/coach/plan-preview-card";
import {
  fetchMyTemplatePlanById,
  updateDietPlan,
  updateWorkoutPlan,
  togglePublishTemplatePlan,
} from "@/features/coach/plans/api";
import { useMyTemplatePlans } from "@/features/coach/plans/hooks";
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
  dietPlanId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const DURATION_PRESETS = [4, 6, 8, 12] as const;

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
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [countRating, setCountRating] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const dietPlansQ = useMyTemplatePlans(
    kind === "workout"
      ? { kind: "diet", published: "all", limit: 50 }
      : { kind: "diet", limit: 1 },
  );
  const dietOptions = useMemo(
    () => (kind === "workout" ? (dietPlansQ.data ?? []) : []),
    [kind, dietPlansQ.data],
  );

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
      dietPlanId: "",
    },
  });

  const watched = useWatch({ control: form.control });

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
        setAvgRating(plan.avgRating);
        setCountRating(plan.countRating);
        const rawDiet =
          plan.dietPlanId ??
          (typeof plan.raw?.dietPlanId === "string"
            ? plan.raw.dietPlanId
            : "") ??
          "";
        form.reset({
          title: plan.title,
          description: plan.description ?? "",
          price: plan.price,
          discountPrice: plan.discountPrice ?? 0,
          durationWeeks: plan.durationWeeks ?? 4,
          coverUrl: plan.coverImage[0] ?? "",
          note: typeof plan.raw?.note === "string" ? plan.raw.note : "",
          dietPlanId: rawDiet || "",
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
  const KindIcon = kind === "workout" ? Dumbbell : Utensils;

  const onSave = form.handleSubmit(async (values) => {
    const coverImage = values.coverUrl?.trim() ? [values.coverUrl.trim()] : [];
    if (coverImage.length === 0) {
      form.setError("coverUrl", { message: "کاور الزامی است" });
      return;
    }
    setSaving(true);
    try {
      if (kind === "workout") {
        const dietId = values.dietPlanId?.trim();
        await updateWorkoutPlan(planId, {
          title: values.title,
          description: values.description || undefined,
          price: values.price,
          discountPrice:
            typeof values.discountPrice === "number" && values.discountPrice > 0
              ? values.discountPrice
              : undefined,
          durationWeeks:
            typeof values.durationWeeks === "number" &&
            !Number.isNaN(values.durationWeeks)
              ? values.durationWeeks
              : undefined,
          coverImage,
          note: values.note || undefined,
          dietPlanId: dietId ? dietId : null,
        });
      } else {
        await updateDietPlan(planId, {
          title: values.title,
          description: values.description || undefined,
          price: values.price,
          discountPrice:
            typeof values.discountPrice === "number" && values.discountPrice > 0
              ? values.discountPrice
              : undefined,
          durationWeeks:
            typeof values.durationWeeks === "number" &&
            !Number.isNaN(values.durationWeeks)
              ? values.durationWeeks
              : undefined,
          coverImage,
          note: values.note || undefined,
        });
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
        className="mx-auto w-full min-w-0 max-w-4xl space-y-4 px-4 py-4 sm:px-6"
      >
        <Skeleton className="h-10 w-40 rounded-xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        dir="rtl"
        className="mx-auto w-full min-w-0 max-w-3xl space-y-4 px-4 py-4 sm:px-6"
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
      className="relative mx-auto w-full min-w-0 max-w-full space-y-5 overflow-x-clip px-4 py-4 sm:max-w-4xl sm:space-y-6 sm:px-6 sm:py-6"
    >
      {/* Soft ambient glows rendered as radial gradients.
          No elements extend outside the container, so nothing is clipped
          into a hard edge and no horizontal scroll can ever appear. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            "radial-gradient(600px 420px at 88% 0%, hsl(var(--primary) / 0.10), transparent 70%), radial-gradient(520px 380px at 8% 32%, rgba(16,185,129,0.09), transparent 70%)",
        }}
      />

      <div className="relative flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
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
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="gap-1 rounded-full border-border/70 text-[10px]"
          >
            <KindIcon className="size-3" />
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

      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative w-full min-w-0 space-y-1"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              ویرایش برنامه
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              مشخصات، اتصال تغذیه و ساختار را یکجا مدیریت کنید
            </p>
          </div>
        </div>
      </motion.header>

      {/* Preview toggle */}
      <div className="relative flex w-full min-w-0 flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={showPreview ? "default" : "outline"}
          className="h-10 max-w-full gap-2 rounded-xl"
          onClick={() => setShowPreview((v) => !v)}
        >
          {showPreview ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
          <span className="truncate">
            {showPreview ? "بستن پیش‌نمایش" : "پیش‌نمایش کارت عمومی"}
          </span>
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {showPreview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, height: 0, scale: 0.96 }}
            animate={{ opacity: 1, height: "auto", scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            className="relative w-full min-w-0 overflow-hidden"
          >
            <div className="mx-auto w-full max-w-sm pb-2">
              <PlanPreviewCard
                plan={{
                  title: watched.title || "عنوان برنامه",
                  description: watched.description,
                  coverUrl: watched.coverUrl,
                  price: watched.price ?? 0,
                  discountPrice: watched.discountPrice,
                  kind,
                  isPublished: published,
                  durationWeeks: watched.durationWeeks,
                  avgRating,
                  countRating,
                }}
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Meta form */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.35 }}
        className="relative w-full min-w-0"
      >
        <Card className="relative w-full min-w-0 overflow-hidden border-border/70 shadow-sm">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-400/80 to-transparent"
          />
          <CardContent className="w-full min-w-0 p-3 sm:p-5">
            <form onSubmit={onSave} className="w-full min-w-0 space-y-5">
              <section className="min-w-0 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground">
                  مشخصات اصلی
                </p>
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="title">عنوان</Label>
                  <Input
                    id="title"
                    className="h-11 w-full min-w-0 rounded-xl"
                    {...form.register("title")}
                  />
                  {form.formState.errors.title ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.title.message}
                    </p>
                  ) : null}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label>توضیح</Label>
                  <Textarea
                    rows={3}
                    className="w-full min-w-0 resize-none rounded-xl"
                    {...form.register("description")}
                  />
                </div>
              </section>

              <section className="min-w-0 space-y-3 border-t border-border/50 pt-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  قیمت و مدت
                </p>
                <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="min-w-0 space-y-1.5">
                    <Label>قیمت (تومان)</Label>
                    <div className="w-full min-w-0">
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
                    </div>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label>قیمت با تخفیف</Label>
                    <div className="w-full min-w-0">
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
                </div>

                <div className="min-w-0 space-y-2">
                  <Label>مدت برنامه (هفته)</Label>
                  <div className="flex min-w-0 flex-wrap gap-1.5">
                    {DURATION_PRESETS.map((w) => {
                      const active = watched.durationWeeks === w;
                      return (
                        <button
                          key={w}
                          type="button"
                          onClick={() =>
                            form.setValue("durationWeeks", w, {
                              shouldDirty: true,
                            })
                          }
                          className={cn(
                            "h-9 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors",
                            active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border/80 text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {w.toLocaleString("fa-IR")} هفته
                        </button>
                      );
                    })}
                  </div>
                  <Input
                    type="number"
                    inputMode="numeric"
                    className="mt-1 h-10 w-full min-w-0 max-w-32 rounded-xl"
                    {...form.register("durationWeeks", { valueAsNumber: true })}
                  />
                </div>
              </section>

              {kind === "workout" ? (
                <section className="min-w-0 space-y-3 border-t border-border/50 pt-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <Link2 className="size-4 shrink-0 text-primary" />
                    <p className="min-w-0 text-xs font-semibold text-muted-foreground">
                      اتصال برنامه تغذیه
                    </p>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    اگر قالب تغذیه دارید، می‌توانید آن را به این برنامه تمرین
                    وصل کنید تا با هم ارائه شود.
                  </p>
                  <Controller
                    control={form.control}
                    name="dietPlanId"
                    render={({ field }) => (
                      <Select
                        value={field.value || "__none__"}
                        onValueChange={(v) =>
                          field.onChange(v === "__none__" ? "" : v)
                        }
                        disabled={dietPlansQ.isLoading}
                      >
                        <SelectTrigger className="h-11 w-full min-w-0 rounded-xl">
                          <SelectValue placeholder="انتخاب برنامه تغذیه" />
                        </SelectTrigger>
                        <SelectContent dir="rtl">
                          <SelectItem value="__none__">
                            بدون برنامه تغذیه
                          </SelectItem>
                          {dietOptions.map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.title}
                              {d.isPublished ? " (منتشر)" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {!dietPlansQ.isLoading && dietOptions.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground">
                      هنوز قالب تغذیه‌ای نساخته‌اید. از بخش برنامه‌ها یک برنامه
                      تغذیه بسازید.
                    </p>
                  ) : null}
                </section>
              ) : null}

              <section className="min-w-0 space-y-3 border-t border-border/50 pt-4">
                <div className="w-full min-w-0">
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
                </div>
                {form.formState.errors.coverUrl ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.coverUrl.message}
                  </p>
                ) : null}
                <div className="min-w-0 space-y-1.5">
                  <Label>یادداشت داخلی</Label>
                  <Textarea
                    rows={2}
                    className="w-full min-w-0 resize-none rounded-xl"
                    {...form.register("note")}
                  />
                </div>
              </section>

              <div className="flex w-full min-w-0 flex-col gap-2 border-t border-border/50 pt-4 sm:flex-row">
                <Button
                  type="submit"
                  className="h-11 w-full min-w-0 rounded-xl sm:flex-1"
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
                  className="h-11 w-full min-w-0 rounded-xl sm:flex-1"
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
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.35 }}
        className="relative w-full min-w-0 space-y-3"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Layers className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold">ساختار برنامه</h2>
            <p className="text-[11px] text-muted-foreground">
              {kind === "workout"
                ? "فاز، روز، حرکت، ست و تکرار"
                : "فاز، روز، وعده و غذا"}
            </p>
          </div>
        </div>
        <div className="w-full min-w-0">
          <PlanStructureEditor planId={planId} kind={kind} />
        </div>
      </motion.section>
    </div>
  );
}
