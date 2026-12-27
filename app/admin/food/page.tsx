"use client";

/**
 * Admin Food — GET/POST /admin/food, PUT/DELETE /admin/food/{id}
 * Sheet · DataTable · useWatch · AlertDialog · server name/isActive filters
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Apple,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminFoods,
  useCreateFood,
  useUpdateFood,
  useDeleteFood,
} from "@/features/admin/food/hooks/use-admin-food";
import type { FoodAdmin } from "@/features/admin/food/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

const formSchema = z.object({
  name: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(120),
  caloriesPer100g: z.number().min(0, "نامعتبر"),
  proteinPer100g: z.number().min(0),
  carbsPer100g: z.number().min(0),
  fatPer100g: z.number().min(0),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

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
  const [activeFilter, setActiveFilter] = useState<"ALL" | "true" | "false">(
    "ALL",
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<FoodAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FoodAdmin | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  const nameId = useId();

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      name: search || undefined,
      isActive:
        activeFilter === "ALL" ? ("ALL" as const) : activeFilter === "true",
    }),
    [page, pageSize, search, activeFilter],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminFoods(filters);
  const createMutation = useCreateFood();
  const updateMutation = useUpdateFood();
  const deleteMutation = useDeleteFood();

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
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
      proteinPer100g: values.proteinPer100g ?? 0,
      carbsPer100g: values.carbsPer100g ?? 0,
      fatPer100g: values.fatPer100g ?? 0,
      isActive: values.isActive,
    };
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, input });
    } else {
      await createMutation.mutateAsync(input);
    }
    setEditorOpen(false);
    setEditing(null);
  });

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "food",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="غذا" />
          ),
          cell: ({ row }) => (
            <p className="max-w-56 truncate text-sm font-medium">
              {row.original.name}
            </p>
          ),
        }),
        col.display({
          id: "macros",
          header: "در ۱۰۰ گرم",
          cell: ({ row }) => {
            const f = row.original;
            return (
              <div className="text-[11px] tabular-nums text-muted-foreground">
                <span className="font-medium text-foreground">
                  {fa(f.caloriesPer100g)} کالری
                </span>
                <span className="ms-2">
                  پ {fa(f.proteinPer100g)} · ک {fa(f.carbsPer100g)} · چ{" "}
                  {fa(f.fatPer100g)}
                </span>
              </div>
            );
          },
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
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-muted-foreground/30 text-muted-foreground",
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
      ]) as AppColumnDef<FoodAdmin>[],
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
            <Apple className="size-5 text-primary" aria-hidden />
            بانک غذایی
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت غذاها و مقادیر تغذیه‌ای برای برنامه‌های تغذیه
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
            غذای جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت غذاها ناموفق بود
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
          searchPlaceholder="جستجو بر اساس نام…"
          toolbarLeft={
            <FilterChips
              value={activeFilter}
              onChange={(v) => {
                setActiveFilter(v as "ALL" | "true" | "false");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "true", label: "فعال" },
                { id: "false", label: "غیرفعال" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} مورد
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
          emptyTitle="غذایی ثبت نشده"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش غذا" : "غذای جدید"}
        description="مقادیر در هر ۱۰۰ گرم وارد شود"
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
              disabled={saving}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>کالری</Label>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                className="h-11 rounded-xl"
                {...form.register("caloriesPer100g", { valueAsNumber: true })}
                disabled={saving}
              />
              {form.formState.errors.caloriesPer100g ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.caloriesPer100g.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>پروتئین (گرم)</Label>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                className="h-11 rounded-xl"
                {...form.register("proteinPer100g", { valueAsNumber: true })}
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label>کربوهیدرات (گرم)</Label>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                className="h-11 rounded-xl"
                {...form.register("carbsPer100g", { valueAsNumber: true })}
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label>چربی (گرم)</Label>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                className="h-11 rounded-xl"
                {...form.register("fatPer100g", { valueAsNumber: true })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/50 px-3 py-2">
            <Label htmlFor="food-active">فعال در کاتالوگ</Label>
            <Switch
              id="food-active"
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
            <AlertDialogTitle>حذف غذا؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.name}» حذف می‌شود. اگر در برنامه تغذیه استفاده شده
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
