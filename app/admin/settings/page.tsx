/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Admin Site Settings — swagger Setting domain
 * GET /setting/admin/group · GET /setting/admin/key/{key}
 * POST /setting (upsert) · DELETE /setting/{key}
 * DataTable · AdminResponsiveSheet · AlertDialog · useWatch
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminSettings,
  useDeleteSiteSetting,
  useUpsertSiteSetting,
} from "@/features/admin/settings/hooks/use-admin-settings";
import {
  SETTING_GROUP_OPTIONS,
  type AdminSiteSetting,
  type SiteSettingValue,
} from "@/features/admin/settings/types";

const ALL_GROUPS = "__all__";
const PAGE_SIZE = 20;

function formatValuePreview(value: SiteSettingValue): string {
  if (value === null) return "null";
  if (typeof value === "string") {
    return value.length > 80 ? `${value.slice(0, 80)}…` : value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    const s = JSON.stringify(value);
    return s.length > 80 ? `${s.slice(0, 80)}…` : s;
  } catch {
    return "[object]";
  }
}

function valueToEditorText(value: SiteSettingValue): string {
  if (typeof value === "string") return value;
  if (value === null) return "null";
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "";
  }
}

function parseEditorText(text: string): SiteSettingValue {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (trimmed === "null") return null;
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n)) return n;
  }
  try {
    return JSON.parse(trimmed) as SiteSettingValue;
  } catch {
    return text;
  }
}

const formSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "کلید الزامی است")
    .max(120, "حداکثر ۱۲۰ کاراکتر")
    .regex(/^[a-zA-Z0-9_.-]+$/, "فقط حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط"),
  group: z.string().trim().min(1, "گروه الزامی است").max(60),
  valueText: z.string(),
  isPublic: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = {
  key: "",
  group: "general",
  valueText: "",
  isPublic: true,
};

