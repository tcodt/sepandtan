"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Gift,
  Loader2,
  Package,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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
import {
  useAdminShippingMethods,
  useCreateShippingMethod,
  useDeleteShippingMethod,
  useUpdateShippingMethod,
} from "@/features/admin/shipping/hooks/use-admin-shipping";
import type {
  AdminShippingMethod,
  UpsertShippingMethodInput,
} from "@/features/admin/shipping/types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Constants & helpers                                                        */
/* -------------------------------------------------------------------------- */

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "نام حداقل ۲ کاراکتر باشد")
    .max(80, "نام بیش از حد طولانی است"),
  isActive: z.boolean(),
  isFreeMethod: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "FREE";

const STATUS_CHIPS: { id: StatusFilter; label: string }[] = [
  { id: "ALL", label: "همه" },
  { id: "ACTIVE", label: "فعال" },
  { id: "INACTIVE", label: "غیرفعال" },
  { id: "FREE", label: "رایگان" },
];

function formatRelativeFa(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d);
  } catch {
    return "";
  }
}

/* -------------------------------------------------------------------------- */
/* Stats                                                                      */
/* -------------------------------------------------------------------------- */

function StatsRow({ items }: { items: AdminShippingMethod[] }) {
  const total = items.length;
  const active = items.filter((m) => m.isActive).length;
  const free = items.filter((m) => m.isFreeMethod).length;

  const cells = [
    { label: "کل روش‌ها", value: total, icon: Truck },
    { label: "فعال", value: active, icon: Power },
    { label: "رایگان", value: free, icon: Gift },
  ] as const;

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {cells.map(({ label, value, icon: Icon }) => (
        <div
          key={label}
          className="rounded-2xl border border-border/70 bg-card/80 px-3 py-3 sm:px-4"
        >
          <div className="flex items-center gap-2 text-muted-foreground">
            <Icon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate text-[11px] sm:text-xs">{label}</span>
          </div>
          <p className="mt-1 text-xl font-bold tabular-nums tracking-tight sm:text-2xl">
            {value.toLocaleString("fa-IR")}
          </p>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Form dialog                                                                */
/* -------------------------------------------------------------------------- */

function MethodFormDialog({
  open,
  onOpenChange,
  initial,
  pending,
  hasExistingFree,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: AdminShippingMethod | null;
  pending: boolean;
  /** another method already marked free (excluding current edit) */
  hasExistingFree: boolean;
  onSubmit: (input: UpsertShippingMethodInput) => Promise<void> | void;
}) {
  const isEdit = Boolean(initial);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", isActive: true, isFreeMethod: false },
  });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      form.reset({
        name: initial.name,
        isActive: initial.isActive,
        isFreeMethod: initial.isFreeMethod,
      });
    } else {
      form.reset({ name: "", isActive: true, isFreeMethod: false });
    }
  }, [open, initial, form]);

  const isActive = useWatch({ control: form.control, name: "isActive" });
  const isFree = useWatch({ control: form.control, name: "isFreeMethod" });
  const freeConflict =
    isFree && hasExistingFree && !(isEdit && initial?.isFreeMethod);

  const submit = form.handleSubmit(async (values) => {
    if (freeConflict) return;
    await onSubmit({
      name: values.name.trim(),
      isActive: values.isActive,
      isFreeMethod: values.isFreeMethod,
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-3 sm:max-w-md" dir="rtl">
        <DialogHeader className="space-y-1 border-b border-border/60 p-3 text-right">
          <DialogTitle className="text-base sm:text-lg">
            {isEdit ? "ویرایش روش ارسال" : "روش ارسال جدید"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            نام روش را برای فروشنده‌ها مشخص کنید. فروشنده بعداً قیمت و زمان
            ارسال را برای هر استان تنظیم می‌کند.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3 p-3">
          <div className="space-y-1.5">
            <Label htmlFor="shipping-name">نام روش</Label>
            <Input
              id="shipping-name"
              autoFocus
              placeholder="مثلاً پست پیشتاز، تیپاکس، چاپار"
              className="h-11"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive" role="alert">
                {form.formState.errors.name.message}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                نام باید برای فروشنده و خریدار قابل فهم باشد.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-3">
              <div className="min-w-0 space-y-0.5">
                <Label htmlFor="shipping-active" className="cursor-pointer">
                  فعال برای فروشنده‌ها
                </Label>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  در صورت غیرفعال بودن، فروشنده نمی‌تواند این روش را انتخاب کند.
                </p>
              </div>
              <Switch
                id="shipping-active"
                checked={isActive}
                onCheckedChange={(c) => form.setValue("isActive", c)}
                aria-label="فعال بودن روش ارسال"
              />
            </div>

            <div
              className={cn(
                "flex items-start justify-between gap-3 rounded-xl border p-3",
                freeConflict
                  ? "border-amber-500/40 bg-amber-500/5"
                  : "border-border/80 bg-muted/20",
              )}
            >
              <div className="min-w-0 space-y-0.5">
                <Label
                  htmlFor="shipping-free"
                  className="inline-flex cursor-pointer items-center gap-1.5"
                >
                  <Gift
                    className="size-3.5 text-muted-foreground"
                    aria-hidden
                  />
                  روش ارسال رایگان
                </Label>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  فقط یک روش رایگان در کل سیستم مجاز است.
                </p>
                {freeConflict ? (
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    یک روش رایگان از قبل وجود دارد. ابتدا آن را تغییر دهید.
                  </p>
                ) : null}
              </div>
              <Switch
                id="shipping-free"
                checked={isFree}
                onCheckedChange={(c) => form.setValue("isFreeMethod", c)}
                aria-label="روش ارسال رایگان"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 border-t border-border/60 p-3 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 sm:flex-none"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              className="h-10 flex-1 sm:flex-none"
              disabled={pending || freeConflict}
            >
              {pending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              {isEdit ? "ذخیره تغییرات" : "ایجاد روش"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Method card                                                                */
/* -------------------------------------------------------------------------- */

function MethodCard({
  method,
  busy,
  onEdit,
  onDelete,
}: {
  method: AdminShippingMethod;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const updated = formatRelativeFa(method.updatedAt || method.createdAt);

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-card transition-colors",
        method.isActive
          ? "border-border/70 hover:border-border"
          : "border-border/40 bg-muted/20",
      )}
    >
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl",
              method.isActive
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground",
            )}
            aria-hidden
          >
            {method.isFreeMethod ? (
              <Gift className="size-5" />
            ) : (
              <Package className="size-5" />
            )}
          </span>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate text-sm font-semibold leading-tight sm:text-base">
                {method.name}
              </h2>
              <Badge
                variant="outline"
                className={cn(
                  "h-5 px-1.5 text-[10px] font-medium",
                  method.isActive
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-zinc-500/25 bg-zinc-500/10 text-muted-foreground",
                )}
              >
                {method.isActive ? "فعال" : "غیرفعال"}
              </Badge>
              {method.isFreeMethod ? (
                <Badge
                  variant="secondary"
                  className="h-5 gap-1 px-1.5 text-[10px] font-medium"
                >
                  <Gift className="size-2.5" aria-hidden />
                  رایگان
                </Badge>
              ) : null}
            </div>
            {updated ? (
              <p className="text-[11px] text-muted-foreground">
                آخرین تغییر: {updated}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 ps-14 sm:ps-0">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9 flex-1 gap-1.5 sm:flex-none"
            disabled={busy}
            onClick={onEdit}
          >
            <Pencil className="size-3.5" aria-hidden />
            ویرایش
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-9 w-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={busy}
            onClick={onDelete}
            aria-label={`حذف ${method.name}`}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminShippingPage() {
  const listQ = useAdminShippingMethods();
  const createMut = useCreateShippingMethod();
  const updateMut = useUpdateShippingMethod();
  const deleteMut = useDeleteShippingMethod();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminShippingMethod | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminShippingMethod | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const allItems = useMemo(() => {
    return listQ.data ?? [];
  }, [listQ.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((m) => {
      if (statusFilter === "ACTIVE" && !m.isActive) return false;
      if (statusFilter === "INACTIVE" && m.isActive) return false;
      if (statusFilter === "FREE" && !m.isFreeMethod) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allItems, search, statusFilter]);

  const hasExistingFree = allItems.some(
    (m) => m.isFreeMethod && m.id !== editing?.id,
  );

  const formPending = createMut.isPending || updateMut.isPending;
  const anyBusy = formPending || deleteMut.isPending;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (m: AdminShippingMethod) => {
    setEditing(m);
    setFormOpen(true);
  };

  const handleSubmit = async (input: UpsertShippingMethodInput) => {
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, input });
    } else {
      await createMut.mutateAsync(input);
    }
    setFormOpen(false);
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteMut.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const hasFilters = statusFilter !== "ALL" || search.trim().length > 0;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Truck className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              روش‌های ارسال
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              روش‌های پایه پلتفرم را تعریف کنید تا فروشنده‌ها بتوانند هزینه و
              زمان تحویل را برای استان‌ها تنظیم کنند.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 shrink-0"
            onClick={() => void listQ.refetch()}
            disabled={listQ.isFetching}
            aria-label="بروزرسانی لیست"
          >
            <RefreshCw
              className={cn("size-4", listQ.isFetching && "animate-spin")}
            />
          </Button>
          <Button
            type="button"
            className="h-10 flex-1 gap-1.5 sm:flex-none"
            onClick={openCreate}
          >
            <Plus className="size-4" aria-hidden />
            روش جدید
          </Button>
        </div>
      </header>

      {/* Stats — only when we have data */}
      {!listQ.isLoading && !listQ.isError && allItems.length > 0 ? (
        <StatsRow items={allItems} />
      ) : null}

      {/* Filters */}
      {!listQ.isLoading && !listQ.isError && allItems.length > 0 ? (
        <div className="space-y-3">
          <div className="relative flex items-center gap-4">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جست‌وجوی نام روش…"
              className="h-11 ps-10"
              aria-label="جست‌وجوی روش ارسال"
            />
            {search ? (
              <button
                type="button"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                onClick={() => setSearch("")}
                aria-label="پاک کردن جست‌وجو"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div
            className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="فیلتر وضعیت"
          >
            {STATUS_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === chip.id}
                onClick={() => setStatusFilter(chip.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  statusFilter === chip.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/80 bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Body */}
      {listQ.isLoading ? (
        <div
          className="space-y-3"
          aria-busy="true"
          aria-label="در حال بارگذاری"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-22 w-full rounded-2xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت روش‌های ارسال ممکن نشد
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              {listQ.error instanceof Error
                ? listQ.error.message
                : "لطفاً دوباره تلاش کنید."}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void listQ.refetch()}
            >
              <RefreshCw className="me-1.5 size-3.5" aria-hidden />
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      ) : allItems.length === 0 ? (
        <Card className="border-dashed border-border/80">
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Truck className="size-7" aria-hidden />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold">هنوز روش ارسالی نیست</p>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                اولین روش پایه (مثل پست یا تیپاکس) را اضافه کنید تا فروشنده‌ها
                بتوانند ارسال را پیکربندی کنند.
              </p>
            </div>
            <Button type="button" onClick={openCreate} className="gap-1.5">
              <Plus className="size-4" aria-hidden />
              افزودن روش ارسال
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-sm text-muted-foreground">
              با این فیلتر نتیجه‌ای پیدا نشد.
            </p>
            {hasFilters ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
              >
                پاک کردن فیلترها
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2.5" aria-label="فهرست روش‌های ارسال">
          {filtered.map((m) => (
            <li key={m.id}>
              <MethodCard
                method={m}
                busy={anyBusy}
                onEdit={() => openEdit(m)}
                onDelete={() => setDeleteTarget(m)}
              />
            </li>
          ))}
        </ul>
      )}

      {/* Create / Edit */}
      <MethodFormDialog
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o);
          if (!o) setEditing(null);
        }}
        initial={editing}
        pending={formPending}
        hasExistingFree={hasExistingFree}
        onSubmit={handleSubmit}
      />

      {/* Delete confirm */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o && !deleteMut.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="p-4 sm:max-w-md">
          <AlertDialogHeader className="p-3 text-right">
            <AlertDialogTitle>حذف «{deleteTarget?.name}»؟</AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed">
              اگر فروشنده‌ای از این روش استفاده کرده باشد، ممکن است حذف رد شود.
              این عمل قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 p-3 sm:gap-2">
            <AlertDialogCancel disabled={deleteMut.isPending} className="h-10">
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                void handleDelete();
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              حذف روش
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
