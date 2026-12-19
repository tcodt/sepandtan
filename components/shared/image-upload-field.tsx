"use client";

/**
 * Shared image/document upload → POST /media/upload (multipart)
 * Never use plain URL input alone for media fields.
 */

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2, ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { apiClient, getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const MAX_SIZE_MB = 10;
const ACCEPTED = "image/jpeg,image/png,image/webp,image/gif,application/pdf";

type MediaUseCase =
  | "AVATAR"
  | "PRODUCT"
  | "POST"
  | "ATTACHMENT"
  | "THUMBNAIL"
  | "WATERMARK"
  | "REPORTS"
  | "MAINS"
  | "REVIEW";

type Props = {
  value?: string | null;
  onChange: (url: string | null) => void;
  /** Swagger MediaUseCase */
  useCase?: MediaUseCase;
  alt?: string;
  disabled?: boolean;
  className?: string;
  label?: string;
  hint?: string;
};

function pickUrlFromResponse(data: unknown): string | null {
  if (!data) return null;
  if (typeof data === "string" && data.trim()) return data.trim();
  if (typeof data !== "object") return null;
  const r = data as Record<string, unknown>;
  for (const key of ["url", "path", "src", "fileUrl", "mediaUrl", "location"]) {
    const v = r[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  if (r.data && typeof r.data === "object") {
    return pickUrlFromResponse(r.data);
  }
  if (Array.isArray(r.media) && r.media[0]) {
    return pickUrlFromResponse(r.media[0]);
  }
  return null;
}

export async function uploadMediaFile(
  file: File,
  opts?: { useCase?: MediaUseCase; alt?: string },
): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("useCase", opts?.useCase ?? "ATTACHMENT");
  if (opts?.alt) form.append("alt", opts.alt);

  const { data } = await apiClient.post("/media/upload", form, {
    // Drop default application/json so browser sets multipart boundary
    headers: { "Content-Type": undefined as unknown as string },
  });

  const url = pickUrlFromResponse(data);
  if (!url) throw new Error("آدرس فایل از پاسخ سرور دریافت نشد");
  return url;
}

export function ImageUploadField({
  value,
  onChange,
  useCase = "ATTACHMENT",
  alt,
  disabled,
  className,
  label = "تصویر / مدرک",
  hint = "JPG، PNG، WebP یا PDF · حداکثر ۱۰MB",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    const okType =
      file.type.startsWith("image/") || file.type === "application/pdf";
    if (!okType) {
      toast.error("فقط تصویر یا PDF مجاز است");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`حجم فایل حداکثر ${MAX_SIZE_MB} مگابایت باشد`);
      return;
    }

    setLoading(true);
    try {
      const url = await uploadMediaFile(file, { useCase, alt });
      onChange(url);
      toast.success("فایل بارگذاری شد");
    } catch (e) {
      toast.error(getErrorMessage(e, "بارگذاری ناموفق بود"));
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const isImage =
    value &&
    !value.toLowerCase().endsWith(".pdf") &&
    !value.includes("application/pdf");

  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <p className="text-sm font-medium leading-none">{label}</p>
      ) : null}

      <div className="flex items-start gap-3">
        <button
          type="button"
          disabled={disabled || loading}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-muted/30",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            (disabled || loading) && "opacity-60",
          )}
          aria-label="آپلود فایل"
        >
          {value && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="size-full object-cover" />
          ) : value ? (
            <ImageIcon className="size-7 text-muted-foreground" />
          ) : loading ? (
            <Loader2 className="size-6 animate-spin text-primary" />
          ) : (
            <Camera className="size-6 text-muted-foreground" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              disabled={disabled || loading}
              onClick={() => inputRef.current?.click()}
            >
              {loading ? (
                <Loader2 className="me-1.5 size-3.5 animate-spin" />
              ) : (
                <Camera className="me-1.5 size-3.5" />
              )}
              {value ? "تعویض فایل" : "انتخاب فایل"}
            </Button>
            {value ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="rounded-xl text-destructive hover:text-destructive"
                disabled={disabled || loading}
                onClick={() => onChange(null)}
              >
                <Trash2 className="me-1.5 size-3.5" />
                حذف
              </Button>
            ) : null}
          </div>
          {value ? (
            <p
              className="truncate text-[11px] text-muted-foreground"
              dir="ltr"
              title={value}
            >
              {value}
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">{hint}</p>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        disabled={disabled || loading}
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
