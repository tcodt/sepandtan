/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Admin Categories · GET /categories/admin, POST/PUT/DELETE /categories
 * Sheet · ImageUploadField · dynamic slug · Shadcn Select · AlertDialog
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  FolderTree,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const NONE_PARENT = "__none__";

const formSchema = z.object({
  name: z.string().trim().min(2, "نام حداقل ۲ کاراکتر").max(120),
  slug: z.string().trim().min(2, "اسلاگ الزامی است").max(160),
  parentId: z.string().optional().or(z.literal("")),
  sortOrder: z.number().int().min(0).max(9999),
  isActive: z.boolean(),
  metaTitle: z.string().max(200).optional().or(z.literal("")),
  metaDescription: z.string().max(500).optional().or(z.literal("")),
  icon: z.string().max(80).optional().or(z.literal("")),
  image: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = {
  name: "",
  slug: "",
  parentId: "",
  sortOrder: 0,
  isActive: true,
  metaTitle: "",
  metaDescription: "",
  icon: "",
  image: "",
};

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<CategoryAdmin>();

export default function AdminCategoriesPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryAdmin | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const nameId = useId();
  const slugId = useId();

  const filters = useMemo(
    () => ({ page, limit: pageSize, order: "desc" as const }),
    [page, pageSize],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useCategoriesAdmin(filters);
  const { data: selector = [] } = useCategorySelector(false);
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const categories = data?.categories ?? [];
  const total = data?.pagination?.total ?? categories.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const isActive = useWatch({ control: form.control, name: "isActive" });
  const parentId = useWatch({ control: form.control, name: "parentId" });
  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        name: editing.name,
        slug: editing.slug,
        parentId: editing.parentId ?? "",
        sortOrder: editing.sortOrder ?? 0,
        isActive: editing.isActive !== false,
        metaTitle: editing.metaTitle ?? "",
        metaDescription: editing.metaDescription ?? "",
        icon: editing.icon ?? "",
        image: editing.image ?? "",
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

  const openEdit = useCallback((item: CategoryAdmin) => {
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

  const onNameChange = useCallback(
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
      icon: values.icon?.trim() || undefined,
      image: values.image?.trim() || undefined,
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      setEditorOpen(false);
      setEditing(null);
    } catch {
      // hooks toast
    }
  });

  const parentOptions = useMemo(
    () => selector.filter((c) => !editing || c.id !== editing.id),
    [selector, editing],
  );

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
              <div className="flex items-center gap-2.5">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image}
                    alt=""
                    className="size-9 shrink-0 rounded-lg border border-border/50 object-cover"
                  />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/40">
                    <FolderTree className="size-4 text-muted-foreground" />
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
          id: "parent",
          header: "والد",
          cell: ({ row }) => {
            const pid = row.original.parentId;
            if (!pid) {
              return (
                <span className="text-xs text-muted-foreground">ریشه</span>
              );
            }
            const parent = selector.find((s) => s.id === pid);
            return <span className="text-xs">{parent?.name ?? "-"}</span>;
          },
        }),
        col.display({
          id: "sort",
          header: "ترتیب",
          cell: ({ row }) => (
            <span className="text-xs tabular-nums">
              {fa(row.original.sortOrder ?? 0)}
            </span>
          ),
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
          id: "active",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge
              variant="outline"
              className={cn(
                "text-[10px]",
                row.original.isActive !== false
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-muted-foreground/30 text-muted-foreground",
              )}
            >
              {row.original.isActive !== false ? "فعال" : "غیرفعال"}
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
      ]) as AppColumnDef<CategoryAdmin>[],
    [openEdit, selector],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <FolderTree className="size-5 text-primary" aria-hidden />
            دسته‌بندی‌ها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            ساختار درختی دسته‌ها برای فروشگاه و کاتالوگ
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
          onRowClick={(row) => openEdit(row.original)}
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} دسته
            </span>
          }
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش دسته" : "دسته جدید"}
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

          <div className="space-y-1.5">
            <Label>دسته والد</Label>
            <Select
              value={parentId?.trim() ? parentId : NONE_PARENT}
              onValueChange={(v) =>
                form.setValue("parentId", v === NONE_PARENT ? "" : v, {
                  shouldDirty: true,
                })
              }
              disabled={saving}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue placeholder="بدون والد (ریشه)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_PARENT}>بدون والد (ریشه)</SelectItem>
                {parentOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                {...form.register("sortOrder", { valueAsNumber: true })}
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label>آیکون (اختیاری)</Label>
              <Input
                className="h-11 rounded-xl"
                placeholder="مثلا shirt"
                {...form.register("icon")}
                disabled={saving}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>عنوان متا</Label>
            <Input
              className="h-11 rounded-xl"
              {...form.register("metaTitle")}
              disabled={saving}
            />
          </div>

          <div className="space-y-1.5">
            <Label>توضیح متا</Label>
            <Textarea
              rows={2}
              className="resize-none rounded-xl"
              {...form.register("metaDescription")}
              disabled={saving}
            />
          </div>

          <Controller
            control={form.control}
            name="image"
            render={({ field }) => (
              <ImageUploadField
                label="تصویر دسته"
                value={field.value || null}
                onChange={(url) => field.onChange(url ?? "")}
                useCase="THUMBNAIL"
                alt={form.getValues("name") || "دسته"}
                disabled={saving}
              />
            )}
          />

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/50 px-3 py-2">
            <Label htmlFor="cat-active">فعال</Label>
            <Switch
              id="cat-active"
              checked={Boolean(isActive)}
              onCheckedChange={(v) =>
                form.setValue("isActive", v, { shouldDirty: true })
              }
              disabled={saving}
            />
          </div>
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
            <AlertDialogTitle>حذف دسته؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.name}» حذف می‌شود. اگر زیرمجموعه یا محصول داشته
              باشد ممکن است سرور اجازه ندهد.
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
