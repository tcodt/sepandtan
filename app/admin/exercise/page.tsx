/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Admin Exercise — swagger CRUD /admin/exercise
 * Sheet right/bottom · ImageUploadField · VideoUploadField · muscle + equipment multi-select
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Activity,
  AlertTriangle,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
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
import { VideoUploadField } from "@/components/shared/video-upload-field";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminExercises,
  useCreateExercise,
  useUpdateExercise,
  useDeleteExercise,
} from "@/features/admin/exercise/hooks/use-admin-exercise";
import { useAdminMuscleGroups } from "@/features/admin/muscle-group/hooks/use-admin-muscle-group";
import { useAdminEquipment } from "@/features/admin/equipment/hooks/use-admin-equipment";
import type {
  ExerciseAdmin,
  ExerciseLevel,
} from "@/features/admin/exercise/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

const LEVEL_LABEL: Record<ExerciseLevel, string> = {
  BEGINNER: "مبتدی",
  INTERMEDIATE: "متوسط",
  ADVANCED: "پیشرفته",
};

const LEVEL_STYLES: Record<ExerciseLevel, string> = {
  BEGINNER:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  INTERMEDIATE:
    "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  ADVANCED:
    "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
};

function toSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

function arrayToLines(arr: string[] | null | undefined): string {
  return (arr ?? []).join("\n");
}