function groupLabel(group: string): string {
  const found = SETTING_GROUP_OPTIONS.find((g) => g.value === group);
  return found?.label ?? group;
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<AdminSiteSetting>();

export default function AdminSettingsPage() {
  const [groupFilter, setGroupFilter] = useState<string>(ALL_GROUPS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminSiteSetting | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminSiteSetting | null>(
    null,
  );
  const [confirmClose, setConfirmClose] = useState(false);
  const [keyLocked, setKeyLocked] = useState(false);

  const keyId = useId();
  const groupId = useId();
  const valueId = useId();

  const filters = useMemo(
    () => ({
      group: groupFilter === ALL_GROUPS ? undefined : groupFilter,
      detail: true as const,
    }),
    [groupFilter],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminSettings(filters);
  const upsertMutation = useUpsertSiteSetting();
  const deleteMutation = useDeleteSiteSetting();

  const allItems = useMemo(() => data ?? [], [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (s) =>
        s.key.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        formatValuePreview(s.value).toLowerCase().includes(q),
    );
  }, [allItems, search]);

  const total = filtered.length;
  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const groupsInData = useMemo(() => {
    const set = new Set<string>();
    for (const s of allItems) set.add(s.group);
    return Array.from(set).sort();
  }, [allItems]);

  const saving = upsertMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const isDirty = form.formState.isDirty;
  const isPublic = useWatch({ control: form.control, name: "isPublic" });
  const watchedGroup = useWatch({ control: form.control, name: "group" });

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        key: editing.key,
        group: editing.group || "general",
        valueText: valueToEditorText(editing.value),
        isPublic: editing.isPublic,
      });
      setKeyLocked(true);
    } else {
      form.reset({
        ...EMPTY,
        group: groupFilter !== ALL_GROUPS ? groupFilter : "general",
      });
      setKeyLocked(false);
    }
  }, [editorOpen, editing, form, groupFilter]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: AdminSiteSetting) => {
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
      key: values.key.trim(),
      group: values.group.trim() || "general",
      value: parseEditorText(values.valueText),
      isPublic: values.isPublic,
    };
    try {
      await upsertMutation.mutateAsync(input);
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
          id: "key",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="کلید" />
          ),
          cell: ({ row }) => (
            <code
              className="rounded-md bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] sm:text-xs"
              dir="ltr"
            >
              {row.original.key}
            </code>
          ),
        }),
        col.display({
          id: "group",
          header: "گروه",
          cell: ({ row }) => (
            <Badge variant="secondary" className="text-[10px] font-normal">
              {groupLabel(row.original.group)}
            </Badge>
          ),
        }),
        col.display({
          id: "value",
          header: "مقدار",
          cell: ({ row }) => (
            <p
              className="max-w-55 truncate text-xs text-muted-foreground sm:max-w-xs"
              dir="auto"
              title={formatValuePreview(row.original.value)}
            >
              {formatValuePreview(row.original.value)}
            </p>
          ),
        }),
        col.display({
          id: "visibility",
          header: "دسترسی",
          cell: ({ row }) =>
            row.original.isPublic ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Eye className="size-3.5" aria-hidden />
                عمومی
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <EyeOff className="size-3.5" aria-hidden />
                خصوصی
              </span>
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
                  aria-label={`ویرایش ${item.key}`}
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
                  aria-label={`حذف ${item.key}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminSiteSetting>[],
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
            <Settings2 className="size-5 text-primary" aria-hidden />
            تنظیمات سایت
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            پیکربندی کلید/مقدار سایت، تماس، خانه و لینک‌های پشتیبانی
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
            تنظیم جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت تنظیمات ناموفق بود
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
          data={pageItems}
          getRowId={(r) => r.key}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="جستجو کلید، گروه یا مقدار…"
          toolbarRight={
            <div className="flex items-center gap-2">
              <Select
                value={groupFilter}
                onValueChange={(v) => {
                  setGroupFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className="h-9 w-37.5 rounded-lg"
                  aria-label="فیلتر گروه"
                >
                  <SelectValue placeholder="گروه" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value={ALL_GROUPS}>همه گروه‌ها</SelectItem>
                  {SETTING_GROUP_OPTIONS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                  {groupsInData
                    .filter(
                      (g) =>
                        !SETTING_GROUP_OPTIONS.some((opt) => opt.value === g),
                    )
                    .map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <span className="text-xs tabular-nums text-muted-foreground">
                {fa(total)} مورد
              </span>
            </div>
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
          emptyTitle="تنظیمی ثبت نشده"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش تنظیم" : "تنظیم جدید"}
        description="کلید یکتا است؛ ذخیره همان upsert سرور است"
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
              ذخیره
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
            <Label htmlFor={keyId}>کلید</Label>
            <Input
              id={keyId}
              className="h-11 rounded-xl font-mono text-xs"
              dir="ltr"
              placeholder="contact.phone"
              disabled={saving || keyLocked}
              {...form.register("key")}
            />
            {form.formState.errors.key ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.key.message}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                {keyLocked
                  ? "کلید پس از ایجاد قابل تغییر نیست؛ برای کلید جدید تنظیم تازه بسازید"
                  : "مثال: contact.phone یا site.name"}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={groupId}>گروه</Label>
            <Select
              value={watchedGroup || "general"}
              onValueChange={(v) =>
                form.setValue("group", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              disabled={saving}
            >
              <SelectTrigger id={groupId} className="h-11 rounded-xl">
                <SelectValue placeholder="انتخاب گروه" />
              </SelectTrigger>
              <SelectContent dir="rtl">
                {SETTING_GROUP_OPTIONS.map((g) => (
                  <SelectItem key={g.value} value={g.value}>
                    {g.label}
                  </SelectItem>
                ))}
                {watchedGroup &&
                !SETTING_GROUP_OPTIONS.some((g) => g.value === watchedGroup) ? (
                  <SelectItem value={watchedGroup}>{watchedGroup}</SelectItem>
                ) : null}
              </SelectContent>
            </Select>
            {form.formState.errors.group ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.group.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={valueId}>مقدار</Label>
            <Textarea
              id={valueId}
              className="min-h-35 rounded-xl font-mono text-xs"
              dir="ltr"
              placeholder='رشته ساده یا JSON مثل "021-12345678" یا {"title":"سپندتن"}'
              disabled={saving}
              {...form.register("valueText")}
            />
            <p className="text-[11px] text-muted-foreground">
              رشته ساده، عدد، true/false یا JSON معتبر
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-medium">قابل دریافت عمومی</p>
              <p className="text-[11px] text-muted-foreground">
                فقط تنظیمات عمومی از API عمومی خوانده می‌شوند
              </p>
            </div>
            <Switch
              checked={isPublic}
              onCheckedChange={(v) =>
                form.setValue("isPublic", v, { shouldDirty: true })
              }
              disabled={saving}
              aria-label="عمومی بودن تنظیم"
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
            <AlertDialogTitle>حذف تنظیم؟</AlertDialogTitle>
            <AlertDialogDescription>
              کلید «{deleteTarget?.key}» برای همیشه حذف می‌شود. اگر در فرانت یا
              بک‌اند به آن وابسته باشید، ممکن است رفتار سایت تغییر کند.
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
                deleteMutation.mutate(deleteTarget.key, {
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
