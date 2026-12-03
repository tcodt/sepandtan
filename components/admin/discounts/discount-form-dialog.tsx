"use client";

import { useEffect, useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Loader2,
  Percent,
  Banknote,
  Calendar,
  ShieldCheck,
  Info,
} from "lucide-react";

import { cn } from "@/lib/utils";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type {
  AdminDiscount,
  UpsertDiscountInput,
} from "@/features/admin/discounts/types";
import { PersianDateTimePicker } from "@/components/common/persian-date-time-picker";

const schema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "کد حداقل ۲ کاراکتر")
      .max(40, "کد حداکثر ۴۰ کاراکتر")
      .regex(/^[A-Za-z0-9_-]+$/, "فقط حروف انگلیسی، عدد، _ و -"),
    type: z.enum(["PERCENTAGE", "FIXED"]),
    value: z.coerce.number().positive("مقدار باید بزرگ‌تر از صفر باشد"),
    minOrderAmount: z.coerce.number().min(0, "نمی‌تواند منفی باشد").optional(),
    maxDiscount: z.coerce.number().min(0, "نمی‌تواند منفی باشد").optional(),
    usageLimit: z.coerce.number().min(0, "نمی‌تواند منفی باشد").optional(),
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
  });

type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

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

const STATUS_OPTIONS = [
  { value: "PLATFORM", label: "پلتفرم" },
  { value: "STORE", label: "فروشگاه" },
  { value: "COMMISSION", label: "کمیسیون" },
  { value: "PRODUCT", label: "محصول" },
  { value: "COACH", label: "مربی" },
  { value: "PLAN", label: "برنامه" },
] as const;

