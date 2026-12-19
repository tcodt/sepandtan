"use client";

/**
 * D3 — Coach certifications
 * Shadcn Select · ImageUploadField · AlertDialog
 */

import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Award,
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
  useCreateCertification,
  useDeleteCertification,
  useMyCertifications,
} from "@/features/coaches/certification-hooks";
import type {
  CertificationItem,
  CertificationType,
} from "@/features/coaches/certification-api";

const TYPE_FA: Record<CertificationType, string> = {
  ACADEMIC: "دانشگاهی",
  PROFESSIONAL: "حرفه‌ای",
  FEDERATION: "فدراسیونی",
  WORKSHOP: "کارگاه",
  OTHER: "سایر",
};

const schema = z.object({
  type: z.enum(["ACADEMIC", "PROFESSIONAL", "FEDERATION", "WORKSHOP", "OTHER"]),
  title: z.string().trim().min(2, "عنوان لازم است").max(200),
  field: z.string().trim().max(200).optional(),
  level: z.string().trim().max(100).optional(),
  issuer: z.string().trim().max(200).optional(),
  documentUrl: z.string().trim().max(500).optional(),
  isPrimary: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function CoachCertificationsEditor() {
  const listQ = useMyCertifications(true);
  const createMut = useCreateCertification();
  const deleteMut = useDeleteCertification();
  const [openForm, setOpenForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CertificationItem | null>(
    null,
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: "PROFESSIONAL",
      title: "",
      field: "",
      level: "",
      issuer: "",
      documentUrl: "",
      isPrimary: false,
    },
  });

  const typeValue = useWatch({ control: form.control, name: "type" });
  const isPrimary = useWatch({ control: form.control, name: "isPrimary" });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMut.mutateAsync({
      type: values.type,
      title: values.title,
      field: values.field?.trim() || undefined,
      level: values.level?.trim() || undefined,
      issuer: values.issuer?.trim() || undefined,
      documentUrl: values.documentUrl?.trim() || undefined,
      isPrimary: values.isPrimary,
    });
    form.reset({
      type: "PROFESSIONAL",
      title: "",
      field: "",
      level: "",
      issuer: "",
      documentUrl: "",
      isPrimary: false,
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
          <p className="text-sm text-destructive">دریافت مدارک ناموفق بود</p>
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
                <Award className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-sm font-semibold">مدارک و گواهی‌ها</h2>
                <p className="text-[11px] text-muted-foreground">
                  پس از ثبت، وضعیت تأیید توسط پشتیبانی بررسی می‌شود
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
                <Label>نوع مدرک</Label>
                <Select
                  value={typeValue}
                  onValueChange={(v) =>
                    form.setValue("type", v as CertificationType, {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger className="h-11 w-full rounded-xl">
                    <SelectValue placeholder="نوع مدرک" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(TYPE_FA) as CertificationType[]).map((t) => (
                      <SelectItem key={t} value={t}>
                        {TYPE_FA[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cert-title">عنوان</Label>
                <Input
                  id="cert-title"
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
                  <Label htmlFor="cert-field">رشته / حوزه</Label>
                  <Input
                    id="cert-field"
                    className="h-11 rounded-xl"
                    {...form.register("field")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cert-level">مقطع / درجه</Label>
                  <Input
                    id="cert-level"
                    className="h-11 rounded-xl"
                    {...form.register("level")}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cert-issuer">صادرکننده</Label>
                  <Input
                    id="cert-issuer"
                    className="h-11 rounded-xl"
                    {...form.register("issuer")}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Controller
                    control={form.control}
                    name="documentUrl"
                    render={({ field }) => (
                      <ImageUploadField
                        label="تصویر / فایل مدرک"
                        value={field.value || null}
                        onChange={(url) => field.onChange(url ?? "")}
                        useCase="ATTACHMENT"
                        alt={form.getValues("title") || "مدرک"}
                      />
                    )}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5 text-sm">
                <span>مدرک اصلی / شاخص</span>
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={Boolean(isPrimary)}
                  onChange={(e) =>
                    form.setValue("isPrimary", e.target.checked, {
                      shouldDirty: true,
                    })
                  }
                />
              </label>

              <Button
                type="submit"
                className="h-11 w-full rounded-xl font-semibold"
                disabled={createMut.isPending}
              >
                {createMut.isPending ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : null}
                ثبت مدرک
              </Button>
            </form>
          ) : null}

          {items.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              هنوز مدرکی ثبت نشده است
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card px-3 py-2.5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium leading-snug">
                      {c.title}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className="h-5 text-[10px]">
                        {TYPE_FA[c.type]}
                      </Badge>
                      {c.isPrimary ? (
                        <Badge
                          variant="outline"
                          className="h-5 border-primary/30 text-[10px] text-primary"
                        >
                          اصلی
                        </Badge>
                      ) : null}
                      {c.isVerified ? (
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
                    {(c.issuer || c.level || c.field) && (
                      <p className="text-[11px] text-muted-foreground">
                        {[c.level, c.field, c.issuer]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {c.documentUrl ? (
                      <a
                        href={c.documentUrl}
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
                    aria-label="حذف مدرک"
                    onClick={() => setPendingDelete(c)}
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
            <AlertDialogTitle>حذف مدرک؟</AlertDialogTitle>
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
