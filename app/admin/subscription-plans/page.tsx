/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  CreditCard,
  RefreshCw,
  AlertTriangle,
  Users,
  UserCheck,
  Store,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  useAdminSubscriptionPlans,
  useCreateSubscriptionPlan,
  useUpdateSubscriptionPlan,
  useDeleteSubscriptionPlan,
} from "@/features/admin/subscription-plans/hooks/use-admin-subscription-plans";
import type {
  PlanAudienceType,
  SubscriptionPlanAdmin,
} from "@/features/admin/subscription-plans/types";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";

const PAGE_SIZE = 50;

const AUDIENCE_LABEL: Record<PlanAudienceType, string> = {
  USER: "کاربر",
  COACH: "مربی",
  STORE: "فروشنده",
};

const AUDIENCE_ICON: Record<PlanAudienceType, typeof Users> = {
  USER: Users,
  COACH: UserCheck,
  STORE: Store,
};

const AUDIENCE_STYLES: Record<PlanAudienceType, string> = {
  USER: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  COACH:
    "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
  STORE:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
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

function formatPrice(n: number) {
  return n.toLocaleString("fa-IR");
}

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .refine(
    (v) => !v || /^https?:\/\/.+/.test(v),
    "آدرس باید با http:// یا https:// شروع شود",
  );

const formSchema = z.object({
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "slug الزامی است")
    .max(80)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "فقط حروف کوچک انگلیسی، عدد و خط تیره",
    ),
  type: z.enum(["USER", "COACH", "STORE"]),
  description: z.string().max(2000).optional(),
  featuresText: z.string().min(1, "حداقل یک ویژگی"),
  price: z.number({ error: "قیمت الزامی است" }).int().min(0, "حداقل ۰"),
  originalPrice: z.number().int().min(0).nullable().optional(),
  durationDays: z
    .number({ error: "مدت الزامی است" })
    .int()
    .min(1, "حداقل ۱ روز"),
  trialDays: z.number().int().min(0).nullable().optional(),
  aiPlanLimitPerMonth: z.number().int().min(0).nullable().optional(),
  aiChatLimitPerDay: z
    .number({ error: "عدد معتبر" })
    .int()
    .min(0)
    .nullable()
    .optional(),
  canRequestCoach: z.boolean(),
  canTrackProgress: z.boolean(),
  isPopular: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z
    .number({ error: "عدد معتبر" })
    .int()
    .min(0)
    .nullable()
    .optional(),
  coverImg: optionalUrl,
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = {
  title: "",
  slug: "",
  type: "USER",
  description: "",
  featuresText: "",
  price: 0,
  originalPrice: null,
  durationDays: 30,
  trialDays: null,
  aiPlanLimitPerMonth: null,
  aiChatLimitPerDay: null,
  canRequestCoach: false,
  canTrackProgress: true,
  isPopular: false,
  isActive: true,
  sortOrder: null,
  coverImg: "",
};

const col = createDataTableColumnHelper<SubscriptionPlanAdmin>();

export default function AdminSubscriptionPlansPage() {
  const [search, setSearch] = useState("");
  const [audience, setAudience] = useState<PlanAudienceType | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionPlanAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<SubscriptionPlanAdmin | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const titleId = useId();
  const slugId = useId();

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
    useAdminSubscriptionPlans(filters);
  const createMutation = useCreateSubscriptionPlan();
  const updateMutation = useUpdateSubscriptionPlan();
  const deleteMutation = useDeleteSubscriptionPlan();

  const rawItems = useMemo(() => data?.data ?? [], [data?.data]);
  const items = useMemo(() => {
    if (audience === "ALL") return rawItems;
    return rawItems.filter((p) => p.type === audience);
  }, [rawItems, audience]);

  const total = data?.pagination.total ?? items.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const typeValue = useWatch({ control: form.control, name: "type" });
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const isPopular = useWatch({ control: form.control, name: "isPopular" });
  const canRequestCoach = useWatch({
    control: form.control,
    name: "canRequestCoach",
  });
  const canTrackProgress = useWatch({
    control: form.control,
    name: "canTrackProgress",
  });
  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        title: editing.title,
        slug: editing.slug,
        type: editing.type ?? "USER",
        description: editing.description ?? "",
        featuresText: arrayToLines(editing.features),
        price: editing.price,
        originalPrice: editing.originalPrice,
        durationDays: editing.durationDays,
        trialDays: editing.trialDays,
        aiPlanLimitPerMonth: editing.aiPlanLimitPerMonth,
        aiChatLimitPerDay: editing.aiChatLimitPerDay,
        canRequestCoach: editing.canRequestCoach,
        canTrackProgress: editing.canTrackProgress,
        isPopular: editing.isPopular,
        isActive: editing.isActive,
        sortOrder: editing.sortOrder,
        coverImg: editing.coverImg ?? "",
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

  const openEdit = useCallback((plan: SubscriptionPlanAdmin) => {
    setEditing(plan);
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

  const nullableNumber = (v: unknown) => {
    if (v === "" || v == null || Number.isNaN(Number(v))) return null;
    return Number(v);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input = {
      title: values.title.trim(),
      slug: values.slug.trim(),
      type: values.type,
      description: values.description?.trim() || null,
      features: linesToArray(values.featuresText),
      price: values.price,
      originalPrice: values.originalPrice ?? null,
      durationDays: values.durationDays,
      trialDays: values.trialDays ?? 0,
      aiPlanLimitPerMonth: values.aiPlanLimitPerMonth ?? null,
      aiChatLimitPerDay: values.aiChatLimitPerDay ?? null,
      canRequestCoach: values.canRequestCoach,
      canTrackProgress: values.canTrackProgress,
      isPopular: values.isPopular,
      isActive: values.isActive,
      sortOrder: values.sortOrder ?? 0,
      coverImg: values.coverImg?.trim() || null,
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
          id: "plan",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="پلن" />
          ),
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-medium">{p.title}</p>
                  {p.isPopular ? (
                    <Sparkles
                      className="size-3.5 shrink-0 text-amber-500"
                      aria-label="محبوب"
                    />
                  ) : null}
                </div>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {p.slug}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "audience",
          header: "مخاطب",
          cell: ({ row }) => {
            const t = row.original.type;
            if (!t)
              return <span className="text-xs text-muted-foreground">—</span>;
            const Icon = AUDIENCE_ICON[t];
            return (
              <Badge
                variant="outline"
                className={cn("gap-1 text-[10px]", AUDIENCE_STYLES[t])}
              >
                <Icon className="size-3" aria-hidden />
                {AUDIENCE_LABEL[t]}
              </Badge>
            );
          },
        }),
        col.accessor("price", {
          header: "قیمت",
          cell: (info) => (
            <span className="text-xs font-medium tabular-nums">
              {formatPrice(info.getValue())}
            </span>
          ),
        }),
        col.accessor("durationDays", {
          header: "مدت",
          cell: (info) => (
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(info.getValue())} روز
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
            const p = row.original;
            return (
              <div className="flex justify-end gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(p);
                  }}
                  aria-label={`ویرایش ${p.title}`}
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
                    setDeleteTarget(p);
                  }}
                  aria-label={`حذف ${p.title}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<SubscriptionPlanAdmin>[],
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
            <CreditCard className="size-5 text-primary" aria-hidden />
            پلن‌های اشتراک
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            تعریف پلن برای کاربر، مربی و فروشنده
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
            پلن جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت پلن‌ها ناموفق بود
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
            <FilterChips
              value={audience}
              onChange={(v) => {
                setAudience(v as PlanAudienceType | "ALL");
                setPage(1);
              }}
              size="xs"
              options={[
                { id: "ALL", label: "همه" },
                { id: "USER", label: "کاربر" },
                { id: "COACH", label: "مربی" },
                { id: "STORE", label: "فروشنده" },
              ]}
            />
          }
          toolbarRight={
            <span className="text-xs tabular-nums text-muted-foreground">
              {fa(total)} پلن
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
          emptyTitle="پلنی ثبت نشده"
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
          className="max-h-[90vh] max-w-lg overflow-y-auto sm:max-w-xl"
        >
          <DialogHeader className="p-3">
            <DialogTitle>{editing ? "ویرایش پلن" : "پلن جدید"}</DialogTitle>
            <DialogDescription>
              قیمت، مدت و امکانات دسترسی را تنظیم کنید.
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

            <div className="space-y-1.5">
              <Label>مخاطب</Label>
              <Select
                value={typeValue}
                onValueChange={(v) =>
                  form.setValue("type", v as PlanAudienceType, {
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value="USER">کاربر</SelectItem>
                  <SelectItem value="COACH">مربی</SelectItem>
                  <SelectItem value="STORE">فروشنده</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>قیمت (تومان)</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("price", { valueAsNumber: true })}
                />
                {form.formState.errors.price ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.price.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label>قیمت قبلی</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("originalPrice", {
                    setValueAs: nullableNumber,
                  })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>مدت (روز)</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("durationDays", { valueAsNumber: true })}
                />
                {form.formState.errors.durationDays ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.durationDays.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label>دوره آزمایشی (روز)</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("trialDays", {
                    setValueAs: nullableNumber,
                  })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>سقف AI پلن / ماه</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("aiPlanLimitPerMonth", {
                    setValueAs: nullableNumber,
                  })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>سقف چت AI / روز</Label>
                <Input
                  type="number"
                  className="h-10"
                  dir="ltr"
                  {...form.register("aiChatLimitPerDay", {
                    setValueAs: nullableNumber,
                  })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>توضیح</Label>
              <Textarea
                rows={2}
                className="resize-none"
                {...form.register("description")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>ویژگی‌ها (هر خط یک مورد)</Label>
              <Textarea
                rows={4}
                className="resize-none"
                {...form.register("featuresText")}
              />
              {form.formState.errors.featuresText ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.featuresText.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Cover URL</Label>
              <Input
                className="h-10 font-mono text-xs"
                dir="ltr"
                {...form.register("coverImg")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                className="h-10"
                dir="ltr"
                {...form.register("sortOrder", {
                  setValueAs: nullableNumber,
                })}
              />
            </div>

            <div className="space-y-3 rounded-lg border border-border/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="sp-active">فعال</Label>
                <Switch
                  id="sp-active"
                  checked={Boolean(isActive)}
                  onCheckedChange={(v) =>
                    form.setValue("isActive", v, { shouldDirty: true })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="sp-popular">محبوب</Label>
                <Switch
                  id="sp-popular"
                  checked={Boolean(isPopular)}
                  onCheckedChange={(v) =>
                    form.setValue("isPopular", v, { shouldDirty: true })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="sp-coach">درخواست مربی</Label>
                <Switch
                  id="sp-coach"
                  checked={Boolean(canRequestCoach)}
                  onCheckedChange={(v) =>
                    form.setValue("canRequestCoach", v, { shouldDirty: true })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="sp-progress">پیگیری پیشرفت</Label>
                <Switch
                  id="sp-progress"
                  checked={Boolean(canTrackProgress)}
                  onCheckedChange={(v) =>
                    form.setValue("canTrackProgress", v, { shouldDirty: true })
                  }
                />
              </div>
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
            <AlertDialogTitle>حذف پلن؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود. اگر اشتراک فعالی به آن وصل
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