const VALID_STATUSES = new Set<FormOutput["status"]>([
  "PLATFORM",
  "STORE",
  "COMMISSION",
  "PRODUCT",
  "COACH",
  "PLAN",
]);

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

  const form = useForm<FormInput, unknown, FormOutput>({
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
    },
  });

  const discountType = useWatch({ control: form.control, name: "type" });
  const discountStatus = useWatch({ control: form.control, name: "status" });
  const startsAtValue = useWatch({ control: form.control, name: "startsAt" });
  const endsAtValue = useWatch({ control: form.control, name: "endsAt" });
  const isActive = useWatch({ control: form.control, name: "isActive" });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      const rawStatus = String(initial.status) as FormOutput["status"];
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
        status: (VALID_STATUSES.has(rawStatus)
          ? rawStatus
          : "PLATFORM") as FormInput["status"],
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
      });
    }
  }, [open, initial, form]);

  const submit = form.handleSubmit(async (values: FormOutput) => {
    const input: UpsertDiscountInput = {
      code: values.code.toUpperCase(),
      type: values.type,
      value: values.value,
      minOrderAmount: values.minOrderAmount,
      maxDiscount: values.maxDiscount,
      usageLimit: values.usageLimit,
      startsAt: toIso(values.startsAt),
      endsAt: toIso(values.endsAt),
      description: values.description?.trim() || undefined,
      isActive: values.isActive,
      status: values.status,
    };
    await onSubmit(input);
  });

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        className={cn(
          "flex w-[calc(100vw-1.5rem)] max-w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden p-3 sm:w-full sm:max-w-lg",
          "max-h-[90dvh] sm:max-h-[calc(100dvh-3rem)]",
          "border-border shadow-xl ring-1 ring-black/5 dark:ring-white/10",
          "[scrollbar-color:transparent_transparent] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-transparent",
        )}
      >
        <DialogHeader className="shrink-0 space-y-1 border-b border-border px-4 py-3.5 text-start sm:px-6 sm:py-4">
          <DialogTitle className="text-start text-base font-semibold tracking-tight sm:text-lg">
            {isEdit ? "ویرایش کد تخفیف" : "ایجاد کد تخفیف"}
          </DialogTitle>
          <DialogDescription className="text-start text-xs leading-relaxed sm:text-sm">
            {isEdit
              ? "مقدار، محدودیت‌ها، بازه زمانی یا وضعیت فعال بودن کد را به‌روزرسانی کنید."
              : "کد تخفیف جدید را با نوع محاسبه، حوزه شمول و بازه اعتبار تعریف کنید."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={submit}
          noValidate
          aria-busy={pending}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6",
              "[scrollbar-color:transparent_transparent] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-transparent",
            )}
          >
            <div className="space-y-5">
              {/* Section 1: Code & Scope */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  <span>هویت و حوزه شمول</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="min-w-0 space-y-1.5 sm:col-span-2">
                    <Label htmlFor={codeId}>کد تخفیف</Label>
                    <Input
                      id={codeId}
                      dir="ltr"
                      placeholder="SPRING2026"
                      disabled={isEdit || pending}
                      aria-invalid={!!errors.code}
                      className="w-full min-w-0 font-mono uppercase tracking-wider text-start"
                      {...form.register("code")}
                    />
                    {errors.code ? (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.code.message}
                      </p>
                    ) : (
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {isEdit
                          ? "کد تخفیف پس از ایجاد قابل تغییر نیست."
                          : "حروف انگلیسی، عدد، خط تیره (-) و زیرخط (_)."}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <Label>نوع مقدار</Label>
                    <Select
                      value={discountType}
                      disabled={pending}
                      onValueChange={(v) =>
                        form.setValue("type", v as FormInput["type"], {
                          shouldValidate: true,
                        })
                      }
                    >
                      <SelectTrigger dir="rtl" className="w-full min-w-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent dir="rtl">
                        <SelectItem value="PERCENTAGE">درصدی (٪)</SelectItem>
                        <SelectItem value="FIXED">مبلغ ثابت (تومان)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <Label
                      htmlFor={valueId}
                      className="inline-flex items-center gap-1"
                    >
                      {discountType === "PERCENTAGE" ? (
                        <Percent
                          className="h-3 w-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      ) : (
                        <Banknote
                          className="h-3 w-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        مقدار{" "}
                        {discountType === "PERCENTAGE" ? "(٪)" : "(تومان)"}
                      </span>
                    </Label>
                    <Input
                      id={valueId}
                      dir="ltr"
                      type="number"
                      step="any"
                      min={0}
                      max={discountType === "PERCENTAGE" ? 100 : undefined}
                      disabled={pending}
                      aria-invalid={!!errors.value}
                      className="w-full min-w-0 font-mono text-start"
                      {...form.register("value")}
                    />
                    {errors.value ? (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.value.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="min-w-0 space-y-1.5 sm:col-span-2">
                    <Label>حوزه تخفیف</Label>
                    <Select
                      value={discountStatus}
                      disabled={pending}
                      onValueChange={(v) =>
                        form.setValue("status", v as FormInput["status"], {
                          shouldValidate: true,
                        })
                      }
                    >
                      <SelectTrigger dir="rtl" className="w-full min-w-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent dir="rtl">
                        {STATUS_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Section 2: Limits */}
              <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3 sm:p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    محدودیت‌ها و شرایط استفاده
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    ۰ = نامحدود / بدون سقف
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor={usageLimitId} className="text-xs">
                      سقف استفاده
                    </Label>
                    <Input
                      id={usageLimitId}
                      dir="ltr"
                      type="number"
                      min={0}
                      disabled={pending}
                      aria-invalid={!!errors.usageLimit}
                      className="h-9 w-full min-w-0 font-mono text-sm text-start"
                      {...form.register("usageLimit")}
                    />
                    {errors.usageLimit ? (
                      <p className="text-[11px] text-destructive" role="alert">
                        {errors.usageLimit.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor={minOrderId} className="text-xs">
                      حداقل سفارش
                    </Label>
                    <Input
                      id={minOrderId}
                      dir="ltr"
                      type="number"
                      min={0}
                      disabled={pending}
                      aria-invalid={!!errors.minOrderAmount}
                      className="h-9 w-full min-w-0 font-mono text-sm text-start"
                      {...form.register("minOrderAmount")}
                    />
                    {errors.minOrderAmount ? (
                      <p className="text-[11px] text-destructive" role="alert">
                        {errors.minOrderAmount.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor={maxDiscountId} className="text-xs">
                      سقف تخفیف
                    </Label>
                    <Input
                      id={maxDiscountId}
                      dir="ltr"
                      type="number"
                      min={0}
                      disabled={pending}
                      aria-invalid={!!errors.maxDiscount}
                      className="h-9 w-full min-w-0 font-mono text-sm text-start"
                      {...form.register("maxDiscount")}
                    />
                    {errors.maxDiscount ? (
                      <p className="text-[11px] text-destructive" role="alert">
                        {errors.maxDiscount.message}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Section 3: Schedule */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Calendar
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  <span>بازه زمانی اعتبار</span>
                </div>

                <div className="grid grid-cols-1 gap-3.5">
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor={startsAtId}>تاریخ و ساعت شروع</Label>
                    <PersianDateTimePicker
                      id={startsAtId}
                      value={startsAtValue}
                      disabled={pending}
                      hasError={!!errors.startsAt}
                      placeholder="انتخاب تاریخ و ساعت شروع…"
                      onChange={(nextVal: string) =>
                        form.setValue("startsAt", nextVal, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                    />
                    {errors.startsAt ? (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.startsAt.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor={endsAtId}>تاریخ و ساعت پایان</Label>
                    <PersianDateTimePicker
                      id={endsAtId}
                      value={endsAtValue}
                      disabled={pending}
                      hasError={!!errors.endsAt}
                      placeholder="انتخاب تاریخ و ساعت پایان…"
                      onChange={(nextVal: string) =>
                        form.setValue("endsAt", nextVal, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                    />
                    {errors.endsAt ? (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.endsAt.message}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Section 4: Notes & Status */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Info
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  <span>توضیحات و وضعیت</span>
                </div>

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor={descriptionId}>توضیحات داخلی (اختیاری)</Label>
                  <Textarea
                    id={descriptionId}
                    rows={2}
                    placeholder="یادداشت کوتاه درباره کمپین یا شرایط تخفیف…"
                    disabled={pending}
                    className="min-w-0 resize-none text-sm leading-relaxed"
                    {...form.register("description")}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <Label
                      htmlFor={isActiveId}
                      className="cursor-pointer text-sm font-medium"
                    >
                      وضعیت فعال بودن کد
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      {isActive
                        ? "کد در بازه زمانی تعیین‌شده قابل استفاده است."
                        : "کد غیرفعال است و در تسویه حساب اعمال نمی‌شود."}
                    </p>
                  </div>
                  <Switch
                    id={isActiveId}
                    checked={isActive}
                    disabled={pending}
                    onCheckedChange={(c) =>
                      form.setValue("isActive", c, { shouldDirty: true })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 flex-col-reverse gap-2 border-t border-border bg-background px-4 py-3 sm:flex-row sm:justify-start sm:gap-2 sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
              className="w-full active:scale-[0.98] sm:w-auto"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={pending}
              className="w-full active:scale-[0.98] sm:w-auto"
            >
              {pending ? (
                <Loader2
                  className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              {isEdit ? "ذخیره تغییرات" : "ایجاد"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
