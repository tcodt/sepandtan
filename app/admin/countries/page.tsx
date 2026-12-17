/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Globe2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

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
    .optional()
    .refine(
      (v) => !v || /^https?:\/\/.+/.test(v),
      "آدرس باید با http:// یا https:// شروع شود",
    ),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = { name: "", slug: "", flag: "" };

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\u0600-\u06FF\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function FlagThumb({ flag, name }: { flag: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!flag || failed) {
    return (
      <div className="flex size-9 items-center justify-center rounded-lg border border-border/70 bg-muted/40">
        <Globe2 className="size-4 text-muted-foreground" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={flag}
      alt={name}
      className="size-9 rounded-lg border border-border/70 object-cover"
      onError={() => setFailed(true)}
    />
  );
}

const col = createDataTableColumnHelper<AdminCountry>();

export default function AdminCountriesPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCountry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCountry | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const nameId = useId();
  const slugId = useId();
  const flagId = useId();

  const filters: AdminCountriesFilters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "asc",
      search: search || undefined,
    }),
    [page, pageSize, search],
  );

  const listQ = useAdminCountries(filters);
  const createMut = useCreateCountry();
  const updateMut = useUpdateCountry();
  const deleteMut = useDeleteCountry();

  const items = listQ.data?.data ?? [];
  const total = listQ.data?.pagination.total ?? items.length;
  const formPending = createMut.isPending || updateMut.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const flagValue = useWatch({ control: form.control, name: "flag" });
  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!formOpen) return;
    if (editing) {
      form.reset({
        name: editing.name,
        slug: editing.slug,
        flag: editing.flag ?? "",
      });
      setSlugTouched(true);
    } else {
      form.reset(EMPTY);
      setSlugTouched(false);
    }
  }, [formOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((c: AdminCountry) => {
    setEditing(c);
    setFormOpen(true);
  }, []);

  const requestClose = useCallback(() => {
    if (formPending) return;
    if (isDirty) {
      setConfirmClose(true);
      return;
    }
    setFormOpen(false);
    setEditing(null);
  }, [formPending, isDirty]);

  const handleNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const name = e.target.value;
      form.setValue("name", name, { shouldDirty: true, shouldValidate: true });
      if (!slugTouched) {
        form.setValue("slug", slugify(name), {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    },
    [form, slugTouched],
  );

  const onSubmit = form.handleSubmit(async (values) => {
    const input: UpsertCountryInput = {
      name: values.name.trim(),
      slug: values.slug.trim(),
      flag: values.flag?.trim() || null,
    };
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, input });
      } else {
        await createMut.mutateAsync(input);
      }
      setFormOpen(false);
      setEditing(null);
    } catch {
      // hooks toast
    }
  });

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "country",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="کشور" />
          ),
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="flex items-center gap-2.5">
                <FlagThumb flag={c.flag} name={c.name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {c.slug}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.accessor("productCount", {
          header: "محصول",
          cell: (info) => (
            <Badge variant="secondary" className="text-[10px] tabular-nums">
              {fa(info.getValue() ?? 0)}
            </Badge>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="flex justify-end gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(c);
                  }}
                  aria-label={`ویرایش ${c.name}`}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(c);
                  }}
                  aria-label={`حذف ${c.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminCountry>[],
    [openEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Globe2 className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">کشورها</h1>
            <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm">
              کشورهای سازنده محصولات برای فیلتر کاتالوگ
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10"
            onClick={() => void listQ.refetch()}
            disabled={listQ.isFetching}
            aria-label="به‌روزرسانی"
          >
            {listQ.isFetching ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
          </Button>
          <Button type="button" className="h-10" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            کشور جدید
          </Button>
        </div>
      </header>

      {listQ.isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت کشورها ناموفق بود
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {listQ.error instanceof Error
              ? listQ.error.message
              : "خطای ناشناخته"}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void listQ.refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={items}
          getRowId={(r) => r.id}
          isLoading={listQ.isLoading}
          isFetching={listQ.isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="جستجوی نام کشور…"
          server={{
            page,
            pageSize,
            total,
            onPageChange: setPage,
            onPageSizeChange: (s) => {
              setPageSize(s);
              setPage(1);
            },
          }}
          density="compact"
          emptyTitle="کشوری ثبت نشده"
          onRowClick={(row) => openEdit(row.original)}
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} کشور
            </span>
          }
        />
      )}

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
          else setFormOpen(true);
        }}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader className="p-3">
            <DialogTitle>{editing ? "ویرایش کشور" : "کشور جدید"}</DialogTitle>
            <DialogDescription>
              نام، اسلاگ و آدرس اختیاری پرچم را وارد کنید.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>نام</Label>
              <Input
                id={nameId}
                className="h-10"
                {...form.register("name")}
                onChange={handleNameChange}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={slugId}>اسلاگ</Label>
              <Input
                id={slugId}
                className="h-10 font-mono text-xs"
                dir="ltr"
                {...form.register("slug", {
                  onChange: () => setSlugTouched(true),
                })}
              />
              {form.formState.errors.slug ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.slug.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={flagId}>آدرس پرچم</Label>
              <Input
                id={flagId}
                className="h-10 font-mono text-xs"
                dir="ltr"
                placeholder="https://…"
                {...form.register("flag")}
              />
              {form.formState.errors.flag ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.flag.message}
                </p>
              ) : null}
              {flagValue?.trim() ? (
                <div className="mt-2 flex items-center gap-2">
                  <FlagThumb flag={flagValue.trim()} name="preview" />
                  <span className="text-[11px] text-muted-foreground">
                    پیش‌نمایش
                  </span>
                </div>
              ) : null}
            </div>

            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                disabled={formPending}
                onClick={requestClose}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                className="w-full sm:w-auto"
                disabled={formPending}
              >
                {formPending ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : null}
                {editing ? "ذخیره" : "ایجاد"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف کشور؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.name}» حذف می‌شود. اگر محصولی به آن وصل باشد ممکن
              است سرور خطا بدهد.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel disabled={deleteMut.isPending}>
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                deleteMut.mutate(deleteTarget.id, {
                  onSettled: () => setDeleteTarget(null),
                });
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : (
                <Trash2 className="me-2 size-4" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>بستن بدون ذخیره؟</AlertDialogTitle>
            <AlertDialogDescription>
              تغییرات ذخیره نشده‌اند. اگر ببندید، این تغییرات از دست می‌روند.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                setConfirmClose(false);
                setFormOpen(false);
                setEditing(null);
              }}
            >
              بستن بدون ذخیره
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
