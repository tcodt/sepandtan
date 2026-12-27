/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Admin Subscription Plans
 * GET/POST /subscription/admin/plan · PUT/DELETE /subscription/admin/plan/{id}
 * AdminResponsiveSheet · PriceInput · ImageUploadField · DataTable
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  CreditCard,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Store,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { PriceInput } from "@/components/ui/price-input";
import {
  DataTable,
  DataTableColumnHeader,
  FilterChips,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminSubscriptionPlans,
  useCreateSubscriptionPlan,
  useUpdateSubscriptionPlan,
  useDeleteSubscriptionPlan,
} from "@/features/admin/subscription-plans/hooks/use-admin-subscription-plans";
import type {
  PlanAudienceType,
  SubscriptionPlanAdmin,
  SubscriptionPlanInput,
} from "@/features/admin/subscription-plans/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

function toSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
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

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

const formSchema = z.object({
  title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "اسلاگ الزامی است")
    .max(80)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "فقط حروف کوچک انگلیسی، عدد و خط تیره",
    ),
  type: z.enum(["USER", "COACH", "STORE"]),
  description: z.string().max(2000).optional(),
  featuresText: z.string().min(1, "حداقل یک ویژگی"),
  price: z.number().int().min(0, "حداقل ۰"),
  originalPrice: z.number().int().min(0).nullable().optional(),
  durationDays: z.number().int().min(1, "حداقل ۱ روز"),
  trialDays: z.number().int().min(0).nullable().optional(),
  aiPlanLimitPerMonth: z.number().int().min(0).nullable().optional(),
  aiChatLimitPerDay: z.number().int().min(0).nullable().optional(),
  canRequestCoach: z.boolean(),
  canTrackProgress: z.boolean(),
  isPopular: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).nullable().optional(),
  coverImg: z.string().optional().or(z.literal("")),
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

const TYPE_META: Record<
  PlanAudienceType,
  { label: string; icon: typeof Users }
