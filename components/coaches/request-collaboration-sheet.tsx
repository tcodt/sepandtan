"use client";

/**
 * User → Coach plan request
 * POST /plan-request (CreatePlanRequestDto)
 */

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { useUserStore } from "@/lib/store/user-store";
import { useCreatePlanRequest } from "@/features/plan-request/hooks";
import { cn } from "@/lib/utils";
import type { Coach } from "@/lib/types/coach";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coach: Coach;
};

const MAX_NOTE = 500;
const MAX_IMAGES = 3;

export function RequestCollaborationSheet({
  open,
  onOpenChange,
  coach,
}: Props) {
  const user = useUserStore((s) => s.user);
  const createMut = useCreatePlanRequest();

  const [note, setNote] = useState("");
  const [images, setImages] = useState<(string | null)[]>([null]);

  const noteLen = note.trim().length;
  const imageUrls = images.filter((u): u is string => Boolean(u?.trim()));
  const canSubmit =
    Boolean(user?.id) &&
    Boolean(coach.id) &&
    noteLen >= 10 &&
    !createMut.isPending;

  const reset = () => {
    setNote("");
    setImages([null]);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && !createMut.isPending) {
      setTimeout(reset, 200);
    }
    if (!createMut.isPending) onOpenChange(next);
  };

  const setImageAt = (index: number, url: string | null) => {
    setImages((prev) => {
      const next = [...prev];
      next[index] = url;
      if (url && next.length < MAX_IMAGES && next.every((x) => x)) {
        next.push(null);
      }
      if (!url && next.length > 1) {
        return next
          .filter((x, i) => x || i === next.length - 1)
          .slice(0, MAX_IMAGES);
      }
      return next.slice(0, MAX_IMAGES);
    });
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    try {
      await createMut.mutateAsync({
        coachId: coach.id,
        note: note.trim(),
        images: imageUrls.length ? imageUrls : undefined,
      });
      handleOpenChange(false);
    } catch {
      /* toast from mutation */
    }
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent dir="rtl" className="mx-auto max-w-lg">
        <DrawerHeader className="text-right">
          <DrawerTitle>درخواست برنامه از {coach.name}</DrawerTitle>
          <DrawerDescription className="text-right leading-relaxed">
            هدف، محدودیت‌ها و تعداد روزهای تمرین را بنویس. مربی پس از بررسی پاسخ
            می‌دهد.
          </DrawerDescription>
        </DrawerHeader>

        <div className="space-y-4 px-4 pb-2">
          {!user?.id ? (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
              برای ثبت درخواست ابتدا وارد حساب کاربری شو.
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="plan-request-note">توضیحات برای مربی</Label>
            <Textarea
              id="plan-request-note"
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, MAX_NOTE))}
              placeholder="مثلاً کمردرد خفیف دارم و هفته‌ای سه روز وقت تمرین دارم"
              className="min-h-28 rounded-xl text-sm leading-relaxed"
              disabled={createMut.isPending}
            />
            <p
              className={cn(
                "text-[11px] text-muted-foreground",
                noteLen > 0 && noteLen < 10 && "text-amber-600",
              )}
            >
              {noteLen.toLocaleString("fa-IR")} از{" "}
              {MAX_NOTE.toLocaleString("fa-IR")} · حداقل ۱۰ نویسه
            </p>
          </div>

          <div className="space-y-2">
            <Label>تصاویر (اختیاری)</Label>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              در صورت تمایل عکس وضعیت بدن یا فرم را اضافه کن.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {images.map((url, index) => (
                <ImageUploadField
                  key={`img-${index}`}
                  value={url}
                  onChange={(next) => setImageAt(index, next)}
                  useCase="ATTACHMENT"
                  label={url ? "تغییر تصویر" : "افزودن"}
                  disabled={createMut.isPending}
                  className="min-h-28"
                />
              ))}
            </div>
          </div>
        </div>

        <DrawerFooter className="gap-2 sm:flex-row-reverse">
          <Button
            type="button"
            className="h-11 w-full rounded-xl font-semibold sm:w-auto"
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
          >
            {createMut.isPending ? (
              <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
            ) : (
              <Send className="me-2 size-4" aria-hidden />
            )}
            ثبت درخواست
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl sm:w-auto"
            disabled={createMut.isPending}
            onClick={() => handleOpenChange(false)}
          >
            انصراف
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
