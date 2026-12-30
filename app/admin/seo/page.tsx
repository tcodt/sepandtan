"use client";

/**
 * Admin SEO — GET/POST /seo · PUT/DELETE /seo/{id}
 * DataTable · AdminResponsiveSheet · ImageUploadField · AlertDialog · useWatch
 * Footer links via showInFooter + sortOrder (not setting domain)
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  FileSearch,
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
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  type AppColumnDef,
} from "@/components/shared/data-table";
import {
  useAdminSeo,
  useCreateSeo,
  useDeleteSeo,
  useUpdateSeo,
} from "@/features/admin/seo/hooks/use-admin-seo";
import type { AdminSeo, UpsertSeoInput } from "@/features/admin/seo/types";

const PAGE_SIZE = 20;
const FILTER_ALL = "__all__";

const formSchema = z.object({
  pagePath: z
    .string()
    .trim()
    .min(1, "مسیر الزامی است")
    .max(200)
    .refine((v) => v.startsWith("/"), "مسیر باید با / شروع شود"),
  pageTitle: z.string().max(200),
  content: z.string(),
  isPublished: z.boolean(),
  showInFooter: z.boolean(),
  /** z.number only — z.coerce breaks zodResolver FormValues (unknown vs number) */
  sortOrder: z.number().int().min(0).max(9999),
  title: z.string().max(200),
  description: z.string().max(500),
  keywords: z.string().max(300),
  ogTitle: z.string().max(200),
  ogDescription: z.string().max(500),
  ogImage: z.string(),
  canonical: z.string().max(500),
  jsonLdText: z.string(),
  noIndex: z.boolean(),
  noFollow: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = {
  pagePath: "/",
  pageTitle: "",
  content: "",
  isPublished: true,
  showInFooter: false,
  sortOrder: 0,
  title: "",
  description: "",
  keywords: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  canonical: "",
  jsonLdText: "",
  noIndex: false,
  noFollow: false,
};

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function parseJsonLdText(
  text: string | undefined,
): Record<string, unknown> | null {
  const t = text?.trim();
  if (!t) return null;
  try {
    const parsed = JSON.parse(t) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

const col = createDataTableColumnHelper<AdminSeo>();

export default function AdminSeoPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [publishedFilter, setPublishedFilter] = useState(FILTER_ALL);
  const [footerFilter, setFooterFilter] = useState(FILTER_ALL);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminSeo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminSeo | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  const pathId = useId();
  const pageTitleId = useId();
  const metaTitleId = useId();
  const sortId = useId();

  const filters = useMemo(
    () => ({
      page,
      limit: pageSize,
      order: "asc" as const,
      search: search || undefined,
      isPublished:
        publishedFilter === FILTER_ALL ? undefined : publishedFilter === "true",
      showInFooter:
        footerFilter === FILTER_ALL ? undefined : footerFilter === "true",
    }),
    [page, pageSize, search, publishedFilter, footerFilter],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useAdminSeo(filters);
  const createMutation = useCreateSeo();
  const updateMutation = useUpdateSeo();
  const deleteMutation = useDeleteSeo();

  const items = data?.data ?? [];
  const total = data?.pagination?.total ?? items.length;
  const saving = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: EMPTY,
  });

  const isDirty = form.formState.isDirty;
  const isPublished = useWatch({ control: form.control, name: "isPublished" });
  const showInFooter = useWatch({
    control: form.control,
    name: "showInFooter",
  });
  const noIndex = useWatch({ control: form.control, name: "noIndex" });
  const noFollow = useWatch({ control: form.control, name: "noFollow" });

  useEffect(() => {
    if (!editorOpen) return;
    if (editing) {
      form.reset({
        pagePath: editing.pagePath,
        pageTitle: editing.pageTitle ?? "",
        content: editing.content ?? "",
        isPublished: editing.isPublished,
        showInFooter: editing.showInFooter,
        sortOrder: editing.sortOrder ?? 0,
        title: editing.title ?? "",
        description: editing.description ?? "",
        keywords: editing.keywords ?? "",
        ogTitle: editing.ogTitle ?? "",
        ogDescription: editing.ogDescription ?? "",
        ogImage: editing.ogImage ?? "",
        canonical: editing.canonical ?? "",
        jsonLdText: editing.jsonLd
          ? JSON.stringify(editing.jsonLd, null, 2)
          : "",
        noIndex: editing.noIndex,
        noFollow: editing.noFollow,
      });
    } else {
      form.reset(EMPTY);
    }
  }, [editorOpen, editing, form]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setEditorOpen(true);
  }, []);

  const openEdit = useCallback((item: AdminSeo) => {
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
    const jsonLd = parseJsonLdText(values.jsonLdText);
    if (values.jsonLdText.trim() && !jsonLd) {
      form.setError("jsonLdText", { message: "JSON-LD نامعتبر است" });
      return;
    }

    const input: UpsertSeoInput = {
      pagePath: values.pagePath.trim(),
      pageTitle: values.pageTitle.trim() || null,
      content: values.content.trim() || null,
      isPublished: values.isPublished,
      showInFooter: values.showInFooter,
      sortOrder: values.sortOrder,
      title: values.title.trim() || null,
      description: values.description.trim() || null,
      keywords: values.keywords.trim() || null,
      ogTitle: values.ogTitle.trim() || null,
      ogDescription: values.ogDescription.trim() || null,
      ogImage: values.ogImage.trim() || null,
      canonical: values.canonical.trim() || null,
      jsonLd,
      noIndex: values.noIndex,
      noFollow: values.noFollow,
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
          id: "path",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="مسیر / عنوان" />
          ),
          cell: ({ row }) => {
            const s = row.original;
            return (
              <div className="min-w-0 max-w-56">
                <code className="font-mono text-[11px] text-primary" dir="ltr">
                  {s.pagePath}
                </code>
                <p className="mt-0.5 truncate text-sm font-medium">
                  {s.pageTitle || s.title || "بدون عنوان"}
                </p>
              </div>
            );
          },
        }),
        col.display({
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => (
            <div className="flex flex-wrap gap-1">
              {row.original.isPublished ? (
                <Badge className="text-[10px]">منتشر</Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">
                  پیش‌نویس
                </Badge>
              )}
              {row.original.showInFooter ? (
                <Badge variant="secondary" className="text-[10px]">
                  فوتر
                </Badge>
              ) : null}
              {row.original.noIndex ? (
                <Badge variant="outline" className="text-[10px]">
                  noIndex
                </Badge>
              ) : null}
            </div>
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
                  aria-label={`ویرایش ${item.pagePath}`}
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
                  aria-label={`حذف ${item.pagePath}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          },
        }),
      ]) as AppColumnDef<AdminSeo>[],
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
            <FileSearch className="size-5 text-primary" aria-hidden />
            سئو و صفحات
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            متا، محتوای Markdown و لینک‌های فوتر سایت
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
            صفحه جدید
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-10 text-center">
          <AlertTriangle className="size-6 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            دریافت SEO ناموفق بود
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
          searchPlaceholder="جستجو مسیر، عنوان یا توضیحات…"
          toolbarRight={
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={publishedFilter}
                onValueChange={(v) => {
                  setPublishedFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className="h-9 w-30 rounded-lg"
                  aria-label="فیلتر انتشار"
                >
                  <SelectValue placeholder="انتشار" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value={FILTER_ALL}>همه</SelectItem>
                  <SelectItem value="true">منتشر</SelectItem>
                  <SelectItem value="false">پیش‌نویس</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={footerFilter}
                onValueChange={(v) => {
                  setFooterFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className="h-9 w-30 rounded-lg"
                  aria-label="فیلتر فوتر"
                >
                  <SelectValue placeholder="فوتر" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  <SelectItem value={FILTER_ALL}>همه</SelectItem>
                  <SelectItem value="true">در فوتر</SelectItem>
                  <SelectItem value="false">خارج فوتر</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs tabular-nums text-muted-foreground">
                {fa(total)} صفحه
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
          emptyTitle="صفحه‌ای ثبت نشده"
          onRowClick={(row) => openEdit(row.original)}
        />
      )}

      <AdminResponsiveSheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={editing ? "ویرایش SEO" : "صفحه SEO جدید"}
        description="مسیر یکتا الزامی است؛ فوتر با showInFooter کنترل می‌شود"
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
            <Label htmlFor={pathId}>مسیر صفحه</Label>
            <Input
              id={pathId}
              className="h-11 rounded-xl font-mono text-xs"
              dir="ltr"
              placeholder="/about"
              disabled={saving}
              {...form.register("pagePath")}
            />
            {form.formState.errors.pagePath ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.pagePath.message}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                مثال: /about · /terms · /privacy
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={pageTitleId}>عنوان نمایشی</Label>
            <Input
              id={pageTitleId}
              className="h-11 rounded-xl"
              disabled={saving}
              {...form.register("pageTitle")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>محتوای صفحه (Markdown)</Label>
            <Textarea
              className="min-h-30 rounded-xl font-mono text-xs"
              dir="auto"
              placeholder="## درباره سپندتن&#10;&#10;متن صفحه…"
              disabled={saving}
              {...form.register("content")}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">منتشر شده</p>
                <p className="text-[11px] text-muted-foreground">
                  قابل مشاهده برای عموم
                </p>
              </div>
              <Switch
                checked={isPublished}
                onCheckedChange={(v) =>
                  form.setValue("isPublished", v, { shouldDirty: true })
                }
                disabled={saving}
                aria-label="انتشار"
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">نمایش در فوتر</p>
                <p className="text-[11px] text-muted-foreground">
                  لینک در فوتر سایت
                </p>
              </div>
              <Switch
                checked={showInFooter}
                onCheckedChange={(v) =>
                  form.setValue("showInFooter", v, { shouldDirty: true })
                }
                disabled={saving}
                aria-label="نمایش در فوتر"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={sortId}>ترتیب فوتر</Label>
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

          <div className="space-y-1.5 border-t border-border/50 pt-3">
            <p className="text-sm font-semibold">متا و موتور جستجو</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={metaTitleId}>Title Tag</Label>
            <Input
              id={metaTitleId}
              className="h-11 rounded-xl"
              disabled={saving}
              {...form.register("title")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Meta Description</Label>
            <Textarea
              className="min-h-18 rounded-xl"
              disabled={saving}
              {...form.register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>کلمات کلیدی</Label>
            <Input
              className="h-11 rounded-xl"
              placeholder="تناسب اندام, مربی, برنامه ورزشی"
              disabled={saving}
              {...form.register("keywords")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Canonical</Label>
            <Input
              className="h-11 rounded-xl font-mono text-xs"
              dir="ltr"
              placeholder="https://sepandtan.vercel.app/about"
              disabled={saving}
              {...form.register("canonical")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>OG Title</Label>
            <Input
              className="h-11 rounded-xl"
              disabled={saving}
              {...form.register("ogTitle")}
            />
          </div>

          <div className="space-y-1.5">
            <Label>OG Description</Label>
            <Textarea
              className="min-h-16 rounded-xl"
              disabled={saving}
              {...form.register("ogDescription")}
            />
          </div>

          <Controller
            control={form.control}
            name="ogImage"
            render={({ field }) => (
              <ImageUploadField
                label="OG Image"
                value={field.value || null}
                onChange={(url) => field.onChange(url ?? "")}
                useCase="MAINS"
                alt="تصویر اشتراک‌گذاری"
                disabled={saving}
              />
            )}
          />

          <div className="space-y-1.5">
            <Label>JSON-LD</Label>
            <Textarea
              className="min-h-25 rounded-xl font-mono text-xs"
              dir="ltr"
              placeholder='{"@context":"https://schema.org","@type":"WebPage"}'
              disabled={saving}
              {...form.register("jsonLdText")}
            />
            {form.formState.errors.jsonLdText ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.jsonLdText.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">noIndex</p>
                <p className="text-[11px] text-muted-foreground">ایندکس نشود</p>
              </div>
              <Switch
                checked={noIndex}
                onCheckedChange={(v) =>
                  form.setValue("noIndex", v, { shouldDirty: true })
                }
                disabled={saving}
                aria-label="noIndex"
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">noFollow</p>
                <p className="text-[11px] text-muted-foreground">
                  لینک‌ها دنبال نشوند
                </p>
              </div>
              <Switch
                checked={noFollow}
                onCheckedChange={(v) =>
                  form.setValue("noFollow", v, { shouldDirty: true })
                }
                disabled={saving}
                aria-label="noFollow"
              />
            </div>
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
            <AlertDialogTitle>حذف SEO؟</AlertDialogTitle>
            <AlertDialogDescription>
              مسیر «{deleteTarget?.pagePath}» و متای آن حذف می‌شود.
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
