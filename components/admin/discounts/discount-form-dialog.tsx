"use client";

/**
 * Discount form — AdminResponsiveSheet
 * Swagger: POST /discounts, PATCH /discounts/{discountId}
 * CreateDiscountDto: code, type, value, startsAt, endsAt, status (+ optional fields)
 */

import { useEffect, useId, useMemo } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Banknote,
  Info,
  Loader2,
  Percent,
  ShieldCheck,
  Store,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import { PersianDateTimePicker } from "@/components/common/persian-date-time-picker";
import { PriceInput } from "@/components/ui/price-input";
import { useAdminStores } from "@/features/admin/stores/hooks/use-admin-stores";
import type {
  AdminDiscount,
  UpsertDiscountInput,
} from "@/features/admin/discounts/types";
import { cn } from "@/lib/utils";

const schema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "کد حداقل ۲ کاراکتر")
      .max(40, "کد حداکثر ۴۰ کاراکتر")
      .regex(/^[A-Za-z0-9_-]+$/, "فقط حروف انگلیسی، عدد، _ و -"),
    type: z.enum(["PERCENTAGE", "FIXED"]),
    value: z.number().positive("مقدار باید بزرگ‌تر از صفر باشد"),
    minOrderAmount: z.number().min(0),
    maxDiscount: z.number().min(0),
    usageLimit: z.number().min(0),
    startsAt: z.string().min(1, "تاریخ شروع الزامی است"),
    endsAt: z.string().min(1, "تاریخ پایان الزامی است"),
    description: z.string().optional(),
    isActive: z.boolean(),
    status: z.enum([
      "PLATFORM",
      "STORE",
      "COMMISSION",
      "PRODUCT",
      "COACH",
      "PLAN",
    ]),
    storeIds: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    if (v.type === "PERCENTAGE" && v.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "درصد نمی‌تواند بیشتر از ۱۰۰ باشد",
      });
    }
    if (v.startsAt && v.endsAt && new Date(v.endsAt) <= new Date(v.startsAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endsAt"],
        message: "تاریخ پایان باید بعد از شروع باشد",
      });
    }
    if (v.status === "STORE" && (!v.storeIds || v.storeIds.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["storeIds"],
        message: "حداقل یک فروشگاه انتخاب کنید",
      });
    }
  });

type FormValues = z.infer<typeof schema>;

const STATUS_OPTIONS = [
  {
    value: "PLATFORM" as const,
    label: "پلتفرم",
    hint: "روی کل سایت، بدون نیاز به فروشگاه",
  },
  {
    value: "COMMISSION" as const,
    label: "کمیسیون",
    hint: "از کمیسیون پلتفرم کم می‌شود",
  },
  {
    value: "STORE" as const,
    label: "فروشگاه",
    hint: "فقط فروشگاه‌های انتخاب‌شده",
  },
  {
    value: "PRODUCT" as const,
    label: "محصول",
    hint: "کد عمومی مرتبط با محصولات",
  },
  {
    value: "COACH" as const,
    label: "مربی",
    hint: "تخفیف حوزه مربی",
  },
  {
    value: "PLAN" as const,
    label: "برنامه",
    hint: "تخفیف درخواست یا خرید برنامه",
  },
] as const;

function toLocalInputValue(iso: string | undefined): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return "";
  }
}

function toIso(local: string): string {
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? local : d.toISOString();
}

