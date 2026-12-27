/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Check, Loader2, Search, UserRound, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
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
import { Badge } from "@/components/ui/badge";
import { PersianDateTimePicker } from "@/components/common/persian-date-time-picker";
import { cn } from "@/lib/utils";
import {
  fetchAdminProvinces,
  fetchAdminCities,
} from "@/features/admin/province/api";
import { fetchAdminUsers } from "@/features/admin/users/api";
import type { AdminUser } from "@/features/admin/users/types";
import type { AdminCreateCoachInput } from "@/features/coaches/create-coach-types";

/* -------------------------------------------------------------------------- */
/* Schema - numbers via valueAsNumber in register, not z.coerce               */
/* -------------------------------------------------------------------------- */

const schema = z.object({
  userId: z.string().trim().min(1, "انتخاب کاربر الزامی است"),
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
  maxClients: z.number({ error: "عدد معتبر" }).min(0).max(500).optional(),
  commissionRate: z.number({ error: "عدد معتبر" }).min(0).max(100).optional(),
  isAcceptingClients: z.boolean(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED", "DELETED"]),
  /** local datetime string from PersianDateTimePicker: YYYY-MM-DDTHH:mm */
  experienceYears: z.string().optional().or(z.literal("")),
  bannerText: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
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
};

function useDebounced<T>(value: T, delay: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

function userLabel(u: AdminUser): string {
  const parts = [u.name, u.phone, u.email].filter(Boolean);
  return parts.join(" · ") || u.id;
}

/** Parse picker / ISO / date-only into a valid Date for API ISO output */
function toIsoOrUndefined(localOrIso: string | undefined): string | undefined {
  if (!localOrIso?.trim()) return undefined;
  const d = new Date(localOrIso.trim());
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

/* -------------------------------------------------------------------------- */
/* User picker                                                                */
/* -------------------------------------------------------------------------- */

function UserPicker({
  value,
  selected,
  onSelect,
  onClear,
  error,
  disabled,
}: {
  value: string;
  selected: AdminUser | null;
  onSelect: (u: AdminUser) => void;
  onClear: () => void;
  error?: string;
  disabled?: boolean;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebounced(search.trim(), 300);
  const searchId = useId();

  const usersQ = useQuery({
    queryKey: ["admin", "users", "coach-picker", debounced],
    queryFn: () =>
      fetchAdminUsers({
        page: 1,
        limit: 30,
        order: "desc",
        search: debounced || undefined,
        status: "ACTIVE",
        role: "USER",
      }),
    staleTime: 20_000,
  });

  const users = usersQ.data?.users ?? [];

  if (selected) {
    return (
      <div className="space-y-1.5">
        <Label>کاربر هدف</Label>
        <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <UserRound className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{selected.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {[selected.phone, selected.email].filter(Boolean).join(" · ") ||
                selected.id.slice(0, 8)}
            </p>
          </div>
          <Badge variant="secondary" className="shrink-0 text-[10px]">
            {selected.role}
          </Badge>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 shrink-0"
            disabled={disabled}
            onClick={onClear}
            aria-label="حذف انتخاب"
          >
            <X className="size-4" />
          </Button>
        </div>
        <p className="font-mono text-[10px] text-muted-foreground" dir="ltr">
          {value}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={searchId}>انتخاب کاربر</Label>
      <div className="relative">
        <Search className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={searchId}
          className="h-11 pe-3 ps-9"
          placeholder="جستجو نام، موبایل یا ایمیل…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          disabled={disabled}
          autoComplete="off"
        />
      </div>
      <p className="text-[11px] text-muted-foreground">
        فقط کاربران عادی (USER) فعال نمایش داده می‌شوند.
      </p>

      <div className="max-h-48 overflow-y-auto rounded-xl border border-border/70 bg-muted/20">
        {usersQ.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            در حال بارگذاری…
          </div>
        ) : usersQ.isError ? (
          <p className="px-3 py-6 text-center text-xs text-destructive">
            دریافت کاربران ناموفق بود
          </p>
        ) : users.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground">
            کاربری یافت نشد
          </p>
        ) : (
          <ul className="divide-y divide-border/60" role="listbox">
            {users.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  className={cn(
                    "flex w-full items-center gap-2 px-3 py-2.5 text-start transition-colors",
                    "hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:outline-none",
                  )}
                  onClick={() => onSelect(u)}
                  disabled={disabled}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <UserRound className="size-3.5 text-muted-foreground" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {u.name}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {userLabel(u)}
                    </span>
                  </span>
                  <Check
                    className="size-4 shrink-0 text-transparent"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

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
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const experienceFieldId = useId();

  const isMobile = useMediaQuery("(max-width: 767px)");

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  const provinceId = useWatch({ control: form.control, name: "provinceId" });
  const cityId = useWatch({ control: form.control, name: "cityId" });
  const isAccepting = useWatch({
    control: form.control,
    name: "isAcceptingClients",
  });
  const status = useWatch({ control: form.control, name: "status" });
  const userId = useWatch({ control: form.control, name: "userId" });
  const experienceYears = useWatch({
    control: form.control,
    name: "experienceYears",
  });

  useEffect(() => {
    if (!open) return;
    form.reset(EMPTY);
    setSelectedUser(null);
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

  const pickUser = (u: AdminUser) => {
    setSelectedUser(u);
    form.setValue("userId", u.id, { shouldValidate: true, shouldDirty: true });
    if (!form.getValues("title")?.trim()) {
      form.setValue("title", u.name || "", { shouldDirty: true });
    }
  };

  const clearUser = () => {
    setSelectedUser(null);
    form.setValue("userId", "", { shouldValidate: true, shouldDirty: true });
  };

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
      experienceYears: toIsoOrUndefined(values.experienceYears),
      banner: banners.length ? banners : undefined,
    });
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        dir="rtl"
        className={
          isMobile
            ? "flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-t-2xl p-4"
            : "flex h-full w-full flex-col gap-0 overflow-hidden p-4 sm:max-w-xl"
        }
      >
        {isMobile ? (
          <div
            className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/25"
            aria-hidden
          />
        ) : null}
        <SheetHeader
          className={
            isMobile
              ? "shrink-0 space-y-1 border-b border-border/60 px-4 pb-3 pt-2 text-right"
              : "shrink-0 space-y-1 border-b border-border/60 px-5 py-4 text-right"
          }
        >
          <SheetTitle className="text-start">ایجاد مربی توسط ادمین</SheetTitle>
          <SheetDescription className="text-start text-xs leading-relaxed">
            یک کاربر موجود را انتخاب کنید؛ نیازی به وارد کردن شناسه به‌صورت دستی
            نیست.
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={submit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            className={
              isMobile
                ? "min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3"
                : "min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4"
            }
          >
            <UserPicker
              value={userId || ""}
              selected={selectedUser}
              onSelect={pickUser}
              onClear={clearUser}
              error={form.formState.errors.userId?.message}
              disabled={pending}
            />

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
                {form.formState.errors.nationalId ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.nationalId.message}
                  </p>
                ) : null}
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
                  className="h-11"
                  dir="ltr"
                  {...form.register("instagram")}
                />
              </div>

              <div className="space-y-1.5">
                <Label>وضعیت</Label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    form.setValue("status", v as FormValues["status"], {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    <SelectItem value="APPROVED">تأیید‌شده</SelectItem>
                    <SelectItem value="PENDING">در انتظار</SelectItem>
                    <SelectItem value="REJECTED">رد شده</SelectItem>
                    <SelectItem value="SUSPENDED">معلق</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>استان</Label>
                <Select
                  value={provinceId || undefined}
                  onValueChange={(v) =>
                    form.setValue("provinceId", v, { shouldDirty: true })
                  }
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="استان" />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {provinces.map((p: { id: string; name: string }) => (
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
                  onValueChange={(v) =>
                    form.setValue("cityId", v, { shouldDirty: true })
                  }
                  disabled={!provinceId}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="شهر" />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {cities.map((c: { id: string; name: string }) => (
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
                  dir="ltr"
                  {...form.register("maxClients", { valueAsNumber: true })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>کمیسیون ٪</Label>
                <Input
                  type="number"
                  step="0.1"
                  className="h-11"
                  dir="ltr"
                  {...form.register("commissionRate", { valueAsNumber: true })}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor={experienceFieldId}>شروع فعالیت</Label>
                <PersianDateTimePicker
                  id={experienceFieldId}
                  value={experienceYears || undefined}
                  onChange={(localValue) =>
                    form.setValue("experienceYears", localValue, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  disabled={pending}
                  hasError={Boolean(form.formState.errors.experienceYears)}
                  placeholder="انتخاب تاریخ شمسی شروع فعالیت…"
                  minuteStep={15}
                  className="w-full"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2 sm:col-span-2">
                <Label>پذیرش شاگرد</Label>
                <Switch
                  checked={Boolean(isAccepting)}
                  onCheckedChange={(c) =>
                    form.setValue("isAcceptingClients", c, {
                      shouldDirty: true,
                    })
                  }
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
          </div>
          <div
            className={
              isMobile
                ? "flex shrink-0 flex-col-reverse gap-2 border-t border-border/60 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row"
                : "flex shrink-0 flex-col-reverse gap-2 border-t border-border/60 px-5 py-4 sm:flex-row sm:justify-start"
            }
          >
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              className="h-11 w-full sm:w-auto"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              ایجاد مربی
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
