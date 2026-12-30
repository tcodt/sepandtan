"use client";

/**
 * Admin Banners — GET/POST /banner · PUT/DELETE /banner/{id}
 * ImageUploadField · AdminResponsiveSheet · AlertDialog · useWatch
 * No native type=date/select · no form.watch()
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { ColorPickerField } from "@/components/shared/color-picker-field";
import { PersianDatePicker } from "@/components/shared/persian-date-picker";
import { BannerLivePreview } from "@/components/admin/banner-live-preview";
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminBanners,
  useCreateBanner,
  useDeleteBanner,
  useUpdateBanner,
} from "@/features/admin/banners/hooks/use-admin-banners";
import {
  BANNER_POSITIONS,
  BANNER_POSITION_LABELS,
  type AdminBanner,
  type BannerPosition,
  type UpsertBannerInput,
} from "@/features/admin/banners/types";
import {
  applyCelebrationPreset,
  celebrationSelectOptions,
} from "@/lib/iranian-celebrations";
import { currentJalaliYear } from "@/lib/jalali";

const PAGE_SIZE = 20;
const ACTIVE_ALL = "__all__";

const HEX_COLOR = z
  .string()
  .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, "رنگ HEX نامعتبر است");

const formSchema = z
  .object({
    title: z.string().trim().min(2, "حداقل ۲ کاراکتر").max(120),
    image: z.string().trim().min(1, "تصویر دسکتاپ الزامی است"),
    imageMobile: z.string(),
    subtitle: z.string().max(300),
    link: z.string().max(500),
    ctaText: z.string().max(80),
    ctaColor: HEX_COLOR,
    ctaBg: HEX_COLOR,
    campaign: z.string().max(120),
    position: z.array(z.string()).min(1, "حداقل یک موقعیت را انتخاب کنید"),
    /** z.number only — z.coerce breaks zodResolver FormValues */
    sortOrder: z.number().int().min(0).max(9999),
    isActive: z.boolean(),
    startsAt: z.string(),
    endsAt: z.string(),
  })
  .superRefine((val, ctx) => {
    if (val.startsAt && val.endsAt) {
      const a = Date.parse(val.startsAt);
      const b = Date.parse(val.endsAt);
      if (Number.isFinite(a) && Number.isFinite(b) && a > b) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "پایان باید بعد از شروع باشد",
          path: ["endsAt"],
        });
      }
    }
  });

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = {
  title: "",
  image: "",
  imageMobile: "",
  subtitle: "",
  link: "",
  ctaText: "",
  ctaColor: "#ffffff",
  ctaBg: "#ff5722",
  campaign: "",
  position: ["HOME"],
  sortOrder: 0,
  isActive: true,
  startsAt: "",
  endsAt: "",
};

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function normalizeHex(value: string | undefined | null, fallback: string) {
  const v = (value ?? "").trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(v)) {
    const r = v[1];
    const g = v[2];
    const b = v[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

const col = createDataTableColumnHelper<AdminBanner>();

export default function AdminBannersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [activeFilter, setActiveFilter] = useState<string>(ACTIVE_ALL);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBanner | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBanner | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  const titleId = useId();
  const linkId = useId();
  const campaignId = useId();
  const sortId = useId();
  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "desc" as const,
      search: search || undefined,
      isActive:
        activeFilter === ACTIVE_ALL ? undefined : activeFilter === "true",
    }),
    [page, pageSize, search, activeFilter],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminBanners(filters);
  const createMutation = useCreateBanner();
  const updateMutation = useUpdateBanner();
  const deleteMutation = useDeleteBanner();

  const banners = data?.data ?? [];
  const total = data?.pagination?.total ?? banners.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const isDirty = form.formState.isDirty;
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const positions = useWatch({ control: form.control, name: "position" });
  const desktopImage = useWatch({ control: form.control, name: "image" });
  const mobileImage = useWatch({ control: form.control, name: "imageMobile" });
  const previewTitle = useWatch({ control: form.control, name: "title" });
  const previewSubtitle = useWatch({ control: form.control, name: "subtitle" });
  const previewLink = useWatch({ control: form.control, name: "link" });
  const previewCtaText = useWatch({ control: form.control, name: "ctaText" });
  const previewCtaColor = useWatch({ control: form.control, name: "ctaColor" });
  const previewCtaBg = useWatch({ control: form.control, name: "ctaBg" });
  const previewCampaign = useWatch({ control: form.control, name: "campaign" });
  const previewStartsAt = useWatch({ control: form.control, name: "startsAt" });
  const previewEndsAt = useWatch({ control: form.control, name: "endsAt" });

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        title: editing.title,
        image: editing.image,
        imageMobile: editing.imageMobile ?? "",
        subtitle: editing.subtitle ?? "",
        link: editing.link ?? "",
        ctaText: editing.ctaText ?? "",
        ctaColor: editing.ctaColor ?? "#ffffff",
        ctaBg: editing.ctaBg ?? "#ff5722",
        campaign: editing.campaign ?? "",
        position: editing.position.length ? editing.position : ["HOME"],
        sortOrder: editing.sortOrder ?? 0,
        isActive: editing.isActive,
        /** Store ISO in form; PersianDatePicker displays Jalali */
        startsAt: editing.startsAt ?? "",
        endsAt: editing.endsAt ?? "",
      });
    } else {
      form.reset(EMPTY);
    }
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: AdminBanner) => {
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

  const togglePosition = (pos: BannerPosition, checked: boolean) => {
    const current = (positions ?? []) as string[];
    const next = checked
      ? Array.from(new Set([...current, pos]))
      : current.filter((p) => p !== pos);
    form.setValue("position", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input: UpsertBannerInput = {
      title: values.title.trim(),
      image: values.image.trim(),
      imageMobile: values.imageMobile.trim() || null,
      subtitle: values.subtitle.trim() || null,
      link: values.link.trim() || null,
      ctaText: values.ctaText.trim() || null,
      ctaColor: normalizeHex(values.ctaColor, "#ffffff"),
      ctaBg: normalizeHex(values.ctaBg, "#ff5722"),
      campaign: values.campaign.trim() || null,
      position: values.position as BannerPosition[],
      sortOrder: values.sortOrder,
      isActive: values.isActive,
      startsAt: values.startsAt.trim() || null,
      endsAt: values.endsAt.trim() || null,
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
          id: "banner",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="بنر" />
          ),
          cell: ({ row }) => {
            const b = row.original;
            return (
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.image}
                  alt=""
                  className="size-12 shrink-0 rounded-lg border border-border/50 object-cover"
                />
                <div className="min-w-0 max-w-56">
                  <p className="truncate text-sm font-medium">{b.title}</p>
                  {b.campaign ? (
                    <p className="truncate text-[11px] text-muted-foreground">
                      {b.campaign}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        col.display({
          id: "positions",
          header: "موقعیت",
          cell: ({ row }) => (
            <div className="flex max-w-40 flex-wrap gap-1">
              {row.original.position.map((p) => (
                <Badge
                  key={p}
                  variant="secondary"
                  className="text-[10px] font-normal"
                >
                  {BANNER_POSITION_LABELS[p] ?? p}
                </Badge>
              ))}
            </div>
          ),
        }),
        col.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) =>
            row.original.isActive ? (
              <Badge className="text-[10px]">فعال</Badge>
            ) : (
              <Badge variant="outline" className="text-[10px]">
                غیرفعال
              </Badge>
            ),
        }),
        col.display({
          id: "sort",
          header: "ترتیب",
          cell: ({ row }) => (
            <span className="tabular-nums text-xs text-muted-foreground">
              {fa(row.original.sortOrder)}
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
      ]) as AppColumnDef<AdminBanner>[],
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
            <ImageIcon className="size-5 text-primary" aria-hidden />
            بنرها
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            کمپین، جشنواره و بنرهای موقعیتی سایت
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
            بنر جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت بنرها ناموفق بود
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
          data={banners}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          isFetching={isFetching}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="جستجو عنوان یا زیرعنوان…"
          toolbarRight={
            <div className="flex items-center gap-2">
              <Select
                value={activeFilter}
                onValueChange={(v) => {
                  setActiveFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className="h-9 w-32.5 rounded-lg"
                  aria-label="فیلتر وضعیت"
                >
                  <SelectValue placeholder="وضعیت" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value={ACTIVE_ALL}>همه</SelectItem>
                  <SelectItem value="true">فعال</SelectItem>
                  <SelectItem value="false">غیرفعال</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs tabular-nums text-muted-foreground">
                {fa(total)} بنر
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
          emptyTitle="بنری ثبت نشده"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش بنر" : "بنر جدید"}
        description="عنوان، تصویر و حداقل یک موقعیت الزامی است"
        desktopWidthClassName="w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl"
        bodyClassName="pb-6"
        contentClassName="max-sm:max-h-[94dvh]"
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
          <BannerLivePreview
            values={{
              title: previewTitle ?? "",
              image: desktopImage ?? "",
              imageMobile: mobileImage ?? "",
              subtitle: previewSubtitle ?? "",
              link: previewLink ?? "",
              ctaText: previewCtaText ?? "",
              ctaColor: previewCtaColor ?? "#ffffff",
              ctaBg: previewCtaBg ?? "#0f172a",
              campaign: previewCampaign ?? "",
              position: (positions as string[]) ?? [],
              isActive: Boolean(isActive),
              startsAt: previewStartsAt ?? "",
              endsAt: previewEndsAt ?? "",
            }}
          />
          {!editing ? (
            <div className="space-y-1.5 rounded-xl border border-dashed border-border/70 bg-muted/15 p-3">
              <Label>پر کردن از مناسبت ایرانی</Label>
              <Select
                onValueChange={(id) => {
                  const applied = applyCelebrationPreset(
                    id,
                    currentJalaliYear(),
                  );
                  if (!applied) return;
                  form.setValue("title", applied.title, { shouldDirty: true });
                  form.setValue("campaign", applied.campaign, {
                    shouldDirty: true,
                  });
                  form.setValue("subtitle", applied.subtitle, {
                    shouldDirty: true,
                  });
                  form.setValue("ctaText", applied.ctaText, {
                    shouldDirty: true,
                  });
                  form.setValue("link", applied.link, { shouldDirty: true });
                  form.setValue("position", applied.position, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                  form.setValue("ctaColor", applied.ctaColor, {
                    shouldDirty: true,
                  });
                  form.setValue("ctaBg", applied.ctaBg, { shouldDirty: true });
                  form.setValue("sortOrder", applied.sortOrder, {
                    shouldDirty: true,
                  });
                  form.setValue("startsAt", applied.startsAt, {
                    shouldDirty: true,
                  });
                  form.setValue("endsAt", applied.endsAt, {
                    shouldDirty: true,
                  });
                  form.setValue("isActive", true, { shouldDirty: true });
                }}
                disabled={saving}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="انتخاب مناسبت…" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {celebrationSelectOptions().map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                عنوان، کمپین، تاریخ شمسی و CTA پر می‌شود. تصویر را جدا آپلود
                کنید. مناسبت‌های قمری (مثل فطر) را در صورت نیاز اصلاح کنید.
              </p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor={titleId}>عنوان</Label>
            <Input
              id={titleId}
              className="h-11 rounded-xl"
              disabled={saving}
              {...form.register("title")}
            />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={campaignId}>کمپین</Label>
            <Input
              id={campaignId}
              className="h-11 rounded-xl"
              placeholder="جشنواره نوروز"
              disabled={saving}
              {...form.register("campaign")}
            />
          </div>

          {/*
            Swagger: image (required desktop) + imageMobile (optional).
            Two uploaders are intentional — different crop for mobile vs desktop.
          */}
          <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/15 p-3 sm:p-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">تصاویر بنر</p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                تصویر دسکتاپ الزامی است. تصویر موبایل اختیاری است؛ اگر خالی
                بماند همان تصویر دسکتاپ در موبایل هم استفاده می‌شود. نسبت
                پیشنهادی دسکتاپ حدود ۲۱:۹ و موبایل نزدیک ۴:۵ یا ۱۶:۹ عمودی‌تر
                است.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Controller
                  control={form.control}
                  name="image"
                  render={({ field }) => (
                    <ImageUploadField
                      label="دسکتاپ (الزامی)"
                      value={field.value || null}
                      onChange={(url) => field.onChange(url ?? "")}
                      useCase="MAINS"
                      alt={form.getValues("title") || "بنر دسکتاپ"}
                      disabled={saving}
                    />
                  )}
                />
                {form.formState.errors.image ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.image.message}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    برای نمایش در صفحات عریض
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Controller
                  control={form.control}
                  name="imageMobile"
                  render={({ field }) => (
                    <ImageUploadField
                      label="موبایل (اختیاری)"
                      value={field.value || null}
                      onChange={(url) => field.onChange(url ?? "")}
                      useCase="MAINS"
                      alt={form.getValues("title") || "بنر موبایل"}
                      disabled={saving}
                    />
                  )}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg text-xs"
                    disabled={
                      saving ||
                      !desktopImage?.trim() ||
                      desktopImage.trim() === (mobileImage ?? "").trim()
                    }
                    onClick={() => {
                      if (!desktopImage?.trim()) return;
                      form.setValue("imageMobile", desktopImage.trim(), {
                        shouldDirty: true,
                      });
                    }}
                  >
                    کپی از دسکتاپ
                  </Button>
                  {mobileImage?.trim() ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 rounded-lg text-xs text-muted-foreground"
                      disabled={saving}
                      onClick={() =>
                        form.setValue("imageMobile", "", { shouldDirty: true })
                      }
                    >
                      پاک کردن موبایل
                    </Button>
                  ) : null}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  خالی بماند تا همان تصویر دسکتاپ در موبایل استفاده شود
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>زیرعنوان</Label>
            <Textarea
              className="min-h-18 rounded-xl"
              disabled={saving}
              {...form.register("subtitle")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={linkId}>لینک مقصد</Label>
            <Input
              id={linkId}
              className="h-11 rounded-xl font-mono text-xs"
              dir="ltr"
              placeholder="/products یا https://…"
              disabled={saving}
              {...form.register("link")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>متن دکمه</Label>
            <Input
              className="h-11 rounded-xl"
              disabled={saving}
              {...form.register("ctaText")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="ctaColor"
              render={({ field }) => (
                <ColorPickerField
                  label="رنگ متن CTA"
                  value={field.value}
                  onChange={(hex) => field.onChange(hex)}
                  disabled={saving}
                />
              )}
            />
            <Controller
              control={form.control}
              name="ctaBg"
              render={({ field }) => (
                <ColorPickerField
                  label="رنگ پس‌زمینه CTA"
                  value={field.value}
                  onChange={(hex) => field.onChange(hex)}
                  disabled={saving}
                />
              )}
            />
          </div>
          {(form.formState.errors.ctaColor || form.formState.errors.ctaBg) && (
            <p className="text-xs text-destructive">رنگ CTA نامعتبر است</p>
          )}

          <div className="space-y-2">
            <Label>موقعیت نمایش</Label>
            <div className="grid grid-cols-2 gap-1.5 xs:gap-2 sm:grid-cols-3 sm:gap-2">
              {BANNER_POSITIONS.map((pos) => {
                const checked = (positions ?? []).includes(pos);
                return (
                  <label
                    key={pos}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border/60 px-2.5 py-2 text-xs"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => togglePosition(pos, v === true)}
                      disabled={saving}
                    />
                    <span>{BANNER_POSITION_LABELS[pos]}</span>
                  </label>
                );
              })}
            </div>
            {form.formState.errors.position ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.position.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={sortId}>ترتیب نمایش</Label>
              <Controller
                control={form.control}
                name="sortOrder"
                render={({ field }) => (
                  <Input
                    id={sortId}
                    type="number"
                    min={0}
                    max={9999}
                    className="h-11 rounded-xl"
                    disabled={saving}
                    value={Number.isFinite(field.value) ? field.value : 0}
                    onChange={(e) => {
                      const n = e.target.valueAsNumber;
                      field.onChange(Number.isFinite(n) ? n : 0);
                    }}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                  />
                )}
              />
              {form.formState.errors.sortOrder ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.sortOrder.message}
                </p>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2 sm:mt-6">
              <div>
                <p className="text-sm font-medium">فعال</p>
                <p className="text-[11px] text-muted-foreground">
                  فقط بنرهای فعال در سایت نمایش داده می‌شوند
                </p>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={(v) =>
                  form.setValue("isActive", v, { shouldDirty: true })
                }
                disabled={saving}
                aria-label="فعال بودن بنر"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
            <Controller
              control={form.control}
              name="startsAt"
              render={({ field }) => (
                <PersianDatePicker
                  label="شروع نمایش"
                  mode="start"
                  value={field.value || null}
                  onChange={(iso) => field.onChange(iso ?? "")}
                  disabled={saving}
                  hint="خالی = بدون محدودیت شروع · ذخیره به‌صورت ISO"
                />
              )}
            />
            <Controller
              control={form.control}
              name="endsAt"
              render={({ field }) => (
                <PersianDatePicker
                  label="پایان نمایش"
                  mode="end"
                  value={field.value || null}
                  onChange={(iso) => field.onChange(iso ?? "")}
                  disabled={saving}
                  hint="خالی = بدون محدودیت پایان · ذخیره به‌صورت ISO"
                />
              )}
            />
          </div>
          {form.formState.errors.endsAt ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.endsAt.message}
            </p>
          ) : null}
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
            <AlertDialogTitle>حذف بنر؟</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» برای همیشه حذف می‌شود.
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
