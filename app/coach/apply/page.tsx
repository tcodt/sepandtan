"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Shield, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { applyAsCoach } from "@/features/coaches/apply-api";
import {
  fetchAdminProvinces,
  fetchAdminCities,
} from "@/features/admin/province/api";
import { getErrorMessage } from "@/lib/api/client";
import { useUserStore } from "@/lib/store/user-store";
import { useWatch } from "react-hook-form";

const schema = z.object({
  nationalId: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "کد ملی باید ۱۰ رقم باشد"),
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(80),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$|^$/, "اسلاگ انگلیسی کوچک")
    .optional()
    .or(z.literal("")),
  headline: z.string().trim().max(120).optional().or(z.literal("")),
  bio: z.string().trim().max(2000).optional().or(z.literal("")),
  instagram: z.string().trim().max(60).optional().or(z.literal("")),
  provinceId: z.string().optional().or(z.literal("")),
  cityId: z.string().optional().or(z.literal("")),
  maxClients: z.coerce.number().min(0).max(500).optional(),
  isAcceptingClients: z.boolean(),
  experienceYears: z.string().optional().or(z.literal("")),
  bannerText: z.string().optional().or(z.literal("")),
});

type FormValues = z.input<typeof schema>;

function slugify(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[\u0600-\u06FF\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function CoachApplyPage() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const [slugTouched, setSlugTouched] = useState(false);

  const form = useForm<FormValues, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      nationalId: "",
      title: "",
      slug: "",
      headline: "",
      bio: "",
      instagram: "",
      provinceId: "",
      cityId: "",
      maxClients: 20,
      isAcceptingClients: true,
      experienceYears: "",
      bannerText: "",
    },
  });

  const titleValue = useWatch({
    control: form.control,
    name: "title",
    defaultValue: "",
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

  useEffect(() => {
    if (slugTouched) return;
    const auto = slugify(titleValue || "");
    if (auto) form.setValue("slug", auto, { shouldValidate: false });
  }, [titleValue, slugTouched, form]);

  useEffect(() => {
    form.setValue("cityId", "");
  }, [provinceId, form]);

  const provincesQ = useQuery({
    queryKey: ["provinces", "list"],
    queryFn: fetchAdminProvinces,
    staleTime: 60_000,
  });

  const citiesQ = useQuery({
    queryKey: ["cities", provinceId],
    queryFn: () => fetchAdminCities(provinceId || undefined),
    enabled: Boolean(provinceId),
    staleTime: 60_000,
  });

  const applyMut = useMutation({
    mutationFn: applyAsCoach,
    onSuccess: () => {
      toast.success("درخواست مربیگری ثبت شد؛ پس از بررسی نتیجه اعلام می‌شود.");
      router.push("/account");
    },
    onError: (e) => toast.error(getErrorMessage(e, "ثبت درخواست ناموفق بود")),
  });

  const ids = {
    nationalId: useId(),
    title: useId(),
    slug: useId(),
    headline: useId(),
    bio: useId(),
    instagram: useId(),
    maxClients: useId(),
    experienceYears: useId(),
    bannerText: useId(),
  };

  const provinces = provincesQ.data ?? [];
  const cities = useMemo(() => citiesQ.data ?? [], [citiesQ.data]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!user?.id) {
      toast.error("برای ثبت درخواست وارد حساب شوید");
      return;
    }
    const banners = (values.bannerText || "")
      .split(/\n|,/)
      .map((s: string) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    await applyMut.mutateAsync({
      nationalId: values.nationalId,
      title: values.title,
      slug: values.slug || undefined,
      headline: values.headline || undefined,
      bio: values.bio || undefined,
      instagram: values.instagram || undefined,
      provinceId: values.provinceId || undefined,
      cityId: values.cityId || undefined,
      maxClients: values.maxClients,
      isAcceptingClients: values.isAcceptingClients,
      experienceYears: values.experienceYears
        ? new Date(values.experienceYears).toISOString()
        : undefined,
      banner: banners.length ? banners : undefined,
    });
  });

  if (!user) {
    return (
      <div dir="rtl" className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          برای ارسال درخواست مربیگری وارد حساب کاربری شوید.
        </p>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-8"
    >
      <header className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <UserPlus className="size-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            درخواست مربیگری
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            اطلاعات حرفه‌ای خود را وارد کنید. پس از بررسی توسط تیم سپندتن، نتیجه
            اعلام می‌شود.
          </p>
        </div>
      </header>

      <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/20 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        <Shield className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        کد ملی فقط برای احراز هویت استفاده می‌شود و در پروفایل عمومی نمایش داده
        نمی‌شود.
      </div>

      <Card className="border-border/70">
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={ids.nationalId}>کد ملی</Label>
              <Input
                id={ids.nationalId}
                inputMode="numeric"
                maxLength={10}
                className="h-11 font-mono tracking-wider"
                dir="ltr"
                {...form.register("nationalId")}
              />
              {form.formState.errors.nationalId ? (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.nationalId.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={ids.title}>نام نمایشی / باشگاه</Label>
              <Input
                id={ids.title}
                className="h-11"
                placeholder="مثلاً بدنسازی رویایی"
                {...form.register("title")}
              />
              {form.formState.errors.title ? (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={ids.slug}>اسلاگ پروفایل</Label>
              <Input
                id={ids.slug}
                className="h-11 font-mono text-sm lowercase"
                dir="ltr"
                placeholder="coach-ali"
                {...form.register("slug", {
                  onChange: () => setSlugTouched(true),
                })}
              />
              {form.formState.errors.slug ? (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.slug.message}
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  آدرس عمومی پروفایل — انگلیسی کوچک
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={ids.headline}>تیتر کوتاه</Label>
              <Input
                id={ids.headline}
                className="h-11"
                placeholder="مربی بدنسازی و تغذیه"
                {...form.register("headline")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={ids.bio}>درباره من</Label>
              <Textarea
                id={ids.bio}
                rows={4}
                className="resize-none"
                placeholder="سابقه، تخصص و سبک مربیگری…"
                {...form.register("bio")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={ids.instagram}>اینستاگرام</Label>
              <Input
                id={ids.instagram}
                className="h-11 font-mono text-sm"
                dir="ltr"
                placeholder="coach_ali"
                {...form.register("instagram")}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>استان</Label>
                <Select
                  value={provinceId || undefined}
                  onValueChange={(v) =>
                    form.setValue("provinceId", v, { shouldValidate: true })
                  }
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="انتخاب استان" />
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
                    <SelectValue
                      placeholder={provinceId ? "انتخاب شهر" : "ابتدا استان"}
                    />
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
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={ids.maxClients}>حداکثر شاگرد</Label>
                <Input
                  id={ids.maxClients}
                  type="number"
                  className="h-11"
                  {...form.register("maxClients")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={ids.experienceYears}>شروع فعالیت حرفه‌ای</Label>
                <Input
                  id={ids.experienceYears}
                  type="date"
                  className="h-11"
                  {...form.register("experienceYears")}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/70 px-3.5 py-3">
              <div>
                <Label htmlFor="accepting" className="cursor-pointer">
                  پذیرش شاگرد جدید
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  می‌توانید بعداً از پنل مربی تغییر دهید
                </p>
              </div>
              <Switch
                id="accepting"
                checked={isAccepting}
                onCheckedChange={(c) => form.setValue("isAcceptingClients", c)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={ids.bannerText}>
                بنرها{" "}
                <span className="font-normal text-muted-foreground">
                  (اختیاری، هر خط یک آدرس)
                </span>
              </Label>
              <Textarea
                id={ids.bannerText}
                rows={3}
                className="resize-none font-mono text-xs"
                dir="ltr"
                placeholder="https://…"
                {...form.register("bannerText")}
              />
            </div>

            <Button
              type="submit"
              className="h-11 w-full"
              disabled={applyMut.isPending}
            >
              {applyMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              ارسال درخواست
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
