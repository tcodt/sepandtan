/* eslint-disable react-hooks/set-state-in-effect */
"use client";

/**
 * Color create/edit sheet — AdminResponsiveSheet + ColorPicker presets
 * Swagger: POST /colors, PUT /colors/{id} (name, slug, hexCode)
 */

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import type {
  ColorAdmin,
  CreateColorInput,
  UpdateColorInput,
} from "@/features/catalog/types";
import { toSlug } from "@/features/catalog/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";

import { ColorPicker } from "./color-picker";
import { PresetSwatches } from "./preset-swatches";
import { HEX_RE, normalizeHex } from "./color-math";

const colorSchema = z.object({
  name: z.string().trim().min(2, "نام حداقل ۲ کاراکتر").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "اسلاگ الزامی است")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "فقط حروف لاتین کوچک، عدد و خط تیره"),
  hexCode: z
    .string()
    .trim()
    .min(4, "کد رنگ الزامی است")
    .regex(HEX_RE, "فرمت معتبر: #RGB یا #RRGGBB"),
});

type ColorFormValues = z.infer<typeof colorSchema>;

export function ColorFormSheet({
  open,
  onOpenChange,
  editing,
  onCreate,
  onUpdate,
  isPending,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: ColorAdmin | null;
  onCreate: (payload: CreateColorInput) => void;
  onUpdate: (id: string, payload: UpdateColorInput) => void;
  isPending: boolean;
}) {
  const form = useForm<ColorFormValues>({
    resolver: zodResolver(colorSchema),
    defaultValues: { name: "", slug: "", hexCode: "#1587eb" },
  });

  const {
    formState: { errors },
  } = form;

  const [slugTouched, setSlugTouched] = useState(false);
  const name = useWatch({ control: form.control, name: "name" });
  const hexCode = useWatch({ control: form.control, name: "hexCode" });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.reset({
        name: editing.name,
        slug: editing.slug,
        hexCode: normalizeHex(editing.hexCode) || "#1587eb",
      });
      setSlugTouched(true);
    } else {
      form.reset({ name: "", slug: "", hexCode: "#1587eb" });
      setSlugTouched(false);
    }
  }, [open, editing, form]);

  // Dynamic slug from name
  useEffect(() => {
    if (!open || slugTouched || editing) return;
    if (!name?.trim()) return;
    form.setValue("slug", toSlug(name), { shouldValidate: true });
  }, [name, open, slugTouched, editing, form]);

  const onSubmit = form.handleSubmit((values) => {
    const hex = normalizeHex(values.hexCode) || values.hexCode;
    if (editing) {
      onUpdate(editing.id, {
        name: values.name.trim(),
        slug: values.slug.trim(),
        hexCode: hex,
      });
    } else {
      onCreate({
        name: values.name.trim(),
        slug: values.slug.trim(),
        hexCode: hex,
      });
    }
  });

  return (
    <AdminResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "ویرایش رنگ" : "رنگ جدید"}
      description="نام، اسلاگ و کد رنگ الزامی است"
      desktopWidthClassName="sm:max-w-md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:w-auto"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            انصراف
          </Button>
          <Button
            type="button"
            className="h-11 w-full sm:w-auto"
            disabled={isPending}
            onClick={() => void onSubmit()}
          >
            {isPending ? (
              <Loader2 className="me-2 size-4 animate-spin" />
            ) : null}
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
          <Label htmlFor="color-name">نام</Label>
          <Input
            id="color-name"
            className="h-11 rounded-xl"
            {...form.register("name")}
            disabled={isPending}
          />
          {errors.name ? (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="color-slug">اسلاگ</Label>
          <Input
            id="color-slug"
            className="h-11 rounded-xl font-mono text-xs"
            dir="ltr"
            {...form.register("slug", {
              onChange: () => setSlugTouched(true),
            })}
            disabled={isPending}
          />
          {errors.slug ? (
            <p className="text-xs text-destructive">{errors.slug.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>کد رنگ</Label>
          <ColorPicker
            value={hexCode || "#1587eb"}
            onChange={(hex) =>
              form.setValue("hexCode", hex, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            disabled={isPending}
          />
          {errors.hexCode ? (
            <p className="text-xs text-destructive">{errors.hexCode.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>پیش‌فرض‌های سریع</Label>
          <PresetSwatches
            value={hexCode || "#1587eb"}
            onChange={(hex) =>
              form.setValue("hexCode", hex, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            disabled={isPending}
          />
        </div>
      </form>
    </AdminResponsiveSheet>
  );
}