> = {
  USER: { label: "کاربر", icon: Users },
  COACH: { label: "مربی", icon: UserCheck },
  STORE: { label: "فروشگاه", icon: Store },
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
      type: audience === "ALL" ? undefined : audience,
    }),
    [page, pageSize, search, audience],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminSubscriptionPlans(filters);
  const createMutation = useCreateSubscriptionPlan();
  const updateMutation = useUpdateSubscriptionPlan();
  const deleteMutation = useDeleteSubscriptionPlan();

  const items = data?.data ?? [];
  const total = data?.pagination?.total ?? items.length;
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
        type: (editing.type as PlanAudienceType) || "USER",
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

  const openEdit = useCallback((item: SubscriptionPlanAdmin) => {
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

  const onTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    form.setValue("title", title, { shouldDirty: true, shouldValidate: true });
    if (!slugTouched) {
      form.setValue("slug", toSlug(title), {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input: SubscriptionPlanInput = {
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
              <div className="flex items-center gap-2.5">
                {p.coverImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.coverImg}
                    alt=""
                    className="size-10 shrink-0 rounded-lg border border-border/50 object-cover"
                  />
                ) : (
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <CreditCard className="size-4 text-primary" />
                  </span>
                )}
                <div className="min-w-0 max-w-52">
                  <p className="truncate text-sm font-medium">{p.title}</p>
                  <p
                    className="truncate font-mono text-[11px] text-muted-foreground"
                    dir="ltr"
                  >
                    {p.slug}
                  </p>
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "type",
          header: "مخاطب",
          cell: ({ row }) => {
            const t = row.original.type as PlanAudienceType | null;
            if (!t || !TYPE_META[t]) {
              return <span className="text-xs text-muted-foreground">-</span>;
            }
            const meta = TYPE_META[t];
            const Icon = meta.icon;
            return (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <Icon className="size-3" />
                {meta.label}
              </Badge>
            );
          },
        }),
        col.display({
          id: "price",
          header: "قیمت",
          cell: ({ row }) => (
            <div className="text-xs tabular-nums">
              <p className="font-medium">{fa(row.original.price)} تومان</p>
              <p className="text-muted-foreground">
                {fa(row.original.durationDays)} روز
              </p>
            </div>
          ),
        }),
        col.display({
          id: "flags",
          header: "وضعیت",
          cell: ({ row }) => {
            const p = row.original;
            return (
              <div className="flex flex-wrap gap-1">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px]",
                    p.isActive
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "text-muted-foreground",
                  )}
                >
                  {p.isActive ? "فعال" : "غیرفعال"}
                </Badge>
                {p.isPopular ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-400"
                  >
                    <Sparkles className="me-0.5 size-3" />
                    محبوب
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
                  aria-label={`ویرایش ${item.title}`}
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
                  aria-label={`حذف ${item.title}`}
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
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <CreditCard className="size-5 text-primary" aria-hidden />
            پلن‌های اشتراک
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            تعریف پلن‌های دسترسی کاربر، مربی و فروشگاه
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
            پلن جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            بارگذاری پلن‌ها ممکن نشد. کمی بعد دوباره تلاش کنید.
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
          searchPlaceholder="جستجو بر اساس عنوان یا اسلاگ…"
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
                { id: "STORE", label: "فروشگاه" },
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

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش پلن" : "پلن جدید"}
        description="عنوان، اسلاگ، قیمت، مدت و حداقل یک ویژگی الزامی است"
        desktopWidthClassName="sm:max-w-lg"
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
            <Label>مخاطب</Label>
            <Select
              value={typeValue}
              onValueChange={(v) =>
                form.setValue("type", v as PlanAudienceType, {
                  shouldDirty: true,
                })
              }
              disabled={saving}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USER">کاربر</SelectItem>
                <SelectItem value="COACH">مربی</SelectItem>
                <SelectItem value="STORE">فروشگاه</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>قیمت (تومان)</Label>
              <Controller
                control={form.control}
                name="price"
                render={({ field }) => (
                  <PriceInput
                    value={field.value ?? 0}
                    onChange={field.onChange}
                    disabled={saving}
                    showWords
                  />
                )}
              />
              {form.formState.errors.price ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.price.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>قیمت قبلی (اختیاری)</Label>
              <Controller
                control={form.control}
                name="originalPrice"
                render={({ field }) => (
                  <PriceInput
                    value={field.value ?? 0}
                    onChange={(n) => field.onChange(n || null)}
                    disabled={saving}
                    showWords={false}
                  />
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>مدت (روز)</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                dir="ltr"
                {...form.register("durationDays", { valueAsNumber: true })}
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label>آزمایشی (روز)</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                dir="ltr"
                {...form.register("trialDays", {
                  setValueAs: (v) => (v === "" || v == null ? null : Number(v)),
                })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>سقف AI پلن / ماه</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                dir="ltr"
                {...form.register("aiPlanLimitPerMonth", {
                  setValueAs: (v) => (v === "" || v == null ? null : Number(v)),
                })}
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label>سقف چت AI / روز</Label>
              <Input
                type="number"
                inputMode="numeric"
                className="h-11 rounded-xl"
                dir="ltr"
                {...form.register("aiChatLimitPerDay", {
                  setValueAs: (v) => (v === "" || v == null ? null : Number(v)),
                })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>توضیح</Label>
            <Textarea
              rows={2}
              className="resize-none rounded-xl"
              {...form.register("description")}
              disabled={saving}
            />
          </div>

          <div className="space-y-1.5">
            <Label>ویژگی‌ها (هر خط یک مورد)</Label>
            <Textarea
              rows={4}
              className="resize-none rounded-xl"
              {...form.register("featuresText")}
              disabled={saving}
              placeholder={"مربی اختصاصی\nپشتیبانی روزانه"}
            />
            {form.formState.errors.featuresText ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.featuresText.message}
              </p>
            ) : null}
          </div>

          <Controller
            control={form.control}
            name="coverImg"
            render={({ field }) => (
              <ImageUploadField
                label="تصویر کاور"
                value={field.value || null}
                onChange={(url) => field.onChange(url ?? "")}
                useCase="THUMBNAIL"
                alt={form.getValues("title") || "کاور پلن"}
                disabled={saving}
              />
            )}
          />

          <div className="space-y-1.5">
            <Label>ترتیب نمایش</Label>
            <Input
              type="number"
              inputMode="numeric"
              className="h-11 rounded-xl"
              dir="ltr"
              {...form.register("sortOrder", {
                setValueAs: (v) => (v === "" || v == null ? null : Number(v)),
              })}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            {(
              [
                {
                  id: "isActive",
                  label: "فعال",
                  value: isActive,
                  onChange: (v: boolean) =>
                    form.setValue("isActive", v, { shouldDirty: true }),
                },
                {
                  id: "isPopular",
                  label: "محبوب",
                  value: isPopular,
                  onChange: (v: boolean) =>
                    form.setValue("isPopular", v, { shouldDirty: true }),
                },
                {
                  id: "canRequestCoach",
                  label: "امکان درخواست مربی",
                  value: canRequestCoach,
                  onChange: (v: boolean) =>
                    form.setValue("canRequestCoach", v, { shouldDirty: true }),
                },
                {
                  id: "canTrackProgress",
                  label: "پیگیری پیشرفت",
                  value: canTrackProgress,
                  onChange: (v: boolean) =>
                    form.setValue("canTrackProgress", v, {
                      shouldDirty: true,
                    }),
                },
              ] as const
            ).map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/50 px-3 py-2.5"
              >
                <Label htmlFor={row.id}>{row.label}</Label>
                <Switch
                  id={row.id}
                  checked={Boolean(row.value)}
                  onCheckedChange={row.onChange}
                  disabled={saving}
                />
              </div>
            ))}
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
            <AlertDialogTitle>حذف پلن؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود. اگر اشتراک فعالی به این پلن
              وصل باشد ممکن است سرور اجازه ندهد.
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
