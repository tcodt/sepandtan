/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Dumbbell,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminMuscleGroups,
  useCreateMuscleGroup,
  useUpdateMuscleGroup,
  useDeleteMuscleGroup,
} from "@/features/admin/muscle-group/hooks/use-admin-muscle-group";
import type { MuscleGroupAdmin } from "@/features/admin/muscle-group/types";

const PAGE_SIZE = 20;

function toSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const formSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "حداقل ۲ کاراکتر")
    .max(80, "حداکثر ۸۰ کاراکتر"),
  slug: z
    .string()
    .trim()
    .min(2, "slug الزامی است")
    .max(80, "حداکثر ۸۰ کاراکتر")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "فقط حروف کوچک انگلیسی، عدد و خط تیره",
    ),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY_FORM: FormValues = { title: "", slug: "" };

const col = createDataTableColumnHelper<MuscleGroupAdmin>();

export default function AdminMuscleGroupPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<MuscleGroupAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MuscleGroupAdmin | null>(
    null,
  );
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const titleId = useId();
  const slugId = useId();

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      search: search || undefined,
    }),
    [page, pageSize, search],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminMuscleGroups(filters);
  const createMutation = useCreateMuscleGroup();
  const updateMutation = useUpdateMuscleGroup();
  const deleteMutation = useDeleteMuscleGroup();

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY_FORM,
  });

  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({ title: editing.title, slug: editing.slug });
      setSlugTouched(true);
    } else {
      form.reset(EMPTY_FORM);
      setSlugTouched(false);
    }
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: MuscleGroupAdmin) => {
    setEditing(item);
    setEditorOpen(true);
  }, []);

  const requestCloseEditor = useCallback(() => {
    if (saving) return;
    if (isDirty) {
      setConfirmClose(true);
      return;
    }
    setEditorOpen(false);
    setEditing(null);
  }, [saving, isDirty]);

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const title = e.target.value;
      form.setValue("title", title, {
        shouldDirty: true,
        shouldValidate: true,
      });
      if (!slugTouched) {
        form.setValue("slug", toSlug(title), {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    },
    [form, slugTouched],
  );

  const onSubmit = form.handleSubmit(async (values) => {
    const input = {
      title: values.title.trim(),
      slug: values.slug.trim(),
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
      // hooks toast
    }
  });

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor("title", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column as never} title="عنوان" />
          ),
          cell: (info) => (
            <span className="font-medium">{info.getValue()}</span>
          ),
        }),
        col.accessor("slug", {
          header: "اسلاگ",
          cell: (info) => (
            <span className="font-mono text-xs" dir="ltr">
              {info.getValue()}
            </span>
          ),
        }),
        col.display({
          id: "actions",
          header: () => <span className="sr-only">عملیات</span>,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex justify-end gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(item);
                  }}
                  aria-label={`ویرایش ${item.title}`}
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
                    setDeleteTarget(item);
                  }}
                  aria-label={`حذف ${item.title}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<MuscleGroupAdmin>[],
    [openEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Dumbbell className="size-5 text-primary" aria-hidden />
            گروه‌های عضلانی
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت گروه‌های عضله برای تمرین‌ها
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
            گروه جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت گروه‌ها ناموفق بود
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
          data={items}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="جستجوی عنوان یا اسلاگ…"
          server={{
            page,
            pageSize,
            total,
            onPageChange: setPage,
            onPageSizeChange: (size) => {
              setPageSize(size);
              setPage(1);
            },
          }}
          density="compact"
          emptyTitle={search ? "نتیجه‌ای پیدا نشد" : "گروهی ثبت نشده"}
          emptyDescription={
            search
              ? "عبارت جستجو را تغییر دهید."
              : "اولین گروه عضلانی را بسازید."
          }
          onRowClick={(row) => openEdit(row.original)}
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} مورد
            </span>
          }
        />
      )}

      <Dialog
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestCloseEditor();
          else setEditorOpen(true);
        }}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader className="p-3">
            <DialogTitle>
              {editing ? "ویرایش گروه عضلانی" : "گروه عضلانی جدید"}
            </DialogTitle>
            <DialogDescription>
              عنوان فارسی و اسلاگ لاتین را وارد کنید.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={titleId}>عنوان</Label>
              <Input
                id={titleId}
                className="h-10"
                {...form.register("title")}
                onChange={handleTitleChange}
              />
              {form.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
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

            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                disabled={saving}
                onClick={requestCloseEditor}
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
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف گروه عضلانی؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود. اگر به تمرینی وصل باشد ممکن
              است سرور خطا بدهد.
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
