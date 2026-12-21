/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Activity,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { VideoUploadField } from "@/components/shared/video-upload-field";
import {
  useAdminExercises,
  useCreateExercise,
  useUpdateExercise,
  useDeleteExercise,
} from "@/features/admin/exercise/hooks/use-admin-exercise";
import { useAdminMuscleGroups } from "@/features/admin/muscle-group/hooks/use-admin-muscle-group";
import type {
  ExerciseAdmin,
  ExerciseLevel,
} from "@/features/admin/exercise/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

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
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

function arrayToLines(arr: string[]): string {
  return (arr ?? []).join("\n");
}

const optionalUrl = z.string().trim().optional().or(z.literal(""));

const formSchema = z.object({
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(120),
  slug: z
    .string()
    .trim()
    .min(2, "slug الزامی است")
    .max(120)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "فقط حروف کوچک انگلیسی، عدد و خط تیره",
    ),
  description: z.string().max(2000).optional(),
  noticText: z.string().optional(),
  stepActionText: z.string().optional(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  isActive: z.boolean(),
  durationMin: z.number().int().min(0).nullable().optional(),
  caloriesMin: z.number().int().min(0).nullable().optional(),
  caloriesMax: z.number().int().min(0).nullable().optional(),
  coverImg: optionalUrl,
  gif: optionalUrl,
  video: optionalUrl,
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

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const col = createDataTableColumnHelper<ExerciseAdmin>();

export default function AdminExercisePage() {
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<ExerciseLevel | "ALL">("ALL");
  const [activeFilter, setActiveFilter] = useState<"ALL" | "true" | "false">(
    "ALL",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<ExerciseAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExerciseAdmin | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [muscleIds, setMuscleIds] = useState<string[]>([]);

  const titleId = useId();
  const slugId = useId();

  const filters = useMemo(
    () => ({
      search: search || undefined,
      page,
      limit: pageSize,
      level: levelFilter,
      isActive:
        activeFilter === "ALL" ? ("ALL" as const) : activeFilter === "true",
    }),
    [search, page, pageSize, levelFilter, activeFilter],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminExercises(filters);
  const { data: musclesData } = useAdminMuscleGroups({ limit: 100 });
  const createMutation = useCreateExercise();
  const updateMutation = useUpdateExercise();
  const deleteMutation = useDeleteExercise();

  const items = data?.data ?? [];
  const muscles = useMemo(() => musclesData?.data ?? [], [musclesData?.data]);
  const total = data?.pagination.total ?? items.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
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
      setSlugTouched(true);
    } else {
      form.reset(EMPTY);
      setMuscleIds([]);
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

  const toggleMuscle = useCallback((id: string) => {
    setMuscleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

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
        col.display({
          id: "thumb",
          header: () => <span className="sr-only">رسانه</span>,
          cell: ({ row }) => {
            const e = row.original;
            const src = e.gif || e.coverImg;
            return (
              <div className="size-11 overflow-hidden rounded-lg bg-muted">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <Activity className="size-4 text-muted-foreground/40" />
                  </div>
                )}
              </div>
            );
          },
        }),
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
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {e.slug}
                </p>
              </div>
            );
          },
        }),
        col.accessor("level", {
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
          id: "metrics",
          header: "مدت / کالری",
          cell: ({ row }) => {
            const e = row.original;
            return (
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {e.durationMin != null ? `${fa(e.durationMin)} دقیقه` : "-"}
                {" · "}
                {e.caloriesMin != null || e.caloriesMax != null
                  ? `${e.caloriesMin ?? "?"}–${e.caloriesMax ?? "?"} kcal`
                  : "-"}
              </span>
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
      ]) as AppColumnDef<ExerciseAdmin>[],
    [openEdit],
  );

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Activity className="size-5 text-primary" aria-hidden />
            حرکات ورزشی
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            بانک حرکات برای برنامه‌های تمرینی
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
          searchPlaceholder="عنوان یا اسلاگ…"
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
                  { id: "ALL", label: "همه سطح" },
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
                  { id: "ALL", label: "همه وضعیت" },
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

      <Dialog
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
          else setEditorOpen(true);
        }}
      >
        <DialogContent
          dir="rtl"
          className={cn(
            "flex max-h-[min(92vh,900px)] w-[calc(100vw-1.5rem)] max-w-lg flex-col gap-0 overflow-hidden p-0",
            "sm:w-full sm:max-w-xl",
          )}
        >
          <DialogHeader className="shrink-0 space-y-1 border-b border-border/60 px-4 py-3 text-right sm:px-5">
            <DialogTitle>{editing ? "ویرایش حرکت" : "حرکت جدید"}</DialogTitle>
            <DialogDescription>
              عنوان، سطح، رسانه و عضلات درگیر را تنظیم کنید.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={onSubmit}
            className={cn(
              "min-h-0 min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto bg-background px-4 py-4 sm:px-5",
              // Scrollbar (WebKit)
              "[&::-webkit-scrollbar]:w-2",
              "[&::-webkit-scrollbar-track]:bg-transparent",
              "[&::-webkit-scrollbar-thumb]:rounded-full",
              "[&::-webkit-scrollbar-thumb]:border-2",
              "[&::-webkit-scrollbar-thumb]:border-solid",
              "[&::-webkit-scrollbar-thumb]:border-transparent",
              "[&::-webkit-scrollbar-thumb]:bg-clip-content",
              "[&::-webkit-scrollbar-thumb]:bg-border",
              "hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/50",
              // Scrollbar (Firefox)
              "scrollbar-thin",
              "[scrollbar-color:hsl(var(--border))_transparent]",
            )}
          >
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
                className="h-10 min-w-0 max-w-full font-mono text-xs"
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
              <Label>سطح</Label>
              <Select
                value={levelValue}
                onValueChange={(v) =>
                  form.setValue("level", v as ExerciseLevel, {
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value="BEGINNER">مبتدی</SelectItem>
                  <SelectItem value="INTERMEDIATE">متوسط</SelectItem>
                  <SelectItem value="ADVANCED">پیشرفته</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>توضیح</Label>
              <Textarea
                rows={2}
                className="resize-none"
                {...form.register("description")}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label>مدت (دقیقه)</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("durationMin", {
                    setValueAs: (v) =>
                      v === "" || v == null ? null : Number(v),
                  })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>کالری حداقل</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("caloriesMin", {
                    setValueAs: (v) =>
                      v === "" || v == null ? null : Number(v),
                  })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>کالری حداکثر</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("caloriesMax", {
                    setValueAs: (v) =>
                      v === "" || v == null ? null : Number(v),
                  })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>نکات (هر خط یک مورد)</Label>
              <Textarea
                rows={2}
                className="resize-none"
                {...form.register("noticText")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>مراحل اجرا (هر خط یک مرحله)</Label>
              <Textarea
                rows={3}
                className="resize-none"
                {...form.register("stepActionText")}
              />
            </div>

            {muscles.length > 0 ? (
              <div className="space-y-2">
                <Label>عضلات درگیر</Label>
                <div className="max-h-32 min-w-0 space-y-1.5 overflow-x-hidden overflow-y-auto rounded-lg border border-border/70 p-2">
                  {muscles.map(
                    (m: { id: string; name?: string; title?: string }) => (
                      <label
                        key={m.id}
                        className="flex cursor-pointer items-center gap-2 text-xs"
                      >
                        <Checkbox
                          checked={muscleIds.includes(m.id)}
                          onCheckedChange={() => toggleMuscle(m.id)}
                        />
                        {m.name ?? m.title ?? m.id}
                      </label>
                    ),
                  )}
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
                  />
                )}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="ex-active">فعال</Label>
              <Switch
                id="ex-active"
                checked={Boolean(isActive)}
                onCheckedChange={(v) =>
                  form.setValue("isActive", v, { shouldDirty: true })
                }
              />
            </div>

            <div className="sticky bottom-0 -mx-4 mt-2 flex flex-col-reverse gap-2 border-t border-border/60 bg-background/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:flex-row sm:justify-start sm:px-5">
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl sm:w-auto"
                disabled={saving}
                onClick={requestClose}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                className="h-11 w-full rounded-xl sm:w-auto"
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="me-2 size-4 animate-spin" />
                ) : null}
                {editing ? "ذخیره" : "ایجاد"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent dir="rtl" className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف حرکت؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود. اگر در برنامه استفاده شده باشد
              ممکن است سرور خطا بدهد.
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
