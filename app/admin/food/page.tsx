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
  Apple,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { cn } from "@/lib/utils";
import {
  useAdminFoods,
  useCreateFood,
  useUpdateFood,
  useDeleteFood,
} from "@/features/admin/food/hooks/use-admin-food";
import type { FoodAdmin } from "@/features/admin/food/types";
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 30;

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "حداقل ۲ کاراکتر")
    .max(120, "حداکثر ۱۲۰ کاراکتر"),
  caloriesPer100g: z.number().positive("کالری باید بزرگ‌تر از صفر باشد"),
  proteinPer100g: z.number().min(0).default(0),
  carbsPer100g: z.number().min(0).default(0),
  fatPer100g: z.number().min(0).default(0),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;
type FormInput = z.input<typeof formSchema>;

const EMPTY: FormValues = {
  name: "",
  caloriesPer100g: 0,
  proteinPer100g: 0,
  carbsPer100g: 0,
  fatPer100g: 0,
  isActive: true,
};

function fa(n: number) {
  return n.toLocaleString("fa-IR", { maximumFractionDigits: 1 });
}

const col = createDataTableColumnHelper<FoodAdmin>();

export default function AdminFoodPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<FoodAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FoodAdmin | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  const nameId = useId();
  const calId = useId();
  const proId = useId();
  const carbId = useId();
  const fatId = useId();

  const filters = useMemo(
    () => ({ search: search || undefined, page, limit: pageSize }),
    [search, page, pageSize],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminFoods(filters);
  const createMutation = useCreateFood();
  const updateMutation = useUpdateFood();
  const deleteMutation = useDeleteFood();

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const isActive = useWatch({ control: form.control, name: "isActive" });
  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        name: editing.name,
        caloriesPer100g: editing.caloriesPer100g,
        proteinPer100g: editing.proteinPer100g,
        carbsPer100g: editing.carbsPer100g,
        fatPer100g: editing.fatPer100g,
        isActive: editing.isActive,
      });
    } else {
      form.reset(EMPTY);
    }
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: FoodAdmin) => {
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

  const onSubmit = form.handleSubmit(async (values) => {
    const input = {
      name: values.name.trim(),
      caloriesPer100g: values.caloriesPer100g,
      proteinPer100g: values.proteinPer100g,
      carbsPer100g: values.carbsPer100g,
      fatPer100g: values.fatPer100g,
      isActive: values.isActive,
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
        col.accessor("name", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column as never} title="غذا" />
          ),
          cell: (info) => (
            <span className="font-medium">{info.getValue()}</span>
          ),
        }),
        col.accessor("caloriesPer100g", {
          header: "کالری",
          cell: (info) => (
            <span className="tabular-nums text-xs">{fa(info.getValue())}</span>
          ),
        }),
        col.accessor("proteinPer100g", {
          header: "پروتئین",
          cell: (info) => (
            <span className="tabular-nums text-xs text-muted-foreground">
              {fa(info.getValue())}
            </span>
          ),
        }),
        col.accessor("carbsPer100g", {
          header: "کربو",
          cell: (info) => (
            <span className="tabular-nums text-xs text-muted-foreground">
              {fa(info.getValue())}
            </span>
          ),
        }),
        col.accessor("fatPer100g", {
          header: "چربی",
          cell: (info) => (
            <span className="tabular-nums text-xs text-muted-foreground">
              {fa(info.getValue())}
            </span>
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
                  aria-label={`ویرایش ${item.name}`}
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
                  aria-label={`حذف ${item.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<FoodAdmin>[],
    [openEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Apple className="size-5 text-primary" aria-hidden />
            مواد غذایی
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            بانک غذایی برنامه‌های تغذیه (در هر ۱۰۰ گرم)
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
            غذای جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت مواد غذایی ناموفق بود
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
          searchPlaceholder="جستجوی نام غذا…"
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
          pageSizeOptions={[10, 30, 50, 100]}
          density="compact"
          emptyTitle="غذایی ثبت نشده"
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
          if (!open) requestClose();
          else setEditorOpen(true);
        }}
      >
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader className="p-3">
            <DialogTitle>{editing ? "ویرایش غذا" : "غذای جدید"}</DialogTitle>
            <DialogDescription>
              مقادیر در هر ۱۰۰ گرم وارد شود.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>نام</Label>
              <Input id={nameId} className="h-10" {...form.register("name")} />
              {form.formState.errors.name ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor={calId}>کالری</Label>
                <Input
                  id={calId}
                  type="number"
                  step="any"
                  className="h-10"
                  dir="ltr"
                  {...form.register("caloriesPer100g", { valueAsNumber: true })}
                />
                {form.formState.errors.caloriesPer100g ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.caloriesPer100g.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={proId}>پروتئین (g)</Label>
                <Input
                  id={proId}
                  type="number"
                  step="any"
                  className="h-10"
                  dir="ltr"
                  {...form.register("proteinPer100g", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={carbId}>کربوهیدرات (g)</Label>
                <Input
                  id={carbId}
                  type="number"
                  step="any"
                  className="h-10"
                  dir="ltr"
                  {...form.register("carbsPer100g", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={fatId}>چربی (g)</Label>
                <Input
                  id={fatId}
                  type="number"
                  step="any"
                  className="h-10"
                  dir="ltr"
                  {...form.register("fatPer100g", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="food-active">فعال</Label>
              <Switch
                id="food-active"
                checked={Boolean(isActive)}
                onCheckedChange={(v) =>
                  form.setValue("isActive", v, { shouldDirty: true })
                }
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
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف غذا؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.name}» حذف می‌شود. اگر در برنامه تغذیه استفاده شده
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
