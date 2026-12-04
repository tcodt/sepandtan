"use client";

import { useEffect, useId, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchAdminProvinces,
  fetchAdminCities,
} from "@/features/admin/province/api";
import type { AdminCreateCoachInput } from "@/features/coaches/create-coach-types";

const schema = z.object({
  userId: z.string().trim().min(1, "شناسه کاربر الزامی است"),
  nationalId: z
    .string()
    .trim()
    .regex(/^(\d{10})?$/, "کد ملی ۱۰ رقم")
    .optional()
    .or(z.literal("")),
  title: z.string().trim().min(2, "عنوان الزامی است"),
  slug: z.string().trim().optional().or(z.literal("")),
  headline: z.string().trim().optional().or(z.literal("")),
  bio: z.string().trim().optional().or(z.literal("")),
  instagram: z.string().trim().optional().or(z.literal("")),
  provinceId: z.string().optional().or(z.literal("")),
  cityId: z.string().optional().or(z.literal("")),
  maxClients: z.coerce.number().min(0).max(500).optional(),
  commissionRate: z.coerce.number().min(0).max(100).optional(),
  isAcceptingClients: z.boolean(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED", "DELETED"]),
  experienceYears: z.string().optional().or(z.literal("")),
  bannerText: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export function CreateCoachDialog({
  open,
  onOpenChange,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  pending: boolean;
  onSubmit: (input: AdminCreateCoachInput) => Promise<void> | void;
}) {
  const form = useForm<z.input<typeof schema>, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      userId: "",
      nationalId: "",
      title: "",
      slug: "",
      headline: "",
      bio: "",
      instagram: "",
      provinceId: "",
      cityId: "",
      maxClients: 20,
      commissionRate: 15,
      isAcceptingClients: true,
      status: "APPROVED",
      experienceYears: "",
      bannerText: "",
    },
  });

  const provinceId = useWatch({
    control: form.control,
    name: "provinceId",
    defaultValue: "",
  });
  const cityId = useWatch({
    control: form.control,
    name: "cityId",
    defaultValue: "",
  });
  const isAccepting = useWatch({
    control: form.control,
    name: "isAcceptingClients",
    defaultValue: true,
  });
  const status = useWatch({
    control: form.control,
    name: "status",
    defaultValue: "APPROVED",
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      userId: "",
      nationalId: "",
      title: "",
      slug: "",
      headline: "",
      bio: "",
      instagram: "",
      provinceId: "",
      cityId: "",
      maxClients: 20,
      commissionRate: 15,
      isAcceptingClients: true,
      status: "APPROVED",
      experienceYears: "",
      bannerText: "",
    });
  }, [open, form]);

  useEffect(() => {
    form.setValue("cityId", "");
  }, [provinceId, form]);

  const provincesQ = useQuery({
    queryKey: ["provinces", "list"],
    queryFn: fetchAdminProvinces,
    enabled: open,
    staleTime: 60_000,
  });
  const citiesQ = useQuery({
    queryKey: ["cities", provinceId],
    queryFn: () => fetchAdminCities(provinceId || undefined),
    enabled: open && Boolean(provinceId),
    staleTime: 60_000,
  });

  const provinces = provincesQ.data ?? [];
  const cities = useMemo(() => citiesQ.data ?? [], [citiesQ.data]);

  const userIdField = useId();

  const submit = form.handleSubmit(async (values) => {
    const banners = (values.bannerText || "")
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    await onSubmit({
      userId: values.userId.trim(),
      nationalId: values.nationalId || undefined,
      title: values.title,
      slug: values.slug || undefined,
      headline: values.headline || undefined,
      bio: values.bio || undefined,
      instagram: values.instagram || undefined,
      provinceId: values.provinceId || undefined,
      cityId: values.cityId || undefined,
      maxClients: values.maxClients,
      commissionRate: values.commissionRate,
      isAcceptingClients: values.isAcceptingClients,
      status: values.status,
      experienceYears: values.experienceYears
        ? new Date(values.experienceYears).toISOString()
        : undefined,
      banner: banners.length ? banners : undefined,
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-lg"
        dir="rtl"
      >
        <DialogHeader className="space-y-1 border-b border-border/60 px-5 py-4 text-right">
          <DialogTitle className="text-base sm:text-lg">
            ایجاد مربی توسط ادمین
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            کاربر از قبل باید در سیستم ثبت‌نام کرده باشد. با وضعیت تأییدشده، نقش
            مربی فعال می‌شود.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3 px-5 py-4">
          <div className="space-y-1.5">
            <Label htmlFor={userIdField}>شناسه کاربر (userId)</Label>
            <Input
              id={userIdField}
              className="h-11 font-mono text-xs"
              dir="ltr"
              placeholder="uuid"
              {...form.register("userId")}
            />
            {form.formState.errors.userId ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.userId.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>عنوان / نام نمایشی</Label>
              <Input className="h-11" {...form.register("title")} />
              {form.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>کد ملی</Label>
              <Input
                className="h-11 font-mono"
                dir="ltr"
                maxLength={10}
                {...form.register("nationalId")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>اسلاگ</Label>
              <Input
                className="h-11 font-mono text-sm lowercase"
                dir="ltr"
                {...form.register("slug")}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>تیتر</Label>
              <Input className="h-11" {...form.register("headline")} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>بیو</Label>
              <Textarea
                rows={3}
                className="resize-none"
                {...form.register("bio")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>اینستاگرام</Label>
              <Input
                className="h-11 font-mono text-sm"
                dir="ltr"
                {...form.register("instagram")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>وضعیت اولیه</Label>
              <Select
                value={status}
                onValueChange={(v) =>
                  form.setValue("status", v as FormValues["status"])
                }
              >
                <SelectTrigger className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="APPROVED">تأییدشده</SelectItem>
                  <SelectItem value="PENDING">در انتظار</SelectItem>
                  <SelectItem value="REJECTED">ردشده</SelectItem>
                  <SelectItem value="SUSPENDED">معلق</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>استان</Label>
              <Select
                value={provinceId || undefined}
                onValueChange={(v) => form.setValue("provinceId", v)}
              >
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="استان" />
                </SelectTrigger>
                <SelectContent>
                  {provinces.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>شهر</Label>
              <Select
                value={cityId || undefined}
                onValueChange={(v) => form.setValue("cityId", v)}
                disabled={!provinceId}
              >
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="شهر" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>سقف شاگرد</Label>
              <Input
                type="number"
                className="h-11"
                {...form.register("maxClients")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>کمیسیون ٪</Label>
              <Input
                type="number"
                step="0.1"
                className="h-11"
                {...form.register("commissionRate")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>شروع فعالیت</Label>
              <Input
                type="date"
                className="h-11"
                {...form.register("experienceYears")}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2 sm:col-span-2">
              <Label>پذیرش شاگرد</Label>
              <Switch
                checked={isAccepting}
                onCheckedChange={(c) => form.setValue("isAcceptingClients", c)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>بنرها (هر خط یک URL)</Label>
              <Textarea
                rows={2}
                className="resize-none font-mono text-xs"
                dir="ltr"
                {...form.register("bannerText")}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 border-t border-border/60 pt-4">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              انصراف
            </Button>
            <Button type="submit" className="h-10" disabled={pending}>
              {pending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              ایجاد مربی
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