const formSchema = z.object({
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(160),
  slug: z.string().trim().min(2, "اسلاگ الزامی است").max(180),
  description: z.string().max(4000).optional().or(z.literal("")),
  noticText: z.string().max(4000).optional().or(z.literal("")),
  stepActionText: z.string().max(4000).optional().or(z.literal("")),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  isActive: z.boolean(),
  durationMin: z.coerce.number().min(0).max(600).nullable().optional(),
  caloriesMin: z.coerce.number().min(0).max(5000).nullable().optional(),
  caloriesMax: z.coerce.number().min(0).max(5000).nullable().optional(),
  coverImg: z.string().optional().or(z.literal("")),
  gif: z.string().optional().or(z.literal("")),
  video: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = {
  title: "",
  slug: "",
  description: "",
  noticText: "",
  stepActionText: "",
  level: "BEGINNER",
  isActive: true,
  durationMin: null,
  caloriesMin: null,
  caloriesMax: null,
  coverImg: "",
  gif: "",
  video: "",
};

const col = createDataTableColumnHelper<ExerciseAdmin>();

export default function AdminExercisePage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<ExerciseLevel | "ALL">("ALL");
  const [activeFilter, setActiveFilter] = useState<"ALL" | "true" | "false">(
    "ALL",
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<ExerciseAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExerciseAdmin | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [muscleIds, setMuscleIds] = useState<string[]>([]);
  const [equipmentIds, setEquipmentIds] = useState<string[]>([]);

  const titleId = useId();
  const slugId = useId();

  const filters = useMemo(
    () => ({
      title: search || undefined,
      page,
      limit: pageSize,
      level: levelFilter,
      isActive:
        activeFilter === "ALL" ? ("ALL" as const) : activeFilter === "true",
    }),
    [search, page, pageSize, levelFilter, activeFilter],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminExercises(filters);
  const { data: musclesData } = useAdminMuscleGroups({ limit: 100 });
  const { data: equipmentData } = useAdminEquipment({ limit: 100 });
  const createMutation = useCreateExercise();
  const updateMutation = useUpdateExercise();
  const deleteMutation = useDeleteExercise();

  const items = data?.data ?? [];
  const muscles = useMemo(() => musclesData?.data ?? [], [musclesData?.data]);
  const equipments = useMemo(
    () => equipmentData?.data ?? [],
    [equipmentData?.data],
  );
  const total = data?.pagination.total ?? items.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<z.input<typeof formSchema>, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const levelValue = useWatch({ control: form.control, name: "level" });
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        title: editing.title,
        slug: editing.slug,
        description: editing.description ?? "",
        noticText: arrayToLines(editing.notic),
        stepActionText: arrayToLines(editing.stepAction),
        level: editing.level,
        isActive: editing.isActive,
        durationMin: editing.durationMin,
        caloriesMin: editing.caloriesMin,
        caloriesMax: editing.caloriesMax,
        coverImg: editing.coverImg ?? "",
        gif: editing.gif ?? "",
        video: editing.video ?? "",
      });
      setMuscleIds(editing.muscleIds ?? []);
      setEquipmentIds(editing.equipmentIds ?? []);
      setSlugTouched(true);
    } else {
      form.reset(EMPTY);
      setMuscleIds([]);
      setEquipmentIds([]);
      setSlugTouched(false);
    }
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: ExerciseAdmin) => {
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

  const onTitleChange = useCallback(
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
      description: values.description?.trim() || null,
      notic: linesToArray(values.noticText ?? ""),
      stepAction: linesToArray(values.stepActionText ?? ""),
      level: values.level,
      isActive: values.isActive,
      durationMin: values.durationMin ?? null,
      caloriesMin: values.caloriesMin ?? null,
      caloriesMax: values.caloriesMax ?? null,
      coverImg: values.coverImg?.trim() || null,
      gif: values.gif?.trim() || null,
      video: values.video?.trim() || null,
      muscleIds,
      equipmentIds,
    };
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, input });
    } else {
      await createMutation.mutateAsync(input);
    }
    setEditorOpen(false);
    setEditing(null);
  });

  const toggleId = (
    list: string[],
    setList: (v: string[]) => void,
    id: string,
  ) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const columns = useMemo(
    () =>
      col.columns([
        col.display({
          id: "exercise",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="حرکت" />
          ),
          cell: ({ row }) => {
            const e = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <p className="truncate text-sm font-medium">{e.title}</p>
                <p
                  className="truncate font-mono text-[11px] text-muted-foreground"
                  dir="ltr"
                >
                  {e.slug}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "level",
          header: "سطح",
          cell: ({ row }) => (
            <Badge
              variant="outline"
              className={cn("text-[10px]", LEVEL_STYLES[row.original.level])}
            >
              {LEVEL_LABEL[row.original.level]}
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
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-muted-foreground/30 text-muted-foreground",
              )}
            >
              {row.original.isActive ? "فعال" : "غیرفعال"}
            </Badge>
          ),
        }),
        col.display({
          id: "media",
          header: "رسانه",
          cell: ({ row }) => {
            const e = row.original;
            const parts: string[] = [];
            if (e.coverImg) parts.push("کاور");
            if (e.gif) parts.push("گیف");
            if (e.video) parts.push("ویدیو");
            return (
              <span className="text-[11px] text-muted-foreground">
                {parts.length ? parts.join(" · ") : "-"}
              </span>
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
                  onClick={(ev) => {
                    ev.stopPropagation();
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
                  className="size-8 text-destructive"
                  onClick={(ev) => {
                    ev.stopPropagation();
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
      ]) as AppColumnDef<ExerciseAdmin>[],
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
            <Activity className="size-5 text-primary" aria-hidden />
            حرکات تمرینی
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            مدیریت کتابخانه حرکات با تصویر، گیف و ویدیو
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
            حرکت جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت حرکات ناموفق بود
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
          searchPlaceholder="جستجو بر اساس عنوان…"
          toolbarLeft={
            <div className="flex flex-wrap gap-1.5">
              <FilterChips
                value={levelFilter}
                onChange={(v) => {
                  setLevelFilter(v as ExerciseLevel | "ALL");
                  setPage(1);
                }}
                size="xs"
                options={[
                  { id: "ALL", label: "همه سطوح" },
                  { id: "BEGINNER", label: "مبتدی" },
                  { id: "INTERMEDIATE", label: "متوسط" },
                  { id: "ADVANCED", label: "پیشرفته" },
                ]}
              />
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
            </div>
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} حرکت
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
          emptyTitle="حرکتی ثبت نشده"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش حرکت" : "حرکت جدید"}
        description="عنوان، اسلاگ و سطح الزامی است"
        desktopWidthClassName="sm:max-w-xl"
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
            <Label htmlFor={titleId}>عنوان</Label>
            <Input
              id={titleId}
              className="h-11 rounded-xl"
              {...form.register("title")}
              onChange={onTitleChange}
              disabled={saving}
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
            <Label>سطح</Label>
            <Select
              value={levelValue}
              onValueChange={(v) =>
                form.setValue("level", v as ExerciseLevel, {
                  shouldDirty: true,
                })
              }
              disabled={saving}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue placeholder="انتخاب سطح" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BEGINNER">مبتدی</SelectItem>
                <SelectItem value="INTERMEDIATE">متوسط</SelectItem>
                <SelectItem value="ADVANCED">پیشرفته</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>توضیح</Label>
            <Textarea
              rows={3}
              className="resize-none rounded-xl"
              {...form.register("description")}
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>مدت (دقیقه)</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                {...form.register("durationMin")}
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label>کالری حداقل</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                {...form.register("caloriesMin")}
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label>کالری حداکثر</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                {...form.register("caloriesMax")}
                disabled={saving}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>نکات ایمنی (هر خط یک مورد)</Label>
            <Textarea
              rows={3}
              className="resize-none rounded-xl"
              {...form.register("noticText")}
              disabled={saving}
            />
          </div>

          <div className="space-y-1.5">
            <Label>مراحل اجرا (هر خط یک مرحله)</Label>
            <Textarea
              rows={3}
              className="resize-none rounded-xl"
              {...form.register("stepActionText")}
              disabled={saving}
            />
          </div>

          {muscles.length ? (
            <div className="space-y-2">
              <Label>گروه‌های عضلانی</Label>
              <div className="grid max-h-40 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-border/50 p-2 sm:grid-cols-2">
                {muscles.map(
                  (m: { id: string; name?: string; title?: string }) => (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/40"
                    >
                      <Checkbox
                        checked={muscleIds.includes(m.id)}
                        onCheckedChange={() =>
                          toggleId(muscleIds, setMuscleIds, m.id)
                        }
                        disabled={saving}
                      />
                      <span className="truncate">
                        {m.name ?? m.title ?? m.id}
                      </span>
                    </label>
                  ),
                )}
              </div>
            </div>
          ) : null}

          {equipments.length ? (
            <div className="space-y-2">
              <Label>تجهیزات</Label>
              <div className="grid max-h-40 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-border/50 p-2 sm:grid-cols-2">
                {equipments.map((eq) => (
                  <label
                    key={eq.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/40"
                  >
                    <Checkbox
                      checked={equipmentIds.includes(eq.id)}
                      onCheckedChange={() =>
                        toggleId(equipmentIds, setEquipmentIds, eq.id)
                      }
                      disabled={saving}
                    />
                    <span className="truncate">{eq.title}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-4">
            <Controller
              control={form.control}
              name="coverImg"
              render={({ field }) => (
                <ImageUploadField
                  label="تصویر کاور"
                  value={field.value || null}
                  onChange={(url) => field.onChange(url ?? "")}
                  useCase="THUMBNAIL"
                  alt={form.getValues("title") || "کاور حرکت"}
                  disabled={saving}
                />
              )}
            />
            <Controller
              control={form.control}
              name="gif"
              render={({ field }) => (
                <ImageUploadField
                  label="گیف آموزشی"
                  value={field.value || null}
                  onChange={(url) => field.onChange(url ?? "")}
                  useCase="THUMBNAIL"
                  alt={form.getValues("title") || "گیف حرکت"}
                  disabled={saving}
                />
              )}
            />
            <Controller
              control={form.control}
              name="video"
              render={({ field }) => (
                <VideoUploadField
                  label="ویدیو آموزشی"
                  value={field.value || null}
                  onChange={(url) => field.onChange(url ?? "")}
                  useCase="ATTACHMENT"
                  alt={form.getValues("title") || "ویدیو حرکت"}
                  disabled={saving}
                />
              )}
            />
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/50 px-3 py-2">
            <Label htmlFor="ex-active">فعال در کاتالوگ</Label>
            <Switch
              id="ex-active"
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
            <AlertDialogTitle>حذف حرکت؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود. اگر در برنامه مربی استفاده شده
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
