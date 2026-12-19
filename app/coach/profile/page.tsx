"use client";

/**
 * D1. Coach professional profile
 * GET /coach/my · PUT /coach/update/{coachId}
 * Swagger: UpdateCoachDto (experienceYears is string)
 * Rules: no fake data · no "--" separators · useWatch · AlertDialog only in children
 */

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Loader2,
  Save,
  UserRound,
  Instagram,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMyCoachProfile,
  useUpdateCoachProfile,
} from "@/features/coaches/hooks";
import { CoachSpecialtiesEditor } from "@/components/coach/coach-specialties-editor";
import { CoachCertificationsEditor } from "@/components/coach/coach-certifications-editor";
import { CoachAchievementsEditor } from "@/components/coach/coach-achievements-editor";
import { CoachAvailabilityEditor } from "@/components/coach/coach-availability-editor";
import { CoachReviewsPanel } from "@/components/coach/coach-reviews-panel";
import { cn } from "@/lib/utils";

const schema = z.object({
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(120),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$|^$/, {
      message: "فقط حروف کوچک انگلیسی، عدد و خط تیره",
    })
    .optional(),
  headline: z.string().trim().max(200).optional(),
  bio: z.string().trim().max(4000).optional(),
  instagram: z.string().trim().max(80).optional(),
  maxClients: z.number().min(0).max(10000).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  isAcceptingClients: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

/** Parse swagger experienceYears (number | numeric string | ISO date) → years count */
function parseExperienceYears(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.min(60, Math.floor(raw)));
  }
  if (typeof raw === "string" && raw.trim()) {
    const t = Date.parse(raw);
    if (!Number.isNaN(t)) {
      const y = new Date().getFullYear() - new Date(t).getFullYear();
      return Math.max(0, Math.min(60, y));
    }
    const n = Number(raw.replace(/[^\d.-]/g, ""));
    if (Number.isFinite(n)) return Math.max(0, Math.min(60, Math.floor(n)));
  }
  return undefined;
}

/** Swagger UpdateCoachDto.experienceYears is string. send ISO start year */
// function experienceYearsToApi(years: number | undefined): string | undefined {
//   if (typeof years !== "number" || Number.isNaN(years)) return undefined;
//   const y = Math.max(0, Math.min(60, Math.floor(years)));
//   const start = Math.max(1970, new Date().getFullYear() - y);
//   return `${start}-01-01T00:00:00.000Z`;
// }

