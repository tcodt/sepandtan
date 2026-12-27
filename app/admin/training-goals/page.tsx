"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  ImageIcon,
} from "lucide-react";

import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  useAdminTrainingGoals,
  useCreateTrainingGoal,
  useDeleteTrainingGoal,
  useUpdateTrainingGoal,
} from "@/features/admin/training-goals/hooks/use-admin-training-goals";
import type { TrainingGoalAdmin } from "@/features/admin/training-goals/types";

const PAGE_SIZE = 20;

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const formSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "حداقل ۲ کاراکتر")
    .max(80, "حداکثر ۸۰ کاراکتر"),
  description: z.string().max(2000, "حداکثر ۲۰۰۰ کاراکتر").optional(),
  logo: z.string().trim().optional(),
  sortOrder: z.number().min(0, "حداقل ۰").max(9999, "حداکثر ۹۹۹۹"),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY_FORM: FormValues = {
  title: "",
  description: "",
  logo: "",
  sortOrder: 0,
};

function GoalThumb({
  logo,
  title,
}: {
  logo: string | null | undefined;
  title: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!logo || failed) {
    return <ImageIcon className="size-4 text-muted-foreground" aria-hidden />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo}
      alt={title}
      className="size-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

const col = createDataTableColumnHelper<TrainingGoalAdmin>();

export default function AdminTrainingGoalsPage() {
  const titleId = useId();
  const sortId = useId();
  const descId = useId();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<TrainingGoalAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainingGoalAdmin | null>(
    null,
  );
  const [confirmClose, setConfirmClose] = useState(false);

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "asc" as const,
      search: search || undefined,
    }),
    [page, pageSize, search],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminTrainingGoals(filters);
  const createMutation = useCreateTrainingGoal();
  const updateMutation = useUpdateTrainingGoal();
  const deleteMutation = useDeleteTrainingGoal();

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY_FORM,
  });

  const logoValue = useWatch({ control: form.control, name: "logo" });
  const pending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        title: editing.title,
        description: editing.description ?? "",
        logo: editing.logo ?? "",
        sortOrder: editing.sortOrder ?? 0,
      });
    } else {
      form.reset(EMPTY_FORM);
    }
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: TrainingGoalAdmin) => {
    setEditing(item);
    setEditorOpen(true);
  }, []);

  const requestCloseEditor = useCallback(() => {
    if (form.formState.isDirty && !pending) {
      setConfirmClose(true);
      return;
    }
    setEditorOpen(false);
    setEditing(null);
  }, [form.formState.isDirty, pending]);

  const onSubmit = form.handleSubmit(async (values) => {
    const input = {
      title: values.title.trim(),
      description: values.description?.trim() || undefined,
      logo: values.logo?.trim() || undefined,
      sortOrder: values.sortOrder,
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
          id: "goal",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="هدف" />
          ),
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted/40">
                  <GoalThumb logo={item.logo} title={item.title} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  {item.description ? (
                    <p className="line-clamp-1 text-[11px] text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        col.accessor("sortOrder", {
          header: "ترتیب",
          cell: (info) => (
            <Badge variant="secondary" className="tabular-nums text-[10px]">
              {fa(info.getValue() ?? 0)}
            </Badge>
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
      ]) as AppColumnDef<TrainingGoalAdmin>[],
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
            <Target className="size-5 text-primary" aria-hidden />
            اهداف تمرینی
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت اهداف کاتالوگ (عنوان، لوگو، ترتیب نمایش)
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
            هدف جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت اهداف ناموفق بود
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
          searchPlaceholder="جستجوی عنوان…"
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
          emptyTitle={search ? "نتیجه‌ای پیدا نشد" : "هدفی ثبت نشده"}
          emptyDescription={
            search
              ? "عبارت جستجو را تغییر دهید."
              : "اولین هدف تمرینی را تعریف کنید."
          }
          onRowClick={(row) => openEdit(row.original)}
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} مورد
            </span>
          }
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestCloseEditor();
          else setEditorOpen(true);
        }}
        title={editing ? "ویرایش هدف تمرینی" : "هدف تمرینی جدید"}
        description="عنوان، ترتیب نمایش و لوگوی اختیاری را تنظیم کنید."
        desktopWidthClassName="sm:max-w-md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={pending}
              onClick={requestCloseEditor}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              form="training-goal-form"
              className="h-11 w-full sm:w-auto"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              {editing ? "ذخیره" : "ایجاد"}
            </Button>
          </>
        }
      >
        <form id="training-goal-form" onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={titleId}>عنوان</Label>
            <Input id={titleId} className="h-11" {...form.register("title")} />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={descId}>توضیحات</Label>
            <Textarea
              id={descId}
              rows={3}
              maxLength={2000}
              className="resize-none"
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label>لوگو</Label>
            <ImageUploadField
              value={logoValue || null}
              onChange={(url) =>
                form.setValue("logo", url ?? "", {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              useCase="THUMBNAIL"
              label="آپلود لوگو"
              hint="اختیاری · حداکثر ۱۰ مگابایت"
              disabled={pending}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={sortId}>ترتیب نمایش</Label>
            <Input
              id={sortId}
              type="number"
              inputMode="numeric"
              className="h-11"
              dir="ltr"
              {...form.register("sortOrder", { valueAsNumber: true })}
            />
            {form.formState.errors.sortOrder ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.sortOrder.message}
              </p>
            ) : null}
          </div>
        </form>
      </AdminResponsiveSheet>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف هدف تمرینی؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود. اگر به برنامه یا کاربر وصل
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
