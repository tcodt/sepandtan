/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  FolderTree,
  AlertTriangle,
} from "lucide-react";

import {
  useCategoriesAdmin,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  useCategorySelector,
} from "@/features/catalog/categories/hooks";
import type { CategoryAdmin } from "@/features/catalog/types";
import { toSlug } from "@/features/catalog/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 20;

const formSchema = z.object({
  name: z.string().min(2, "نام حداقل ۲ کاراکتر"),
  slug: z
    .string()
    .min(2, "اسلاگ لازم است")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "فقط حروف کوچک انگلیسی، عدد و خط تیره",
    ),
  parentId: z.string().optional(),
  sortOrder: z.number().int().min(0).max(9999),
  isActive: z.boolean(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY_DEFAULTS: FormValues = {
  name: "",
  slug: "",
  parentId: "",
  sortOrder: 0,
  isActive: true,
  metaTitle: "",
  metaDescription: "",
};

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<CategoryAdmin>();

export default function AdminCategoriesPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryAdmin | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CategoryAdmin | null>(
    null,
  );
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const nameId = useId();
  const slugId = useId();
  const sortId = useId();
  const metaTitleId = useId();
  const metaDescId = useId();

  const filters = useMemo(
    () => ({ page, limit: pageSize, order: "desc" as const }),
    [page, pageSize],
  );

  const { data, isLoading, isError, isFetching, error, refetch } =
    useCategoriesAdmin(filters);
  const { data: selector = [] } = useCategorySelector(false);

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const categories = data?.categories ?? [];
  const total = data?.pagination.total ?? 0;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY_DEFAULTS,
  });

  const watchedParentId = useWatch({ control: form.control, name: "parentId" });
  const watchedIsActive = useWatch({ control: form.control, name: "isActive" });
  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!dialogOpen) return;
    if (editing) {
      form.reset({
        name: editing.name,
        slug: editing.slug,
        parentId: editing.parentId ?? "",
        sortOrder: editing.sortOrder ?? 0,
        isActive: editing.isActive,
        metaTitle: editing.metaTitle ?? "",
        metaDescription: editing.metaDescription ?? "",
      });
      setSlugTouched(true);
    } else {
      form.reset(EMPTY_DEFAULTS);
      setSlugTouched(false);
    }
  }, [dialogOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((cat: CategoryAdmin) => {
    setEditing(cat);
    setDialogOpen(true);
  }, []);

  const requestClose = useCallback(() => {
    if (saving) return;
    if (isDirty) {
      setConfirmClose(true);
      return;
    }
    setDialogOpen(false);
    setEditing(null);
  }, [saving, isDirty]);

  const handleNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const name = e.target.value;
      form.setValue("name", name, { shouldDirty: true, shouldValidate: true });
      if (!slugTouched) {
        form.setValue("slug", toSlug(name), {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    },
    [form, slugTouched],
  );

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      slug: values.slug.trim(),
      parentId: values.parentId?.trim() || null,
      sortOrder: values.sortOrder,
      isActive: values.isActive,
      metaTitle: values.metaTitle?.trim() || undefined,
      metaDescription: values.metaDescription?.trim() || undefined,
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      setDialogOpen(false);
      setEditing(null);
    } catch {
      // hooks toast
    }
  });

  const parentOptions = useMemo(() => {
    return selector.filter((c) => !editing || c.id !== editing.id);
  }, [selector, editing]);

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "category",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="دسته" />
          ),
          cell: ({ row }) => {
            const c = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <p className="truncate text-sm font-medium">{c.name}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {c.slug}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "parent",
          header: "والد",
          cell: ({ row }) => {
            const pid = row.original.parentId;
            if (!pid)
              return (
                <span className="text-xs text-muted-foreground">ریشه</span>
              );
            const parent = selector.find((s) => s.id === pid);
            return <span className="text-xs">{parent?.name ?? "—"}</span>;
          },
        }),
        col.accessor("sortOrder", {
          header: "ترتیب",
          cell: (info) => (
            <span className="tabular-nums text-xs">
              {fa(info.getValue() ?? 0)}
            </span>
          ),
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
          id: "active",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge
              variant="outline"
              className={cn(
                "text-[10px]",
                row.original.isActive
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-zinc-500/20 bg-zinc-500/10 text-zinc-500",
              )}
            >
              {row.original.isActive ? "فعال" : "غیرفعال"}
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
                    setPendingDelete(c);
                  }}
                  aria-label={`حذف ${c.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<CategoryAdmin>[],
    [openEdit, selector],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <FolderTree className="size-5 text-primary" aria-hidden />
            دسته‌بندی‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            ساختار درختی کاتالوگ فروشگاه
          </p>
        </div>
        <div className="flex gap-2">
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
            <Plus className="me-2 size-4" />
            دسته جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت دسته‌ها ناموفق بود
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
      ) : (
        <DataTable
          columns={columns}
          data={categories}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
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
          emptyTitle="دسته‌ای ثبت نشده"
          emptyDescription="اولین دسته را برای ساختار فروشگاه بسازید."
          onRowClick={(row) => openEdit(row.original)}
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} دسته
            </span>
          }
        />
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
          else setDialogOpen(true);
        }}
      >
        <DialogContent dir="rtl" className="max-w-md sm:max-w-lg">
          <DialogHeader className="p-3">
            <DialogTitle>{editing ? "ویرایش دسته" : "دسته جدید"}</DialogTitle>
            <DialogDescription>
              نام، اسلاگ و والد اختیاری را تنظیم کنید.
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
              <Label>دسته والد</Label>
              <Select
                value={watchedParentId || "__none__"}
                onValueChange={(v) =>
                  form.setValue("parentId", v === "__none__" ? "" : v, {
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="بدون والد (ریشه)" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value="__none__">بدون والد (ریشه)</SelectItem>
                  {parentOptions.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor={sortId}>ترتیب</Label>
                <Input
                  id={sortId}
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("sortOrder", { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-end justify-between gap-2 pb-1">
                <Label htmlFor="cat-active">فعال</Label>
                <Switch
                  id="cat-active"
                  checked={Boolean(watchedIsActive)}
                  onCheckedChange={(v) =>
                    form.setValue("isActive", v, { shouldDirty: true })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={metaTitleId}>عنوان متا</Label>
              <Input
                id={metaTitleId}
                className="h-10"
                {...form.register("metaTitle")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={metaDescId}>توضیحات متا</Label>
              <Textarea
                id={metaDescId}
                rows={2}
                className="resize-none"
                {...form.register("metaDescription")}
              />
            </div>

            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                disabled={saving}
                onClick={requestClose}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                className="w-full sm:w-auto"
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : null}
                {editing ? "ذخیره" : "ایجاد"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف دسته؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{pendingDelete?.name}» حذف می‌شود. اگر زیردسته یا محصول داشته
              باشد ممکن است سرور خطا بدهد.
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
                if (!pendingDelete) return;
                deleteMutation.mutate(pendingDelete.id, {
                  onSettled: () => setPendingDelete(null),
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
                setDialogOpen(false);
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