export default function CoachProfilePage() {
  const profileQ = useMyCoachProfile(true);
  const coachId = profileQ.data?.id ?? "";
  const updateMut = useUpdateCoachProfile(coachId);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      slug: "",
      headline: "",
      bio: "",
      instagram: "",
      maxClients: 20,
      experienceYears: undefined,
      isAcceptingClients: true,
    },
  });

  const accepting = useWatch({
    control: form.control,
    name: "isAcceptingClients",
    defaultValue: true,
  });

  useEffect(() => {
    const p = profileQ.data;
    if (!p) return;
    const raw = p.raw ?? {};
    form.reset({
      title: p.title,
      slug: p.slug && p.slug !== p.id ? p.slug : "",
      headline: p.headline ?? "",
      bio: p.bio ?? "",
      instagram: p.instagram ?? "",
      maxClients: p.maxClients > 0 ? p.maxClients : 20,
      experienceYears: parseExperienceYears(raw.experienceYears),
      isAcceptingClients: p.isAcceptingClients,
    });
  }, [profileQ.data, form]);

  const ratingHint = useMemo(() => {
    const r = profileQ.data?.raw?.coachRating;
    if (!r || typeof r !== "object") return null;
    const avg = (r as Record<string, unknown>).avgCoachRating;
    const total = (r as Record<string, unknown>).totalReviews;
    if (typeof avg !== "number") return null;
    const reviews =
      typeof total === "number" ? total.toLocaleString("fa-IR") : null;
    return reviews
      ? `میانگین امتیاز ${avg.toLocaleString("fa-IR")} از ${reviews} نظر`
      : `میانگین امتیاز ${avg.toLocaleString("fa-IR")}`;
  }, [profileQ.data]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!coachId) return;

    const instagram = values.instagram?.trim().replace(/^@+/, "") || undefined;

    await updateMut.mutateAsync({
      title: values.title,
      slug: values.slug?.trim() || undefined,
      headline: values.headline?.trim() || undefined,
      bio: values.bio?.trim() || undefined,
      instagram,
      maxClients:
        typeof values.maxClients === "number" &&
        !Number.isNaN(values.maxClients)
          ? values.maxClients
          : undefined,
      isAcceptingClients: values.isAcceptingClients,
      experienceYears: values.experienceYears,
    });
  });

  if (profileQ.isLoading) {
    return (
      <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-4">
        <Skeleton className="h-8 w-40 rounded-xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (profileQ.isError) {
    return (
      <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-4">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl"
        >
          <Link href="/coach">
            <ArrowRight className="size-4" />
            داشبورد
          </Link>
        </Button>
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <AlertTriangle className="size-8 text-destructive/70" />
            <p className="text-sm font-semibold text-destructive">
              دریافت پروفایل مربی ناموفق بود
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl"
              onClick={() => void profileQ.refetch()}
            >
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profileQ.data) {
    return (
      <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-4">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl"
        >
          <Link href="/coach">
            <ArrowRight className="size-4" />
            داشبورد
          </Link>
        </Button>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <UserRound className="size-10 text-muted-foreground/50" />
            <p className="text-sm font-semibold">پروفایل مربی فعال نیست</p>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              پس از تأیید درخواست مربیگری، پروفایل حرفه‌ای اینجا قابل ویرایش
              می‌شود.
            </p>
            <Button asChild className="rounded-xl">
              <Link href="/role/coach-apply?from=coach">درخواست مربیگری</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl"
        >
          <Link href="/coach">
            <ArrowRight className="size-4" />
            داشبورد
          </Link>
        </Button>
        <Badge
          variant="outline"
          className={cn(
            "text-[10px]",
            accepting
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
              : "border-border bg-muted text-muted-foreground",
          )}
        >
          {accepting ? "پذیرش هنرجو فعال" : "پذیرش هنرجو متوقف"}
        </Badge>
      </div>

      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-12 -top-12 size-40 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
        </div>
        <div className="relative space-y-1 p-4 sm:p-6">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            پروفایل حرفه‌ای
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            عنوان، معرفی و ظرفیت پذیرش
          </p>
          {ratingHint ? (
            <p className="pt-1 text-[11px] text-muted-foreground">
              {ratingHint}
            </p>
          ) : null}
        </div>
      </header>

      <Card className="border-border/70">
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">عنوان نمایشی</Label>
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
              <Label htmlFor="slug">نامک (slug)</Label>
              <Input
                id="slug"
                className="h-11 rounded-xl font-mono text-sm"
                dir="ltr"
                placeholder="my-coach-name"
                {...form.register("slug")}
              />
              {form.formState.errors.slug ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.slug.message}
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  در آدرس عمومی پروفایل استفاده می‌شود
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="headline">شعار کوتاه</Label>
              <Input
                id="headline"
                className="h-11 rounded-xl"
                {...form.register("headline")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bio">بیوگرافی</Label>
              <Textarea
                id="bio"
                rows={5}
                className="resize-none rounded-xl"
                {...form.register("bio")}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="instagram"
                  className="inline-flex items-center gap-1.5"
                >
                  <Instagram className="size-3.5" aria-hidden />
                  اینستاگرام
                </Label>
                <Input
                  id="instagram"
                  className="h-11 rounded-xl"
                  dir="ltr"
                  placeholder="@username"
                  {...form.register("instagram")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maxClients">حداکثر هنرجو</Label>
                <Input
                  id="maxClients"
                  type="number"
                  inputMode="numeric"
                  className="h-11 rounded-xl"
                  {...form.register("maxClients", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="experienceYears">سال تجربه</Label>
                <Input
                  id="experienceYears"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={60}
                  className="h-11 rounded-xl"
                  {...form.register("experienceYears", { valueAsNumber: true })}
                />
                <p className="text-[11px] text-muted-foreground">
                  برای نمایش در پروفایل عمومی، سال شروع مربیگری محاسبه می‌شود
                </p>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border/70 bg-muted/20 px-4 py-3">
              <span className="text-sm font-medium">پذیرش هنرجوی جدید</span>
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={Boolean(accepting)}
                onChange={(e) =>
                  form.setValue("isAcceptingClients", e.target.checked, {
                    shouldDirty: true,
                  })
                }
              />
            </label>

            <Button
              type="submit"
              className="h-11 w-full rounded-xl font-semibold"
              disabled={updateMut.isPending || !form.formState.isDirty}
            >
              {updateMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Save className="me-2 size-4" />
              )}
              ذخیره تغییرات
            </Button>
          </form>
        </CardContent>
      </Card>

      <CoachSpecialtiesEditor />

      <CoachCertificationsEditor />

      <CoachAchievementsEditor />

      <CoachAvailabilityEditor />

      <CoachReviewsPanel />
    </div>
  );
}
