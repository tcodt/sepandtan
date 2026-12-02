"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Search, X, Check, Info } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCategorySelector } from "@/features/catalog/categories/hooks";
import type { AttributeDefinition } from "@/features/admin/attribute-definitions/types";

/* -------------------------------------------------------------------------- */
/* Schema                                                                     */
/* -------------------------------------------------------------------------- */

const formSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2, "حداقل ۲ کاراکتر")
    .max(64, "حداکثر ۶۴ کاراکتر")
    .regex(
      /^[a-z][a-z0-9_]*$/,
      "فقط حروف کوچک انگلیسی، عدد و زیرخط — باید با حرف شروع شود",
    )
    .refine((v) => !v.includes("__"), "زیرخط تکراری مجاز نیست"),
  label: z
    .string()
    .trim()
    .min(2, "حداقل ۲ کاراکتر")
    .max(80, "حداکثر ۸۰ کاراکتر"),
  categoryIds: z.array(z.string()).default([]),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: AttributeDefinition | null;
  saving: boolean;
  onSubmit: (values: FormOutput) => Promise<void>;
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

export function AttributeDefinitionFormDialog({
  open,
  onOpenChange,
  editing,
  saving,
  onSubmit,
}: Props) {
  const { data: categories = [], isLoading: categoriesLoading } =
    useCategorySelector(false);

  const [keyTouched, setKeyTouched] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");

  const keyId = useId();
  const keyErrorId = useId();
  const labelId = useId();
  const labelErrorId = useId();
  const categorySearchId = useId();

  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues: { key: "", label: "", categoryIds: [] },
  });

  const labelValue = useWatch({ control: form.control, name: "label" }) ?? "";
  const keyValue = useWatch({ control: form.control, name: "key" }) ?? "";
  const watchedSelectedIds = useWatch({
    control: form.control,
    name: "categoryIds",
  });
  const selectedIds = useMemo(
    () => watchedSelectedIds ?? [],
    [watchedSelectedIds],
  );

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.reset({
        key: editing.key,
        label: editing.label,
        categoryIds: editing.category.map((c) => c.id),
      });
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setKeyTouched(true);
    } else {
      form.reset({ key: "", label: "", categoryIds: [] });
      setKeyTouched(false);
    }
    setCategorySearch("");
  }, [open, editing, form]);

  useEffect(() => {
    if (editing || keyTouched) return;
    const next = toKey(labelValue);
    if (next.length >= 2 && next !== keyValue) {
      form.setValue("key", next, { shouldDirty: true });
    }
  }, [labelValue, keyTouched, editing, keyValue, form]);

  const title = editing ? "ویرایش تعریف ویژگی" : "تعریف ویژگی جدید";

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ id: c.id, label: c.name })),
    [categories],
  );

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return categoryOptions;
    return categoryOptions.filter((c) => c.label.toLowerCase().includes(q));
  }, [categoryOptions, categorySearch]);

  const selectedCategoryMeta = useMemo(
    () => categoryOptions.filter((c) => selectedIds.includes(c.id)),
    [categoryOptions, selectedIds],
  );

  const toggleCategory = (id: string, checked: boolean) => {
    const current = form.getValues("categoryIds") ?? [];
    const next = checked ? [...current, id] : current.filter((x) => x !== id);
    form.setValue("categoryIds", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const clearCategories = () => {
    form.setValue("categoryIds", [], {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const selectAllVisible = () => {
    const current = form.getValues("categoryIds") ?? [];
    const ids = filteredCategories.map((c) => c.id);
    const merged = Array.from(new Set([...current, ...ids]));
    form.setValue("categoryIds", merged, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        className={cn(
          "flex w-[calc(100vw-1.5rem)] max-w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden p-4 sm:w-full sm:max-w-md",
          "max-h-[90dvh] sm:max-h-[calc(100dvh-3rem)]",
          "border-border shadow-xl ring-1 ring-black/5 dark:ring-white/10",
          "[scrollbar-color:transparent_transparent] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-transparent",
        )}
      >
        <DialogHeader className="shrink-0 space-y-1.5 border-b border-border px-4 py-3.5 text-start sm:px-6 sm:py-4">
          <DialogTitle className="text-start text-base font-semibold tracking-tight sm:text-lg">
            {title}
          </DialogTitle>
          <DialogDescription className="text-start text-xs leading-relaxed sm:text-sm">
            {editing
              ? "برچسب را می‌توانید تغییر دهید؛ کلید شناسه یکتای API است."
              : "یک ویژگی محصول تعریف کنید (مثل «سایز» یا «جنس») تا در ساخت تنوع محصول قابل استفاده باشد."}
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
          onSubmit={form.handleSubmit(async (values) => {
            await onSubmit(values);
          })}
          noValidate
          aria-busy={saving}
        >
          {/* Bounded scroll container: works reliably on mobile & desktop */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            <div className="space-y-4">
              {/* Label */}
              <div className="min-w-0 space-y-2">
                <Label htmlFor={labelId}>برچسب نمایشی (فارسی)</Label>
                <Input
                  id={labelId}
                  placeholder="مثلاً سایز"
                  disabled={saving}
                  aria-invalid={!!form.formState.errors.label}
                  aria-describedby={
                    form.formState.errors.label
                      ? labelErrorId
                      : `${labelId}-hint`
                  }
                  className="w-full min-w-0"
                  {...form.register("label")}
                />
                {form.formState.errors.label ? (
                  <p
                    id={labelErrorId}
                    className="text-xs text-destructive"
                    role="alert"
                    aria-live="polite"
                  >
                    {form.formState.errors.label.message}
                  </p>
                ) : (
                  <p
                    id={`${labelId}-hint`}
                    className="text-[11px] leading-relaxed text-muted-foreground"
                  >
                    این متن در فروشگاه به مشتری نمایش داده می‌شود.
                  </p>
                )}
              </div>

              {/* Key */}
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor={keyId}>کلید (انگلیسی، یکتا)</Label>
                  {!editing && keyTouched && (
                    <button
                      type="button"
                      onClick={() => {
                        setKeyTouched(false);
                        const next = toKey(labelValue);
                        if (next.length >= 2) {
                          form.setValue("key", next, { shouldDirty: true });
                        }
                      }}
                      className="rounded text-[11px] text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      همگام‌سازی از برچسب
                    </button>
                  )}
                </div>
                <Input
                  id={keyId}
                  dir="ltr"
                  className="w-full min-w-0 font-mono text-sm"
                  placeholder="size"
                  disabled={saving}
                  aria-invalid={!!form.formState.errors.key}
                  aria-describedby={
                    form.formState.errors.key ? keyErrorId : `${keyId}-hint`
                  }
                  {...form.register("key", {
                    onChange: () => setKeyTouched(true),
                  })}
                />
                {form.formState.errors.key ? (
                  <p
                    id={keyErrorId}
                    className="text-xs text-destructive"
                    role="alert"
                    aria-live="polite"
                  >
                    {form.formState.errors.key.message}
                  </p>
                ) : (
                  <div id={`${keyId}-hint`} className="space-y-1">
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      شناسه یکتای API. حروف کوچک انگلیسی، عدد، و زیرخط — مثال:{" "}
                      <code
                        dir="ltr"
                        className="inline-block rounded bg-muted px-1 py-0.5 font-mono text-[10px]"
                      >
                        fabric_type
                      </code>
                    </p>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      پس از ساخت قابل تغییر نیست؛ ممکن است داده‌های وابسته خراب
                      شود.
                    </p>
                  </div>
                )}
              </div>

              {/* Categories */}
              <div className="min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <Label>دسته‌بندی‌های مرتبط (اختیاری)</Label>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      اگر خالی بگذارید، ویژگی برای همه دسته‌ها در دسترس است.
                    </p>
                  </div>
                  {selectedCategoryMeta.length > 0 && (
                    <button
                      type="button"
                      onClick={clearCategories}
                      disabled={saving}
                      className="shrink-0 rounded text-[11px] text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                    >
                      پاک کردن (
                      {selectedCategoryMeta.length.toLocaleString("fa-IR")})
                    </button>
                  )}
                </div>

                {selectedCategoryMeta.length > 0 && (
                  <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto py-0.5">
                    {selectedCategoryMeta.map((c) => (
                      <span
                        key={c.id}
                        className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary"
                      >
                        <span className="max-w-28 truncate sm:max-w-36">
                          {c.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleCategory(c.id, false)}
                          disabled={saving}
                          className="shrink-0 rounded-full p-0.5 transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                          aria-label={`حذف ${c.label}`}
                        >
                          <X className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {categoriesLoading ? (
                  <div className="flex items-center gap-2 rounded-md border border-border/60 px-3 py-3 text-xs text-muted-foreground">
                    <Loader2
                      className="h-3.5 w-3.5 shrink-0 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    <span>در حال بارگذاری دسته‌ها…</span>
                  </div>
                ) : categoryOptions.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                    دسته‌بندی‌ای یافت نشد. می‌توانید بدون دسته ذخیره کنید.
                  </p>
                ) : (
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="relative min-w-0 flex-1">
                        <Search
                          className="pointer-events-none absolute inset-y-0 inset-s-2.5 my-auto h-3.5 w-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <label htmlFor={categorySearchId} className="sr-only">
                          جستجوی دسته‌بندی
                        </label>
                        <input
                          id={categorySearchId}
                          type="search"
                          value={categorySearch}
                          onChange={(e) => setCategorySearch(e.target.value)}
                          placeholder="جستجوی دسته…"
                          disabled={saving}
                          className="h-8 w-full min-w-0 rounded-md border border-input bg-background ps-8 pe-2 text-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>
                      {filteredCategories.length > 0 && (
                        <button
                          type="button"
                          onClick={selectAllVisible}
                          disabled={saving}
                          className="h-8 shrink-0 rounded-md border border-border bg-background px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                        >
                          انتخاب همه
                        </button>
                      )}
                    </div>

                    <ScrollArea
                      className="h-36 w-full rounded-md border border-border sm:h-40"
                      dir="rtl"
                    >
                      <div className="p-2">
                        {filteredCategories.length === 0 ? (
                          <p className="px-1 py-6 text-center text-xs text-muted-foreground">
                            نتیجه‌ای یافت نشد
                          </p>
                        ) : (
                          <div className="space-y-1">
                            {filteredCategories.map((c) => {
                              const checked = selectedIds.includes(c.id);
                              return (
                                <label
                                  key={c.id}
                                  className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-muted/60 sm:text-sm"
                                >
                                  <Checkbox
                                    checked={checked}
                                    disabled={saving}
                                    className="shrink-0"
                                    onCheckedChange={(v) =>
                                      toggleCategory(c.id, v === true)
                                    }
                                  />
                                  <span className="min-w-0 flex-1 truncate text-start">
                                    {c.label}
                                  </span>
                                  {checked && (
                                    <Check
                                      className="h-3.5 w-3.5 shrink-0 text-primary"
                                      aria-hidden="true"
                                    />
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>

              {/* Next step hint (create only) */}
              {!editing && (
                <div className="flex items-start gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 text-start">
                    <strong className="font-semibold text-foreground">
                      قدم بعدی:
                    </strong>{" "}
                    پس از ذخیره، هنگام ساخت محصول، این ویژگی در بخش «تنوع‌ها»
                    ظاهر می‌شود و می‌توانید برای هر تنوع مقدار تعیین کنید.
                  </span>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="shrink-0 flex-col-reverse gap-2 border-t border-border bg-background px-4 py-3 sm:flex-row sm:justify-start sm:gap-2 sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
              className="w-full active:scale-[0.98] sm:w-auto"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="w-full active:scale-[0.98] sm:w-auto"
            >
              {saving ? (
                <Loader2
                  className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              {editing ? "ذخیره تغییرات" : "ایجاد"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
