"use client";

/**
 * Admin Shipping methods — GET/POST /shipping, PUT/DELETE /shipping/{id}
 * CreateShippingMethodDto: name, isActive?, isFreeMethod?
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Gift,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const formSchema = z.object({
  name: z.string().trim().min(2, "نام حداقل ۲ کاراکتر").max(80),
  isActive: z.boolean(),
  isFreeMethod: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "FREE";

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function formatDate(iso: string): string {
  if (!iso) return "-";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return "-";
  }
}

const col = createDataTableColumnHelper<AdminShippingMethod>();

export default function AdminShippingPage() {
  const listQ = useAdminShippingMethods();
  const createMut = useCreateShippingMethod();
  const updateMut = useUpdateShippingMethod();
  const deleteMut = useDeleteShippingMethod();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminShippingMethod | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminShippingMethod | null>(
    null,
  );
  const [confirmClose, setConfirmClose] = useState(false);

  const items = useMemo(() => listQ.data ?? [], [listQ.data]);
  const saving = createMut.isPending || updateMut.isPending;

  const hasExistingFree = useMemo(
    () => items.some((m) => m.isFreeMethod && m.id !== editing?.id),
    [items, editing?.id],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (q && !m.name.toLowerCase().includes(q)) return false;
      if (statusFilter === "ACTIVE" && !m.isActive) return false;
      if (statusFilter === "INACTIVE" && m.isActive) return false;
      if (statusFilter === "FREE" && !m.isFreeMethod) return false;
      return true;
    });
  }, [items, search, statusFilter]);

  const stats = useMemo(() => {
    const active = items.filter((m) => m.isActive).length;
    const free = items.filter((m) => m.isFreeMethod).length;
    return { total: items.length, active, free };
  }, [items]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", isActive: true, isFreeMethod: false },
  });

  const isActive = useWatch({ control: form.control, name: "isActive" });
  const isFree = useWatch({ control: form.control, name: "isFreeMethod" });
  const isDirty = form.formState.isDirty;
  const freeBlocked = isFree && hasExistingFree && !editing?.isFreeMethod;

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        name: editing.name,
        isActive: editing.isActive,
        isFreeMethod: editing.isFreeMethod,
      });
    } else {
      form.reset({ name: "", isActive: true, isFreeMethod: false });
    }
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: AdminShippingMethod) => {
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
    if (values.isFreeMethod && freeBlocked) return;
    const input: UpsertShippingMethodInput = {
      name: values.name.trim(),
      isActive: values.isActive,
      isFreeMethod: values.isFreeMethod,
    };
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, input });
      } else {
        await createMut.mutateAsync(input);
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
        col.display({
          id: "method",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="روش ارسال" />
          ),
          cell: ({ row }) => {
            const m = row.original;
            return (
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    m.isFreeMethod
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "bg-sky-500/10 text-sky-600 dark:text-sky-400",
                  )}
                >
                  {m.isFreeMethod ? (
                    <Gift className="size-4" />
                  ) : (
                    <Truck className="size-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(m.updatedAt || m.createdAt)}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "flags",
          header: "وضعیت",
          cell: ({ row }) => {
            const m = row.original;
            return (
              <div className="flex flex-wrap gap-1">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px]",
                    m.isActive
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-muted-foreground/30 text-muted-foreground",
                  )}
                >
                  {m.isActive ? "فعال" : "غیرفعال"}
                </Badge>
                {m.isFreeMethod ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-400"
                  >
                    رایگان
                  </Badge>
                ) : null}
              </div>
            );
          },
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
      ]) as AppColumnDef<AdminShippingMethod>[],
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
            <Truck className="size-5 text-primary" aria-hidden />
            روش‌های ارسال
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            تعریف روش‌های ارسال سراسری فروشگاه
          </p>
        </div>
        <div className="flex items-center gap-2">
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
            <Plus className="me-1.5 size-4" />
            روش جدید
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl border border-border/60 bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">کل</p>
          <p className="text-lg font-semibold tabular-nums">
            {fa(stats.total)}
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">فعال</p>
          <p className="text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {fa(stats.active)}
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-card px-3 py-2.5">
          <p className="text-[11px] text-muted-foreground">رایگان</p>
          <p className="text-lg font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            {fa(stats.free)}
          </p>
        </div>
      </div>

      {listQ.isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت روش‌های ارسال ناموفق بود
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
          data={filtered}
          getRowId={(r) => r.id}
          isLoading={listQ.isLoading}
          isFetching={listQ.isFetching}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="جستجو بر اساس نام…"
          toolbarLeft={
            <FilterChips
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as StatusFilter)}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "ACTIVE", label: "فعال" },
                { id: "INACTIVE", label: "غیرفعال" },
                { id: "FREE", label: "رایگان" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(filtered.length)} مورد
            </span>
          }
          density="compact"
          emptyTitle="روش ارسالی ثبت نشده"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش روش ارسال" : "روش ارسال جدید"}
        description="فقط یک روش رایگان سراسری مجاز است"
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
              disabled={saving || freeBlocked}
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
            <Label htmlFor="ship-name">نام روش</Label>
            <Input
              id="ship-name"
              className="h-11 rounded-xl"
              {...form.register("name")}
              disabled={saving}
              placeholder="مثلا پست پیشتاز"
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/50 px-3 py-2.5">
            <Label htmlFor="ship-active">فعال</Label>
            <Switch
              id="ship-active"
              checked={Boolean(isActive)}
              onCheckedChange={(v) =>
                form.setValue("isActive", v, { shouldDirty: true })
              }
              disabled={saving}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/50 px-3 py-2.5">
              <Label htmlFor="ship-free">روش رایگان</Label>
              <Switch
                id="ship-free"
                checked={Boolean(isFree)}
                onCheckedChange={(v) =>
                  form.setValue("isFreeMethod", v, { shouldDirty: true })
                }
                disabled={saving || (hasExistingFree && !editing?.isFreeMethod)}
              />
            </div>
            {freeBlocked || (hasExistingFree && !editing?.isFreeMethod) ? (
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                یک روش رایگان از قبل تعریف شده است.
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                در کل سیستم فقط یک روش رایگان مجاز است.
              </p>
            )}
          </div>
        </form>
      </AdminResponsiveSheet>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMut.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف روش ارسال؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.name}» حذف می‌شود. اگر در سفارش‌ها استفاده شده
              باشد ممکن است سرور اجازه ندهد.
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
