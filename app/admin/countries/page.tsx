/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Admin Countries — GET /country/admin, POST/PUT/DELETE /country
 * AdminResponsiveSheet · ImageUploadField · DataTable · useWatch
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Globe2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminCountries,
  useCreateCountry,
  useUpdateCountry,
  useDeleteCountry,
} from "@/features/admin/countries/hooks/use-admin-countries";
import type { AdminCountry } from "@/features/admin/countries/types";

const PAGE_SIZE = 20;

function toSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const formSchema = z.object({
  name: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "اسلاگ الزامی است")
    .max(80)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "فقط حروف کوچک انگلیسی، عدد و خط تیره",
    ),
  flag: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = { name: "", slug: "", flag: "" };

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<AdminCountry>();

export default function AdminCountriesPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCountry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCountry | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const nameId = useId();
  const slugId = useId();

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "asc" as const,
      search: search || undefined,
    }),
    [page, pageSize, search],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminCountries(filters);
  const createMutation = useCreateCountry();
  const updateMutation = useUpdateCountry();
  const deleteMutation = useDeleteCountry();

  const countries = data?.data ?? [];
  const total = data?.pagination?.total ?? countries.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!editorOpen) return;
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
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: AdminCountry) => {
    setEditing(item);
    setEditorOpen(true);
  }, []);

  const requestClose = useCallback(() => {
    if (saving) return;
    if (isDirty) {
      setConfirmClose(true);
      return;
    }
    setEditorOpen(false);
    setEditing(null);
  }, [saving, isDirty]);

  const onNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    form.setValue("name", name, { shouldDirty: true, shouldValidate: true });
    if (!slugTouched) {
      form.setValue("slug", toSlug(name), {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input = {
      name: values.name.trim(),
      slug: values.slug.trim(),
      flag: values.flag?.trim() || null,
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, input });
      } else {
        await createMutation.mutateAsync(input);
      }
      setEditorOpen(false);
      setEditing(null);
    } catch {
      /* hooks toast */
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
                {c.flag ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.flag}
                    alt=""
                    className="size-9 shrink-0 rounded-lg border border-border/50 object-cover"
                  />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/40">
                    <Globe2 className="size-4 text-muted-foreground" />
                  </span>
                )}
                <div className="min-w-0 max-w-48">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p
                    className="truncate font-mono text-[11px] text-muted-foreground"
                    dir="ltr"
                  >
                    {c.slug}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "products",
          header: "محصول",
          cell: ({ row }) => (
            <Badge variant="secondary" className="text-[10px] tabular-nums">
              {fa(row.original.productCount ?? 0)}
            </Badge>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(item);
                  }}
                  aria-label={`ویرایش ${item.name}`}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(item);
                  }}
                  aria-label={`حذف ${item.name}`}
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
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Globe2 className="size-5 text-primary" aria-hidden />
            کشورها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت کشورهای فروشگاه و محصولات
          </p>
        </div>
        <div className="flex items-center gap-2">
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
          <Button type="button" className="h-10" onClick={openCreate}>
            <Plus className="me-1.5 size-4" />
            کشور جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت کشورها ناموفق بود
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
      ) : (
        <DataTable
          columns={columns}
          data={countries}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="جستجو نام یا اسلاگ…"
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} کشور
            </span>
          }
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
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش کشور" : "کشور جدید"}
        description="نام و اسلاگ الزامی است"
        desktopWidthClassName="sm:max-w-md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={saving}
              onClick={requestClose}
            >
              انصراف
            </Button>
            <Button
              type="button"
              className="h-11 w-full sm:w-auto"
              disabled={saving}
              onClick={() => void onSubmit()}
            >
              {saving ? <Loader2 className="me-2 size-4 animate-spin" /> : null}
              {editing ? "ذخیره" : "ایجاد"}
            </Button>
          </>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void onSubmit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor={nameId}>نام</Label>
            <Input
              id={nameId}
              className="h-11 rounded-xl"
              {...form.register("name")}
              onChange={onNameChange}
              disabled={saving}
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
              className="h-11 rounded-xl font-mono text-xs"
              dir="ltr"
              {...form.register("slug", {
                onChange: () => setSlugTouched(true),
              })}
              disabled={saving}
            />
            {form.formState.errors.slug ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.slug.message}
              </p>
            ) : null}
          </div>

          <Controller
            control={form.control}
            name="flag"
            render={({ field }) => (
              <ImageUploadField
                label="پرچم"
                value={field.value || null}
                onChange={(url) => field.onChange(url ?? "")}
                useCase="THUMBNAIL"
                alt={form.getValues("name") || "پرچم کشور"}
                disabled={saving}
              />
            )}
          />
        </form>
      </AdminResponsiveSheet>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف کشور؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.name}» حذف می‌شود. اگر محصولی به این کشور وصل باشد
              ممکن است سرور اجازه ندهد.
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
                if (!deleteTarget) return;
                deleteMutation.mutate(deleteTarget.id, {
                  onSettled: () => setDeleteTarget(null),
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
                setEditorOpen(false);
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
