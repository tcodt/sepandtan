"use client";

import { useEffect, useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Loader2,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Star,
  AlertTriangle,
  RefreshCw,
  Check,
  Building2,
  MapPinned,
  Phone,
  Home,
} from "lucide-react";

import {
  useAddresses,
  useCreateAddress,
  useUpdateAddress,
  useDeleteAddress,
  useSetDefaultAddress,
} from "@/features/addresses/hooks/use-addresses";
import type { Address } from "@/features/addresses/types";
import {
  useProvinces,
  useCities,
} from "@/features/location/hooks/use-location";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Schema                                                                     */
/* -------------------------------------------------------------------------- */

const addressSchema = z.object({
  title: z.string().max(60, "حداکثر ۶۰ کاراکتر").optional(),
  fullName: z
    .string()
    .trim()
    .min(2, "نام گیرنده حداقل ۲ کاراکتر")
    .max(80, "حداکثر ۸۰ کاراکتر"),
  phone: z.string().regex(/^09\d{9}$/, "فرمت موبایل: 09xxxxxxxxx"),
  provinceId: z.string().min(1, "استان را انتخاب کنید"),
  cityId: z.string().min(1, "شهر را انتخاب کنید"),
  address: z
    .string()
    .trim()
    .min(5, "آدرس کامل را وارد کنید")
    .max(400, "حداکثر ۴۰۰ کاراکتر"),
  postalCode: z
    .string()
    .optional()
    .refine((v) => !v || /^\d{10}$/.test(v), "کد پستی باید ۱۰ رقم باشد"),
  isDefault: z.boolean().optional(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

/* -------------------------------------------------------------------------- */
/* Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function AddressSkeleton() {
  return (
    <li className="rounded-xl border border-border/60 bg-background/60 p-3">
      <div className="flex items-start gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-12 rounded-full" />
      </div>
      <div className="mt-2 space-y-1.5">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-full" />
      </div>
    </li>
  );
}

function AddressCard({
  address,
  isSettingDefault,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  isSettingDefault: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  const location = [address.provinceName, address.cityName]
    .filter(Boolean)
    .join("، ");
  const line = address.address;

  return (
    <li
      className={cn(
        "group rounded-xl border bg-background/60 p-3 transition-all duration-150 ease-out",
        "hover:-translate-y-px hover:border-border hover:shadow-sm",
        "motion-reduce:transition-none",
        address.isDefault
          ? "border-primary/40 bg-primary/3 ring-1 ring-primary/15"
          : "border-border/60",
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          {/* Title + default badge */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-foreground">
              {address.title || address.fullName}
            </span>
            {address.isDefault && (
              <Badge
                variant="outline"
                className="gap-1 rounded-full px-2 py-0 text-[10px] font-medium text-primary ring-1 ring-inset ring-primary/20"
              >
                <Check className="h-2.5 w-2.5" aria-hidden="true" />
                پیش‌فرض
              </Badge>
            )}
          </div>

          {/* Recipient + phone */}
          <p className="truncate text-xs text-muted-foreground">
            {address.fullName}
          </p>
          <p
            dir="ltr"
            className="truncate text-xs tabular-nums text-muted-foreground"
          >
            {address.phone}
          </p>

          {/* Location + street */}
          <p className="text-xs leading-relaxed text-foreground/80">
            {location ? (
              <span className="text-muted-foreground">{location} · </span>
            ) : null}
            {line}
          </p>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 flex-col gap-0.5 sm:flex-row">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={onEdit}
            aria-label={`ویرایش آدرس ${address.title || address.fullName}`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          {!address.isDefault && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              disabled={isSettingDefault}
              onClick={onSetDefault}
              aria-label={`تنظیم ${address.title || address.fullName} به‌عنوان پیش‌فرض`}
            >
              {isSettingDefault ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              "h-8 w-8 text-muted-foreground transition-colors",
              "hover:bg-destructive/10 hover:text-destructive",
              "focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2",
            )}
            onClick={onDelete}
            aria-label={`حذف آدرس ${address.title || address.fullName}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/* Section                                                                    */
/* -------------------------------------------------------------------------- */

export function AddressesSection() {
  const {
    data: addresses = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useAddresses();
  const { data: provinces = [], isLoading: provincesLoading } = useProvinces();

  const createMutation = useCreateAddress();
  const updateMutation = useUpdateAddress();
  const deleteMutation = useDeleteAddress();
  const defaultMutation = useSetDefaultAddress();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [deleting, setDeleting] = useState<Address | null>(null);
  const [defaultPendingId, setDefaultPendingId] = useState<string | null>(null);

  const formId = useId();
  const fullNameId = useId();
  const phoneId = useId();
  const addressId = useId();
  const postalId = useId();
  const isDefaultId = useId();

  const form = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      title: "",
      fullName: "",
      phone: "",
      provinceId: "",
      cityId: "",
      address: "",
      postalCode: "",
      isDefault: false,
    },
    mode: "onBlur",
  });

  // ✅ useWatch instead of form.watch — React-Compiler-safe.
  const provinceId = useWatch({ control: form.control, name: "provinceId" });
  const cityId = useWatch({ control: form.control, name: "cityId" });

  const { data: cities = [], isLoading: citiesLoading } = useCities(
    provinceId || undefined,
  );

  // Reset city when province changes (only while user is editing,
  // not when we programmatically hydrate the form on open).
  useEffect(() => {
    if (!provinceId) return;
    const currentCity = form.getValues("cityId");
    if (currentCity) {
      form.setValue("cityId", "", {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provinceId]);

  const openCreate = () => {
    setEditing(null);
    form.reset({
      title: "",
      fullName: "",
      phone: "",
      provinceId: "",
      cityId: "",
      address: "",
      postalCode: "",
      isDefault: addresses.length === 0,
    });
    setFormOpen(true);
  };

  const openEdit = (addr: Address) => {
    setEditing(addr);
    form.reset({
      title: addr.title ?? "",
      fullName: addr.fullName,
      phone: addr.phone,
      provinceId: addr.provinceId,
      cityId: addr.cityId,
      address: addr.address,
      postalCode: addr.postalCode ?? "",
      isDefault: addr.isDefault,
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    if (createMutation.isPending || updateMutation.isPending) return;
    setFormOpen(false);
  };

  const onSubmit = (values: AddressFormValues) => {
    const payload = {
      title: values.title?.trim() || undefined,
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      provinceId: values.provinceId,
      cityId: values.cityId,
      address: values.address.trim(),
      postalCode: values.postalCode?.trim() || undefined,
      isDefault: values.isDefault ?? false,
    };

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, payload },
        { onSuccess: () => setFormOpen(false) },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => setFormOpen(false),
      });
    }
  };

  const handleSetDefault = (addr: Address) => {
    setDefaultPendingId(addr.id);
    defaultMutation.mutate(addr.id, {
      onSettled: () => setDefaultPendingId(null),
    });
  };

  const handleDelete = () => {
    if (!deleting) return;
    deleteMutation.mutate(deleting.id, {
      onSettled: () => setDeleting(null),
    });
  };

  const saving = createMutation.isPending || updateMutation.isPending;

  return (
    <section
      dir="rtl"
      className="rounded-2xl border border-border/50 bg-card/80 p-4 backdrop-blur-sm dark:bg-card/60 sm:p-6"
      aria-labelledby="addresses-heading"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2
          id="addresses-heading"
          className="flex items-center gap-2 text-sm font-semibold sm:text-base"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
          آدرس‌های ارسال
        </h2>
        <Button size="sm" onClick={openCreate} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          آدرس جدید
        </Button>
      </div>

      {/* List states */}
      {isLoading ? (
        <ul className="space-y-2">
          <AddressSkeleton />
          <AddressSkeleton />
        </ul>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 py-10 text-center"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle
              className="h-5 w-5 text-destructive"
              aria-hidden="true"
            />
          </div>
          <p className="text-sm font-medium">دریافت آدرس‌ها ناموفق بود</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "خطای ناشناخته"}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تلاش دوباره
          </Button>
        </div>
      ) : addresses.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/20 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background ring-1 ring-border">
            <MapPin
              className="h-5 w-5 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-medium">هنوز آدرسی ثبت نشده</p>
            <p className="text-xs text-muted-foreground">
              برای ارسال سفارش، حداقل یک آدرس لازم است.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            افزودن آدرس
          </Button>
        </div>
      ) : (
        <ul className="space-y-2">
          {addresses.map((addr) => (
            <AddressCard
              key={addr.id}
              address={addr}
              isSettingDefault={defaultPendingId === addr.id}
              onEdit={() => openEdit(addr)}
              onDelete={() => setDeleting(addr)}
              onSetDefault={() => handleSetDefault(addr)}
            />
          ))}
        </ul>
      )}

      {/* Create / Edit form */}
      <Dialog
        open={formOpen}
        onOpenChange={(o) => {
          if (!o) closeForm();
        }}
      >
        <DialogContent
          dir="rtl"
          className="max-h-[90vh] overflow-y-auto sm:max-w-md"
        >
          <DialogHeader className="text-start p-3">
            <DialogTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MapPinned className="h-4 w-4" aria-hidden="true" />
              </span>
              {editing ? "ویرایش آدرس" : "آدرس جدید"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "اطلاعات این آدرس را ویرایش کنید."
                : "آدرس ارسال سفارش را وارد کنید."}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-3"
            noValidate
          >
            {/* Title */}
            <div className="space-y-1.5">
              <Label htmlFor={formId}>
                عنوان <span className="text-muted-foreground">(اختیاری)</span>
              </Label>
              <Input
                id={formId}
                placeholder="خانه، محل کار…"
                className="h-11"
                {...form.register("title")}
                aria-invalid={!!form.formState.errors.title}
              />
              {form.formState.errors.title && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            {/* Full name */}
            <div className="space-y-1.5">
              <Label htmlFor={fullNameId}>نام گیرنده</Label>
              <Input
                id={fullNameId}
                className="h-11"
                autoComplete="name"
                {...form.register("fullName")}
                aria-invalid={!!form.formState.errors.fullName}
              />
              {form.formState.errors.fullName && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.fullName.message}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <Label htmlFor={phoneId} className="flex items-center gap-1.5">
                <Phone
                  className="h-3.5 w-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                موبایل گیرنده
              </Label>
              <Input
                id={phoneId}
                dir="ltr"
                inputMode="numeric"
                placeholder="09xxxxxxxxx"
                className="h-11 tabular-nums"
                autoComplete="tel"
                {...form.register("phone")}
                aria-invalid={!!form.formState.errors.phone}
              />
              {form.formState.errors.phone && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.phone.message}
                </p>
              )}
            </div>

            {/* Province + City */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Building2
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  استان
                </Label>
                <Select
                  value={provinceId || undefined}
                  onValueChange={(v) =>
                    form.setValue("provinceId", v, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  disabled={provincesLoading || saving}
                >
                  <SelectTrigger
                    className="h-11 w-full"
                    aria-label="انتخاب استان"
                  >
                    <SelectValue
                      placeholder={
                        provincesLoading ? "در حال بارگذاری…" : "استان"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {provinces.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.provinceId && (
                  <p className="text-xs text-destructive" role="alert">
                    {form.formState.errors.provinceId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <MapPinned
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  شهر
                </Label>
                <Select
                  value={cityId || undefined}
                  onValueChange={(v) =>
                    form.setValue("cityId", v, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  disabled={!provinceId || citiesLoading || saving}
                >
                  <SelectTrigger
                    className="h-11 w-full"
                    aria-label="انتخاب شهر"
                  >
                    <SelectValue
                      placeholder={
                        !provinceId
                          ? "ابتدا استان"
                          : citiesLoading
                            ? "در حال بارگذاری…"
                            : "شهر"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {cities.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.cityId && (
                  <p className="text-xs text-destructive" role="alert">
                    {form.formState.errors.cityId.message}
                  </p>
                )}
              </div>
            </div>

            {/* Address line */}
            <div className="space-y-1.5">
              <Label htmlFor={addressId} className="flex items-center gap-1.5">
                <Home
                  className="h-3.5 w-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                آدرس کامل
              </Label>
              <Input
                id={addressId}
                className="h-11"
                autoComplete="street-address"
                placeholder="خیابان، کوچه، پلاک، واحد…"
                {...form.register("address")}
                aria-invalid={!!form.formState.errors.address}
              />
              {form.formState.errors.address && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.address.message}
                </p>
              )}
            </div>

            {/* Postal code */}
            <div className="space-y-1.5">
              <Label htmlFor={postalId}>
                کد پستی <span className="text-muted-foreground">(اختیاری)</span>
              </Label>
              <Input
                id={postalId}
                dir="ltr"
                inputMode="numeric"
                maxLength={10}
                placeholder="۱۰ رقم"
                className="h-11 font-mono tabular-nums"
                {...form.register("postalCode")}
                aria-invalid={!!form.formState.errors.postalCode}
              />
              {form.formState.errors.postalCode && (
                <p className="text-xs text-destructive" role="alert">
                  {form.formState.errors.postalCode.message}
                </p>
              )}
            </div>

            {/* Default toggle */}
            <label
              htmlFor={isDefaultId}
              className="flex cursor-pointer items-start gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5 text-sm"
            >
              <input
                id={isDefaultId}
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                {...form.register("isDefault")}
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-foreground">
                  تنظیم به‌عنوان آدرس پیش‌فرض
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  این آدرس به‌طور خودکار در تسویه‌حساب انتخاب می‌شود.
                </span>
              </span>
            </label>

            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={closeForm}
                disabled={saving}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="gap-1.5 active:scale-[0.98]"
              >
                {saving && (
                  <Loader2
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                {editing ? "ذخیره تغییرات" : "ثبت آدرس"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => {
          if (!o && !deleteMutation.isPending) setDeleting(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              حذف آدرس
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-2">
              <span className="block">
                آدرس «{deleting?.title || deleting?.fullName}» برای همیشه حذف
                می‌شود. این عمل قابل بازگشت نیست.
              </span>
              {deleting?.isDefault && (
                <span className="block rounded-md border border-amber-500/30 bg-amber-500/5 px-2 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                  این آدرس در حال حاضر پیش‌فرض است. پس از حذف، آدرس دیگری باید
                  به‌عنوان پیش‌فرض انتخاب شود.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
            >
              {deleteMutation.isPending ? (
                <Loader2
                  className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Trash2 className="me-2 h-4 w-4" aria-hidden="true" />
              )}
              حذف قطعی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
