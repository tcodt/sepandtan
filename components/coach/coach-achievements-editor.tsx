"use client";

/**
 * D6 — Coach achievements CRUD
 * Shadcn Select · ImageUploadField · AlertDialog · no native select
 */

import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Trophy,
  Loader2,
  Plus,
  Trash2,
  CheckCircle2,
  Link2,
} from "lucide-react";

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
import { ImageUploadField } from "@/components/shared/image-upload-field";
import {
  useCreateAchievement,
  useDeleteAchievement,
  useMyAchievements,
} from "@/features/coaches/achievement-hooks";
import type {
  AchievementItem,
  AchievementScope,
  AchievementType,
} from "@/features/coaches/achievement-api";

const TYPE_FA: Record<AchievementType, string> = {
  MEDAL: "مدال",
  TROPHY: "جام / مقام",
  TITLE: "عنوان رسمی",
  AWARD: "جایزه",
  RECORD: "رکورد",
  OTHER: "سایر",
};

const SCOPE_FA: Record<AchievementScope, string> = {
  LOCAL: "محلی",
  NATIONAL: "ملی",
  INTERNATIONAL: "بین‌المللی",
  ACADEMIC: "آکادمیک",
  OTHER: "سایر",
};

const currentYear = new Date().getFullYear();

const schema = z.object({
  title: z.string().trim().min(2, "عنوان لازم است").max(200),
  type: z.enum(["MEDAL", "TROPHY", "TITLE", "AWARD", "RECORD", "OTHER"]),
  scope: z.enum(["LOCAL", "NATIONAL", "INTERNATIONAL", "ACADEMIC", "OTHER"]),
  year: z
    .number({ error: "سال لازم است" })
    .min(1950, "سال نامعتبر")
    .max(currentYear + 1, "سال نامعتبر"),
  issuer: z.string().trim().max(200).optional(),
  place: z.string().trim().max(200).optional(),
  eventName: z.string().trim().max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  documentUrl: z.string().trim().max(500).optional(),
});

type FormValues = z.infer<typeof schema>;

export function CoachAchievementsEditor() {
  const listQ = useMyAchievements(true);
  const createMut = useCreateAchievement();
  const deleteMut = useDeleteAchievement();
  const [openForm, setOpenForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AchievementItem | null>(
    null,
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      type: "MEDAL",
      scope: "NATIONAL",
      year: currentYear,
      issuer: "",
      place: "",
      eventName: "",
      description: "",
      documentUrl: "",
    },
  });

  const typeValue = useWatch({ control: form.control, name: "type" });
  const scopeValue = useWatch({ control: form.control, name: "scope" });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMut.mutateAsync({
      title: values.title,
      type: values.type,
      scope: values.scope,
      year: values.year,
      issuer: values.issuer?.trim() || undefined,
      place: values.place?.trim() || undefined,
      eventName: values.eventName?.trim() || undefined,
      description: values.description?.trim() || undefined,
      documentUrl: values.documentUrl?.trim() || undefined,
    });
    form.reset({
      title: "",
      type: "MEDAL",
      scope: "NATIONAL",
      year: currentYear,
      issuer: "",
      place: "",
      eventName: "",
      description: "",
      documentUrl: "",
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
            دریافت دستاوردها ناموفق بود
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
              <span className="flex size-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
                <Trophy className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-sm font-semibold">دستاوردها و افتخارات</h2>
                <p className="text-[11px] text-muted-foreground">
                  مدال، جام، عنوان و رکورد. تأیید توسط پشتیبانی.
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
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>نوع</Label>
                  <Select
                    value={typeValue}
                    onValueChange={(v) =>
                      form.setValue("type", v as AchievementType, {
                        shouldDirty: true,
                      })
                    }
                  >
                    <SelectTrigger className="h-11 w-full rounded-xl">
                      <SelectValue placeholder="نوع دستاورد" />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(TYPE_FA) as AchievementType[]).map((t) => (
                        <SelectItem key={t} value={t}>
                          {TYPE_FA[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>محدوده</Label>
                  <Select
                    value={scopeValue}
                    onValueChange={(v) =>
                      form.setValue("scope", v as AchievementScope, {
                        shouldDirty: true,
                      })
                    }
                  >
                    <SelectTrigger className="h-11 w-full rounded-xl">
                      <SelectValue placeholder="محدوده" />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(SCOPE_FA) as AchievementScope[]).map(
                        (s) => (
                          <SelectItem key={s} value={s}>
                            {SCOPE_FA[s]}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ach-title">عنوان</Label>
                <Input
                  id="ach-title"
                  className="h-11 rounded-xl"
                  {...form.register("title")}
                />
                {form.formState.errors.title ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.title.message}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ach-year">سال</Label>
                  <Input
                    id="ach-year"
                    type="number"
                    inputMode="numeric"
                    className="h-11 rounded-xl"
                    {...form.register("year", { valueAsNumber: true })}
                  />
                  {form.formState.errors.year ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.year.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ach-event">رویداد / مسابقه</Label>
                  <Input
                    id="ach-event"
                    className="h-11 rounded-xl"
                    {...form.register("eventName")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ach-place">مکان / رتبه</Label>
                  <Input
                    id="ach-place"
                    className="h-11 rounded-xl"
                    {...form.register("place")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ach-issuer">صادرکننده / فدراسیون</Label>
                  <Input
                    id="ach-issuer"
                    className="h-11 rounded-xl"
                    {...form.register("issuer")}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ach-desc">توضیح</Label>
                  <Textarea
                    id="ach-desc"
                    rows={2}
                    className="resize-none rounded-xl"
                    {...form.register("description")}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Controller
                    control={form.control}
                    name="documentUrl"
                    render={({ field }) => (
                      <ImageUploadField
                        label="مدرک / تصویر دستاورد"
                        value={field.value || null}
                        onChange={(url) => field.onChange(url ?? "")}
                        useCase="ATTACHMENT"
                        alt={form.getValues("title") || "دستاورد"}
                      />
                    )}
                  />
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
                ثبت دستاورد
              </Button>
            </form>
          ) : null}

          {items.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              هنوز دستاوردی ثبت نشده است
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card px-3 py-2.5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium leading-snug">
                      {a.title}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className="h-5 text-[10px]">
                        {TYPE_FA[a.type]}
                      </Badge>
                      <Badge variant="outline" className="h-5 text-[10px]">
                        {SCOPE_FA[a.scope]}
                      </Badge>
                      <Badge variant="outline" className="h-5 text-[10px]">
                        {a.year.toLocaleString("fa-IR")}
                      </Badge>
                      {a.isVerified ? (
                        <Badge
                          variant="outline"
                          className="h-5 gap-0.5 border-emerald-500/30 text-[10px] text-emerald-700 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="size-3" />
                          تأییدشده
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="h-5 text-[10px]">
                          در انتظار تأیید
                        </Badge>
                      )}
                    </div>
                    {(a.eventName || a.place || a.issuer) && (
                      <p className="text-[11px] text-muted-foreground">
                        {[a.eventName, a.place, a.issuer]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {a.documentUrl ? (
                      <a
                        href={a.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                      >
                        <Link2 className="size-3" />
                        مشاهده مدرک
                      </a>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0 rounded-xl text-destructive hover:text-destructive"
                    aria-label="حذف دستاورد"
                    onClick={() => setPendingDelete(a)}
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
            <AlertDialogTitle>حذف دستاورد؟</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `«${pendingDelete.title}» برای همیشه حذف می‌شود.`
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
