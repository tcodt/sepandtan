/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Attribute Definition form — AdminResponsiveSheet
 * Swagger: POST/PUT /variants/attribute-definition  body: key, label, categoryIds?
 */

import { useEffect, useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Info, Loader2, Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import { useCategorySelector } from "@/features/catalog/categories/hooks";
import type { AttributeDefinition } from "@/features/admin/attribute-definitions/types";

const formSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2, "حداقل ۲ کاراکتر")
    .max(64, "حداکثر ۶۴ کاراکتر")
    .regex(
      /^[a-z][a-z0-9_]*$/,
      "فقط حروف کوچک انگلیسی، عدد و زیرخط؛ باید با حرف شروع شود",
    )
    .refine((v) => !v.includes("__"), "زیرخط تکراری مجاز نیست"),
  label: z
    .string()
    .trim()
    .min(2, "حداقل ۲ کاراکتر")
    .max(80, "حداکثر ۸۰ کاراکتر"),
  categoryIds: z.array(z.string()),
});

type FormValues = z.infer<typeof formSchema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: AttributeDefinition | null;
  saving: boolean;
  onSubmit: (values: FormValues) => Promise<void>;
};

function toKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

export function AttributeDefinitionFormDialog({
  open,
  onOpenChange,
  editing,
  saving,
  onSubmit,
}: Props) {
  const { data: selector = [], isLoading: catsLoading } =
    useCategorySelector(false);

  const [categorySearch, setCategorySearch] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);

  const keyId = useId();
  const labelId = useId();
  const categorySearchId = useId();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { key: "", label: "", categoryIds: [] },
  });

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
    setCategorySearch("");
    if (editing) {
      form.reset({
        key: editing.key,
        label: editing.label,
        categoryIds: editing.category.map((c) => c.id),
      });
      setKeyTouched(true);
    } else {
      form.reset({ key: "", label: "", categoryIds: [] });
      setKeyTouched(false);
    }
  }, [open, editing, form]);

  const categoryOptions = useMemo(
    () =>
      selector.map((c) => ({
        id: c.id,
        label: c.name,
      })),
    [selector],
  );

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return categoryOptions;
    return categoryOptions.filter((c) => c.label.toLowerCase().includes(q));
  }, [categoryOptions, categorySearch]);

  const selectedPreview = useMemo(
    () => categoryOptions.filter((c) => selectedIds.includes(c.id)),
    [categoryOptions, selectedIds],
  );

  const toggleCategory = (id: string) => {
    const current = form.getValues("categoryIds") ?? [];
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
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

  const selectVisible = () => {
    const current = form.getValues("categoryIds") ?? [];
    const ids = filteredCategories.map((c) => c.id);
    const merged = Array.from(new Set([...current, ...ids]));
    form.setValue("categoryIds", merged, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const onLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const label = e.target.value;
    form.setValue("label", label, { shouldDirty: true, shouldValidate: true });
    if (!keyTouched && !editing) {
      const k = toKey(label);
      if (k) {
        form.setValue("key", k, { shouldDirty: true, shouldValidate: true });
      }
    }
  };

  const submit = form.handleSubmit(async (values) => {
    await onSubmit({
      key: values.key.trim(),
      label: values.label.trim(),
      categoryIds: values.categoryIds,
    });
  });

  return (
    <AdminResponsiveSheet
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        onOpenChange(next);
      }}
      title={editing ? "ویرایش ویژگی" : "ویژگی جدید"}
      description="کلید انگلیسی و برچسب فارسی الزامی است"
      desktopWidthClassName="sm:max-w-md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:w-auto"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            انصراف
          </Button>
          <Button
            type="button"
            className="h-11 w-full sm:w-auto"
            disabled={saving}
            onClick={() => void submit()}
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
          void submit();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={labelId}>برچسب (فارسی)</Label>
          <Input
            id={labelId}
            className="h-11 rounded-xl"
            {...form.register("label")}
            onChange={onLabelChange}
            disabled={saving}
            placeholder="مثلا سایز"
          />
          {form.formState.errors.label ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.label.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={keyId}>کلید (انگلیسی)</Label>
          <Input
            id={keyId}
            className="h-11 rounded-xl font-mono text-xs"
            dir="ltr"
            {...form.register("key", {
              onChange: () => setKeyTouched(true),
            })}
            disabled={saving || Boolean(editing)}
            placeholder="size"
          />
          {form.formState.errors.key ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.key.message}
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              بعد از ایجاد قابل تغییر نیست
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label>دسته‌های مرتبط</Label>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={selectVisible}
                disabled={saving || filteredCategories.length === 0}
              >
                انتخاب نمایش‌داده‌شده
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={clearCategories}
                disabled={saving || selectedIds.length === 0}
              >
                پاک کردن
              </Button>
            </div>
          </div>

          {selectedPreview.length ? (
            <div className="flex flex-wrap gap-1">
              {selectedPreview.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 px-2 py-0.5 text-[11px]"
                >
                  {c.label}
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => toggleCategory(c.id)}
                    aria-label={`حذف ${c.label}`}
                    disabled={saving}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <div className="relative">
            <Search
              className="pointer-events-none absolute inset-s-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id={categorySearchId}
              className="h-10 rounded-xl ps-9"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="جستجوی دسته…"
              disabled={saving}
            />
          </div>

          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border/50 p-2">
            {catsLoading ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                در حال بارگذاری دسته‌ها…
              </p>
            ) : filteredCategories.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                دسته‌ای پیدا نشد
              </p>
            ) : (
              filteredCategories.map((c) => {
                const checked = selectedIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/40",
                      checked && "bg-primary/5",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleCategory(c.id)}
                      disabled={saving}
                    />
                    <span className="truncate">{c.label}</span>
                    {checked ? (
                      <Check className="ms-auto size-3.5 text-primary" />
                    ) : null}
                  </label>
                );
              })
            )}
          </div>

          <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            اگر دسته‌ای انتخاب نشود، ویژگی عمومی می‌ماند.
          </p>
        </div>
      </form>
    </AdminResponsiveSheet>
  );
}
