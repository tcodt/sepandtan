/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ChevronLeft,
  ChevronRight,
  Globe2,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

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
  useAdminCountries,
  useCreateCountry,
  useDeleteCountry,
  useUpdateCountry,
} from "@/features/admin/countries/hooks/use-admin-countries";
import type {
  AdminCountry,
  AdminCountriesFilters,
  UpsertCountryInput,
} from "@/features/admin/countries/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Form schema                                                                */
/* -------------------------------------------------------------------------- */

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "نام حداقل ۲ کاراکتر باشد")
    .max(80, "نام بیش از حد طولانی است"),
  slug: z
    .string()
    .trim()
    .min(2, "اسلاگ حداقل ۲ کاراکتر باشد")
    .max(80)
    .regex(slugPattern, "فقط حروف انگلیسی کوچک، عدد و خط تیره"),
  flag: z
    .string()
    .trim()
    .url("آدرس معتبر وارد کنید")
    .optional()
    .or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\u0600-\u06FF\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/* -------------------------------------------------------------------------- */
/* Flag preview                                                               */
/* -------------------------------------------------------------------------- */

function FlagAvatar({
  src,
  //   name,
  size = "md",
}: {
  src: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const [broken, setBroken] = useState(false);
  const dim = size === "lg" ? "size-14" : size === "sm" ? "size-9" : "size-11";

  if (!src || broken) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary",
          dim,
        )}
        aria-hidden
      >
        <Globe2 className={size === "sm" ? "size-4" : "size-5"} />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={cn(
        "shrink-0 rounded-xl border border-border/50 object-cover bg-muted",
        dim,
      )}
      onError={() => setBroken(true)}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Form dialog                                                                */
/* -------------------------------------------------------------------------- */