function StoreMultiSelect({
  value,
  onChange,
  disabled,
  error,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  error?: string;
}) {
  const storesQ = useAdminStores({
    page: 1,
    limit: 100,
    order: "desc",
    status: "APPROVED",
  });

  const stores = useMemo(() => {
    const list = storesQ.data?.data ?? [];
    return list.filter((s) => s.id && s.id.trim().length > 0);
  }, [storesQ.data?.data]);

  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else onChange([...value, id]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="flex items-center gap-1.5">
          <Store className="size-3.5 text-primary" aria-hidden />
          فروشگاه‌های مجاز <span className="text-destructive">*</span>
        </Label>
        {value.length > 0 ? (
          <span className="text-[11px] font-medium tabular-nums text-primary">
            {value.length.toLocaleString("fa-IR")} انتخاب شده
          </span>
        ) : null}
      </div>

      <div className="max-h-44 space-y-1 overflow-y-auto overscroll-contain rounded-xl border border-border/50 p-1.5">
        {storesQ.isLoading ? (
          <div className="space-y-2 p-1.5">
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
        ) : storesQ.isError ? (
          <p className="p-2.5 text-xs text-destructive">
            بارگذاری فروشگاه‌ها ناموفق بود
          </p>
        ) : stores.length === 0 ? (
          <p className="p-2.5 text-xs text-muted-foreground">
            فروشگاه تأیید‌شده‌ای یافت نشد
          </p>
        ) : (
          stores.map((s) => {
            const checked = value.includes(s.id);
            return (
              <label
                key={s.id}
                className={cn(
                  "flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs transition-colors sm:text-sm",
                  "hover:bg-muted/60",
                  checked && "bg-primary/5 font-medium",
                )}
              >
                <Checkbox
                  checked={checked}
                  disabled={disabled}
                  onCheckedChange={() => toggle(s.id)}
                />
                <span className="min-w-0 flex-1 truncate">{s.name}</span>
              </label>
            );
          })
        )}
      </div>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function DiscountFormDialog({
  open,
  onOpenChange,
  initial,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: AdminDiscount | null;
  pending: boolean;
  onSubmit: (input: UpsertDiscountInput) => Promise<void> | void;
}) {
  const isEdit = Boolean(initial);

  const codeId = useId();
  const valueId = useId();
  const usageLimitId = useId();
  const minOrderId = useId();
  const maxDiscountId = useId();
  const startsAtId = useId();
  const endsAtId = useId();
  const descriptionId = useId();
  const isActiveId = useId();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: "",
      type: "PERCENTAGE",
      value: 10,
      minOrderAmount: 0,
      maxDiscount: 0,
      usageLimit: 0,
      startsAt: "",
      endsAt: "",
      description: "",
      isActive: true,
      status: "PLATFORM",
      storeIds: [],
    },
  });

  const status = useWatch({ control: form.control, name: "status" });
  const discountType = useWatch({ control: form.control, name: "type" });
  const startsAtValue = useWatch({ control: form.control, name: "startsAt" });
  const endsAtValue = useWatch({ control: form.control, name: "endsAt" });
  const watchedStoreIds = useWatch({ control: form.control, name: "storeIds" });
  const storeIds = useMemo(() => watchedStoreIds ?? [], [watchedStoreIds]);
  const isActive = useWatch({ control: form.control, name: "isActive" });

  const statusMeta = STATUS_OPTIONS.find((o) => o.value === status);
  const errors = form.formState.errors;

  useEffect(() => {
    if (!open) return;
    if (initial) {
      form.reset({
        code: initial.code,
        type: initial.type === "FIXED" ? "FIXED" : "PERCENTAGE",
        value: Number(initial.value) || 0,
        minOrderAmount: Number(initial.minOrderAmount) || 0,
        maxDiscount: Number(initial.maxDiscount) || 0,
        usageLimit: initial.usageLimit ?? 0,
        startsAt: toLocalInputValue(initial.startsAt),
        endsAt: toLocalInputValue(initial.endsAt),
        description: initial.description ?? "",
        isActive: initial.isActive,
        status: STATUS_OPTIONS.some((o) => o.value === initial.status)
          ? (initial.status as FormValues["status"])
          : "PLATFORM",
        storeIds:
          (initial as AdminDiscount & { storeIds?: string[] }).storeIds ?? [],
      });
    } else {
      const now = new Date();
      const end = new Date(now);
      end.setMonth(end.getMonth() + 1);
      form.reset({
        code: "",
        type: "PERCENTAGE",
        value: 10,
        minOrderAmount: 0,
        maxDiscount: 0,
        usageLimit: 0,
        startsAt: toLocalInputValue(now.toISOString()),
        endsAt: toLocalInputValue(end.toISOString()),
        description: "",
        isActive: true,
        status: "PLATFORM",
        storeIds: [],
      });
    }
  }, [open, initial, form]);

  const submit = form.handleSubmit(async (values) => {
    const input: UpsertDiscountInput = {
      code: values.code.trim().toUpperCase(),
      type: values.type,
      value: values.value,
      startsAt: toIso(values.startsAt),
      endsAt: toIso(values.endsAt),
      status: values.status,
      minOrderAmount: values.minOrderAmount || undefined,
      maxDiscount: values.maxDiscount || undefined,
      usageLimit: values.usageLimit || undefined,
      description: values.description?.trim() || undefined,
      isActive: values.isActive,
      storeId:
        values.status === "STORE" && values.storeIds.length
          ? values.storeIds
          : undefined,
    };
    await onSubmit(input);
  });

  return (
    <AdminResponsiveSheet
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
      }}
      title={isEdit ? "ویرایش کد تخفیف" : "کد تخفیف جدید"}
      description="کد، نوع، مقدار و بازه زمانی الزامی است"
      desktopWidthClassName="sm:max-w-lg"
      footer={
        <>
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
            type="button"
            className="h-11 w-full sm:w-auto"
            disabled={pending}
            onClick={() => void submit()}
          >
            {pending ? <Loader2 className="me-2 size-4 animate-spin" /> : null}
            {isEdit ? "ذخیره" : "ایجاد"}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={codeId}>کد تخفیف</Label>
          <Input
            id={codeId}
            className="h-11 rounded-xl font-mono uppercase"
            dir="ltr"
            {...form.register("code")}
            disabled={pending || isEdit}
            placeholder="SUMMER25"
          />
          {errors.code ? (
            <p className="text-xs text-destructive">{errors.code.message}</p>
          ) : isEdit ? (
            <p className="text-[11px] text-muted-foreground">
              کد پس از ایجاد قابل تغییر نیست
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>نوع مقدار</Label>
            <Select
              value={discountType}
              onValueChange={(v) =>
                form.setValue("type", v as "PERCENTAGE" | "FIXED", {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              disabled={pending}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PERCENTAGE">
                  <span className="flex items-center gap-2">
                    <Percent className="size-3.5" /> درصد
                  </span>
                </SelectItem>
                <SelectItem value="FIXED">
                  <span className="flex items-center gap-2">
                    <Banknote className="size-3.5" /> مبلغ ثابت
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={valueId}>
              {discountType === "PERCENTAGE" ? "درصد" : "مبلغ (تومان)"}
            </Label>
            {discountType === "FIXED" ? (
              <Controller
                control={form.control}
                name="value"
                render={({ field }) => (
                  <PriceInput
                    id={valueId}
                    value={field.value ?? 0}
                    onChange={field.onChange}
                    disabled={pending}
                    showWords
                  />
                )}
              />
            ) : (
              <Input
                id={valueId}
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                dir="ltr"
                {...form.register("value", { valueAsNumber: true })}
                disabled={pending}
              />
            )}
            {errors.value ? (
              <p className="text-xs text-destructive">{errors.value.message}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>حوزه تخفیف</Label>
          <Select
            value={status}
            onValueChange={(v) =>
              form.setValue("status", v as FormValues["status"], {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            disabled={pending}
          >
            <SelectTrigger className="h-11 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {statusMeta ? (
            <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {statusMeta.hint}
            </p>
          ) : null}
        </div>

        {status === "STORE" ? (
          <StoreMultiSelect
            value={storeIds}
            onChange={(ids) =>
              form.setValue("storeIds", ids, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            disabled={pending}
            error={errors.storeIds?.message}
          />
        ) : null}

        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor={startsAtId}>شروع</Label>
            <PersianDateTimePicker
              id={startsAtId}
              value={startsAtValue}
              onChange={(nextVal) =>
                form.setValue("startsAt", nextVal, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              hasError={!!errors.startsAt}
              disabled={pending}
            />
            {errors.startsAt ? (
              <p className="text-xs text-destructive">
                {errors.startsAt.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={endsAtId}>پایان</Label>
            <PersianDateTimePicker
              id={endsAtId}
              value={endsAtValue}
              onChange={(nextVal) =>
                form.setValue("endsAt", nextVal, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              hasError={!!errors.endsAt}
              disabled={pending}
            />
            {errors.endsAt ? (
              <p className="text-xs text-destructive">
                {errors.endsAt.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={minOrderId}>حداقل سفارش (تومان)</Label>
            <Controller
              control={form.control}
              name="minOrderAmount"
              render={({ field }) => (
                <PriceInput
                  id={minOrderId}
                  value={field.value ?? 0}
                  onChange={field.onChange}
                  disabled={pending}
                  showWords={false}
                />
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={maxDiscountId}>سقف تخفیف (تومان)</Label>
            <Controller
              control={form.control}
              name="maxDiscount"
              render={({ field }) => (
                <PriceInput
                  id={maxDiscountId}
                  value={field.value ?? 0}
                  onChange={field.onChange}
                  disabled={pending}
                  showWords={false}
                />
              )}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={usageLimitId}>سقف استفاده (۰ = نامحدود)</Label>
          <Input
            id={usageLimitId}
            type="number"
            inputMode="numeric"
            className="h-11 rounded-xl"
            dir="ltr"
            {...form.register("usageLimit", { valueAsNumber: true })}
            disabled={pending}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={descriptionId}>توضیح داخلی</Label>
          <Textarea
            id={descriptionId}
            rows={2}
            className="resize-none rounded-xl"
            {...form.register("description")}
            disabled={pending}
          />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-border/50 px-3 py-2.5">
          <Label htmlFor={isActiveId} className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden />
            فعال
          </Label>
          <Switch
            id={isActiveId}
            checked={Boolean(isActive)}
            onCheckedChange={(v) =>
              form.setValue("isActive", v, { shouldDirty: true })
            }
            disabled={pending}
          />
        </div>
      </form>
    </AdminResponsiveSheet>
  );
}
