"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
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
  ArrowRight,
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
import { useRequireAuth } from "@/hooks/use-require-auth";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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

const addressSchema = z.object({
  title: z.string().optional(),
  fullName: z.string().min(2, "نام گیرنده الزامی است"),
  phone: z
    .string()
    .min(10, "شماره موبایل معتبر نیست")
    .regex(/^09\d{9}$/, "فرمت موبایل: 09xxxxxxxxx"),
  provinceId: z.string().min(1, "استان را انتخاب کنید"),
  cityId: z.string().min(1, "شهر را انتخاب کنید"),
  address: z.string().min(5, "آدرس کامل را وارد کنید"),
  postalCode: z.string().optional(),
  isDefault: z.boolean().optional(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

function AddressCard({
  addr,
  onEdit,
  onDelete,
  onDefault,
  defaultBusy,
}: {
  addr: Address;
  onEdit: () => void;
  onDelete: () => void;
  onDefault: () => void;
  defaultBusy: boolean;
}) {
  const location = [addr.cityName, addr.provinceName]
    .filter(Boolean)
    .join("، ");

  return (
    <article
      className={cn(
        "rounded-2xl border border-border bg-card p-4 transition-colors sm:p-5",
        addr.isDefault && "border-primary/30 bg-primary/5",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold">
              {addr.title?.trim() || addr.fullName}
            </h2>
            {addr.isDefault ? (
              <Badge className="gap-1 text-[10px]">
                <Star className="size-3" />
                پیش‌فرض
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">{addr.fullName}</p>
          <p
            className="font-mono text-xs tabular-nums text-muted-foreground"
            dir="ltr"
          >
            {addr.phone}
          </p>
          <p className="text-xs leading-relaxed text-foreground/90">
            {addr.address}
          </p>
          {location ? (
            <p className="text-[11px] text-muted-foreground">{location}</p>
          ) : null}
          {addr.postalCode ? (
            <p
              className="font-mono text-[11px] text-muted-foreground"
              dir="ltr"
            >
              کد پستی: {addr.postalCode}
            </p>
          ) : null}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <MapPin className="size-4" />
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
        {!addr.isDefault ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1 text-xs"
            disabled={defaultBusy}
            onClick={onDefault}
          >
            <Star className="size-3.5" />
            پیش‌فرض
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 gap-1 text-xs"
          onClick={onEdit}
        >
          <Pencil className="size-3.5" />
          ویرایش
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 gap-1 text-xs text-destructive hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="size-3.5" />
          حذف
        </Button>
      </div>
    </article>
  );
}

export default function AddressesPage() {
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: false,
  });

  const {
    data: addresses = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useAddresses();
  const { data: provinces = [], isLoading: provincesLoading } = useProvinces();

  const createMutation = useCreateAddress();
  const updateMutation = useUpdateAddress();
  const deleteMutation = useDeleteAddress();
  const defaultMutation = useSetDefaultAddress();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [deleting, setDeleting] = useState<Address | null>(null);

  const titleId = useId();
  const nameId = useId();
  const phoneId = useId();
  const addressId = useId();
  const postalId = useId();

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
  });

  const provinceId = useWatch({ control: form.control, name: "provinceId" });
  const cityId = useWatch({ control: form.control, name: "cityId" });
  const isDefault = useWatch({ control: form.control, name: "isDefault" });

  const { data: cities = [], isLoading: citiesLoading } = useCities(
    provinceId || undefined,
  );

  useEffect(() => {
    if (!formOpen || editing) return;
    form.setValue("cityId", "");
  }, [provinceId, formOpen, editing, form]);

  function openCreate() {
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
  }

  function openEdit(addr: Address) {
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
  }

  async function onSubmit(values: AddressFormValues) {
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
  }

  const saving = createMutation.isPending || updateMutation.isPending;

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-dvh bg-muted/40">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-1">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="size-10 rounded-xl"
            >
              <Link href="/account" aria-label="بازگشت به حساب">
                <ArrowRight className="size-5" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold sm:text-lg">
                آدرس‌های من
              </h1>
              <p className="text-[11px] text-muted-foreground">
                برای ارسال سفارش و اطلاعات پروفایل
              </p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-10"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="به‌روزرسانی"
            >
              {isFetching ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-10 gap-1.5"
              onClick={openCreate}
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">آدرس جدید</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6 sm:py-7">
        {isError ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
            <AlertTriangle className="size-6 text-destructive" />
            <p className="text-sm font-medium text-destructive">
              دریافت آدرس‌ها ناموفق بود
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {error instanceof Error ? error.message : "خطای ناشناخته"}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void refetch()}
            >
              تلاش دوباره
            </Button>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        ) : addresses.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border bg-card px-4 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <MapPin className="size-7" />
            </span>
            <div className="space-y-1">
              <p className="font-semibold">هنوز آدرسی ثبت نشده</p>
              <p className="max-w-xs text-xs text-muted-foreground leading-relaxed">
                برای تکمیل سفارش حداقل یک آدرس ارسال اضافه کنید.
              </p>
            </div>
            <Button type="button" className="h-11 gap-1.5" onClick={openCreate}>
              <Plus className="size-4" />
              افزودن آدرس
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {addresses.map((addr) => (
              <li key={addr.id}>
                <AddressCard
                  addr={addr}
                  onEdit={() => openEdit(addr)}
                  onDelete={() => setDeleting(addr)}
                  onDefault={() => defaultMutation.mutate(addr.id)}
                  defaultBusy={
                    defaultMutation.isPending &&
                    defaultMutation.variables === addr.id
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </main>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (saving) return;
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent
          dir="rtl"
          className="max-h-[90vh] max-w-md overflow-y-auto"
        >
          <DialogHeader className="p-3">
            <DialogTitle>{editing ? "ویرایش آدرس" : "آدرس جدید"}</DialogTitle>
            <DialogDescription>
              اطلاعات گیرنده و محل دقیق ارسال را وارد کنید.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor={titleId}>عنوان (اختیاری)</Label>
              <Input
                id={titleId}
                placeholder="مثلاً خانه، محل کار"
                {...form.register("title")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={nameId}>نام گیرنده</Label>
              <Input id={nameId} {...form.register("fullName")} />
              {form.formState.errors.fullName ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={phoneId}>موبایل</Label>
              <Input
                id={phoneId}
                dir="ltr"
                inputMode="tel"
                placeholder="09xxxxxxxxx"
                {...form.register("phone")}
              />
              {form.formState.errors.phone ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>استان</Label>
                <Select
                  value={provinceId || undefined}
                  onValueChange={(v) => {
                    form.setValue("provinceId", v, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                    form.setValue("cityId", "", { shouldDirty: true });
                  }}
                  disabled={provincesLoading}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="انتخاب استان" />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {provinces.map((p: { id: string; name: string }) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.provinceId ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.provinceId.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label>شهر</Label>
                <Select
                  value={cityId || undefined}
                  onValueChange={(v) =>
                    form.setValue("cityId", v, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  disabled={!provinceId || citiesLoading}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="انتخاب شهر" />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {cities.map((c: { id: string; name: string }) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.cityId ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.cityId.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={addressId}>آدرس کامل</Label>
              <Input id={addressId} {...form.register("address")} />
              {form.formState.errors.address ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.address.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={postalId}>کد پستی (اختیاری)</Label>
              <Input
                id={postalId}
                dir="ltr"
                inputMode="numeric"
                {...form.register("postalCode")}
              />
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2.5">
              <Label htmlFor="addr-default" className="text-sm">
                آدرس پیش‌فرض
              </Label>
              <Switch
                id="addr-default"
                checked={Boolean(isDefault)}
                onCheckedChange={(v) =>
                  form.setValue("isDefault", v, { shouldDirty: true })
                }
              />
            </div>

            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setFormOpen(false)}
              >
                انصراف
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : null}
                {editing ? "ذخیره" : "ثبت آدرس"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف آدرس؟</AlertDialogTitle>
            <AlertDialogDescription>
              آدرس «{deleting?.title || deleting?.fullName}» حذف می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleting) return;
                deleteMutation.mutate(deleting.id, {
                  onSettled: () => setDeleting(null),
                });
              }}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Trash2 className="me-2 size-4" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