function CountryFormDialog({
  open,
  onOpenChange,
  initial,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: AdminCountry | null;
  pending: boolean;
  onSubmit: (input: UpsertCountryInput) => Promise<void> | void;
}) {
  const isEdit = Boolean(initial);
  const nameId = useId();
  const slugId = useId();
  const flagId = useId();
  const [slugTouched, setSlugTouched] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", slug: "", flag: "" },
  });

  useEffect(() => {
    if (!open) return;
    setSlugTouched(false);
    if (initial) {
      form.reset({
        name: initial.name,
        slug: initial.slug,
        flag: initial.flag ?? "",
      });
    } else {
      form.reset({ name: "", slug: "", flag: "" });
    }
  }, [open, initial, form]);

  const nameValue = useWatch({
    control: form.control,
    name: "name",
    defaultValue: "",
  });
  const flagValue = useWatch({
    control: form.control,
    name: "flag",
    defaultValue: "",
  });

  useEffect(() => {
    if (isEdit || slugTouched) return;
    const auto = slugify(nameValue);
    if (auto) form.setValue("slug", auto, { shouldValidate: false });
  }, [nameValue, isEdit, slugTouched, form]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit({
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      flag: values.flag?.trim() || null,
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-4 sm:max-w-md" dir="rtl">
        <DialogHeader className="space-y-1 border-b border-border/60 pb-3 text-right p-4">
          <DialogTitle className="text-base sm:text-lg">
            {isEdit ? "ویرایش کشور" : "افزودن کشور"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            کشور در کاتالوگ محصولات و فیلترها نمایش داده می‌شود.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 pt-4">
          <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3">
            <FlagAvatar
              src={flagValue?.trim() || null}
              name={nameValue || "کشور"}
              size="lg"
            />
            <div className="min-w-0 text-xs text-muted-foreground leading-relaxed">
              پیش‌نمایش پرچم. اگر آدرس نامعتبر باشد، آیکون پیش‌فرض نشان داده
              می‌شود.
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={nameId}>نام کشور</Label>
            <Input
              id={nameId}
              autoFocus
              className="h-11"
              placeholder="مثلاً ایران"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive" role="alert">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={slugId}>اسلاگ</Label>
            <Input
              id={slugId}
              className="h-11 font-mono text-sm lowercase"
              placeholder="iran"
              dir="ltr"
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
                یکتا، انگلیسی کوچک — برای URL و فیلتر
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={flagId}>آدرس تصویر پرچم (اختیاری)</Label>
            <Input
              id={flagId}
              className="h-11 font-mono text-xs"
              placeholder="https://…"
              dir="ltr"
              {...form.register("flag")}
            />
            {form.formState.errors.flag ? (
              <p className="text-xs text-destructive" role="alert">
                {form.formState.errors.flag.message}
              </p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 border-t border-border/60 pt-4">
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
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              {isEdit ? "ذخیره" : "افزودن"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

function CountryCard({
  country,
  busy,
  onEdit,
  onDelete,
}: {
  country: AdminCountry;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="rounded-2xl border border-border/70 bg-card transition-colors hover:border-border">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <FlagAvatar src={country.flag} name={country.name} />
          <div className="min-w-0 space-y-1">
            <h2 className="truncate text-sm font-semibold sm:text-base">
              {country.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
              <span className="font-mono" dir="ltr">
                {country.slug}
              </span>
              <span className="text-border" aria-hidden>
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <Package className="size-3" aria-hidden />
                {country.productCount.toLocaleString("fa-IR")} محصول
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 ps-14 sm:ps-0">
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
            aria-label={`حذف ${country.name}`}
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

export default function AdminCountriesPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCountry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCountry | null>(null);

  const filters = useMemo<AdminCountriesFilters>(
    () => ({
      page,
      limit: 20,
      order: "asc",
      search: search || undefined,
    }),
    [page, search],
  );

  const listQ = useAdminCountries(filters);
  const createMut = useCreateCountry();
  const updateMut = useUpdateCountry();
  const deleteMut = useDeleteCountry();

  const items = listQ.data?.data ?? [];
  const pagination = listQ.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? items.length;

  useEffect(() => {
    setPage(1);
  }, [search]);

  const formPending = createMut.isPending || updateMut.isPending;
  const anyBusy = formPending || deleteMut.isPending;

  const handleSubmit = async (input: UpsertCountryInput) => {
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, input });
    } else {
      await createMut.mutateAsync(input);
    }
    setFormOpen(false);
    setEditing(null);
  };

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Globe2 className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              کشورها
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              مدیریت کشورهای سازنده محصولات برای فیلتر کاتالوگ و نمایش در
              فروشگاه.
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
            aria-label="بروزرسانی"
          >
            <RefreshCw
              className={cn("size-4", listQ.isFetching && "animate-spin")}
            />
          </Button>
          <Button
            type="button"
            className="h-10 flex-1 gap-1.5 sm:flex-none"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" aria-hidden />
            کشور جدید
          </Button>
        </div>
      </header>

      {!listQ.isLoading && !listQ.isError ? (
        <div className="relative">
          <Search
            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="جست‌وجوی نام یا اسلاگ…"
            className="h-11 ps-10"
            aria-label="جست‌وجوی کشور"
          />
          {searchInput ? (
            <button
              type="button"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => setSearchInput("")}
              aria-label="پاک کردن جست‌وجو"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      {!listQ.isLoading && !listQ.isError && total > 0 ? (
        <p className="text-xs text-muted-foreground">
          {total.toLocaleString("fa-IR")} کشور
          {search ? " · نتایج جست‌وجو" : ""}
        </p>
      ) : null}

      {listQ.isLoading ? (
        <div className="space-y-2.5" aria-busy="true">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-19 w-full rounded-2xl" />
          ))}
        </div>
      ) : listQ.isError ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              دریافت کشورها ممکن نشد
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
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
      ) : items.length === 0 ? (
        <Card className="border-dashed border-border/80">
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Globe2 className="size-7" aria-hidden />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                {search ? "نتیجه‌ای پیدا نشد" : "هنوز کشوری ثبت نشده"}
              </p>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                {search
                  ? "عبارت دیگری امتحان کنید یا فیلتر را پاک کنید."
                  : "اولین کشور را اضافه کنید تا در کاتالوگ قابل استفاده باشد."}
              </p>
            </div>
            {search ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearchInput("")}
              >
                پاک کردن جست‌وجو
              </Button>
            ) : (
              <Button
                type="button"
                className="gap-1.5"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden />
                افزودن کشور
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2.5" aria-label="فهرست کشورها">
          {items.map((c) => (
            <li key={c.id}>
              <CountryCard
                country={c}
                busy={anyBusy}
                onEdit={() => {
                  setEditing(c);
                  setFormOpen(true);
                }}
                onDelete={() => setDeleteTarget(c)}
              />
            </li>
          ))}
        </ul>
      )}

      {!listQ.isLoading && !listQ.isError && totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="صفحه قبل"
          >
            <ChevronRight className="size-4" />
          </Button>
          <span className="text-sm tabular-nums text-muted-foreground">
            {page.toLocaleString("fa-IR")} /{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="صفحه بعد"
          >
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      ) : null}

      <CountryFormDialog
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o);
          if (!o) setEditing(null);
        }}
        initial={editing}
        pending={formPending}
        onSubmit={handleSubmit}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o && !deleteMut.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="p-4 sm:max-w-md">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>حذف «{deleteTarget?.name}»؟</AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed">
              {deleteTarget && deleteTarget.productCount > 0
                ? `این کشور به ${deleteTarget.productCount.toLocaleString("fa-IR")} محصول متصل است؛ حذف ممکن است رد شود.`
                : "این عمل قابل بازگشت نیست."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={deleteMut.isPending} className="h-10">
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                void deleteMut
                  .mutateAsync(deleteTarget.id)
                  .then(() => setDeleteTarget(null));
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
