"use client";

/**
 * Shared media upload → POST /media/upload (multipart)
 * Swagger: files are served from Parspack CDN (not API host).
 * Fix: drop default application/json so browser sets multipart boundary.
 */

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Trash2, ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { apiClient, getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const MAX_SIZE_MB = 10;
const ACCEPTED = "image/jpeg,image/png,image/webp,image/gif,application/pdf";

/** Swagger MediaController: display files via Parspack CDN */
const MEDIA_CDN_BASE =
  (typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_MEDIA_CDN_BASE?.replace(/\/$/, "")) ||
  "https://c333224.parspack.net";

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
  useCase?: MediaUseCase;
  alt?: string;
  disabled?: boolean;
  className?: string;
  label?: string;
  hint?: string;
};

export function resolveMediaUrl(pathOrUrl: string): string {
  const u = pathOrUrl.trim();
  if (!u) return "";
  if (
    /^https?:\/\//i.test(u) ||
    u.startsWith("blob:") ||
    u.startsWith("data:")
  ) {
    return u;
  }
  if (u.startsWith("//")) return `https:${u}`;
  const path = u.startsWith("/") ? u : `/${u}`;
  return `${MEDIA_CDN_BASE}${path}`;
}

function pickUrlFromResponse(data: unknown): string | null {
  if (!data) return null;
  if (typeof data === "string" && data.trim()) return data.trim();
  if (typeof data !== "object") return null;
  const r = data as Record<string, unknown>;

  for (const key of [
    "url",
    "path",
    "src",
    "fileUrl",
    "mediaUrl",
    "location",
    "publicUrl",
    "secureUrl",
    "key",
    "fileName",
    "filename",
  ]) {
    const v = r[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }

  if (r.data != null) return pickUrlFromResponse(r.data);
  if (r.media != null) {
    if (Array.isArray(r.media) && r.media[0])
      return pickUrlFromResponse(r.media[0]);
    return pickUrlFromResponse(r.media);
  }
  if (Array.isArray(r.files) && r.files[0])
    return pickUrlFromResponse(r.files[0]);
  if (Array.isArray(r) && (r as unknown[])[0]) {
    return pickUrlFromResponse((r as unknown[])[0]);
  }
  return null;
}

/**
 * Upload multipart. Do NOT send application/json (apiClient default).
 * useCase defaults to THUMBNAIL for plan covers (swagger MediaUseCase).
 */
export async function uploadMediaFile(
  file: File,
  opts?: { useCase?: MediaUseCase; alt?: string },
): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("useCase", opts?.useCase ?? "THUMBNAIL");
  if (opts?.alt) form.append("alt", opts.alt);

  const { data } = await apiClient.post("/media/upload", form, {
    transformRequest: [
      (body, headers) => {
        if (
          body instanceof FormData &&
          headers &&
          typeof headers === "object"
        ) {
          const h = headers as Record<string, unknown>;
          delete h["Content-Type"];
          delete h["content-type"];
        }
        return body;
      },
    ],
  });

  const raw = pickUrlFromResponse(data);
  if (!raw) {
    throw new Error("آدرس فایل از پاسخ سرور دریافت نشد");
  }
  // Store absolute CDN URL so coverImage[] is valid for CreateWorkoutPlanDto
  return resolveMediaUrl(raw);
}

export function ImageUploadField({
  value,
  onChange,
  useCase = "THUMBNAIL",
  alt,
  disabled,
  className,
  label = "تصویر / مدرک",
  hint = "JPG، PNG، WebP یا PDF · حداکثر ۱۰MB",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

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

    if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    const blobUrl = file.type.startsWith("image/")
      ? URL.createObjectURL(file)
      : null;
    setLocalPreview(blobUrl);

    setLoading(true);
    try {
      const url = await uploadMediaFile(file, { useCase, alt });
      onChange(url);
      toast.success("فایل بارگذاری شد");
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      setLocalPreview(null);
    } catch (e) {
      toast.error(getErrorMessage(e, "بارگذاری ناموفق بود"));
      // keep blob preview so user still sees selection on failure? clear to avoid stale
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      setLocalPreview(null);
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const displaySrc = localPreview || (value ? resolveMediaUrl(value) : null);
  const isImage =
    Boolean(displaySrc) &&
    !String(displaySrc).toLowerCase().endsWith(".pdf") &&
    !String(displaySrc).includes("application/pdf");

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
          {displaySrc && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={displaySrc} alt="" className="size-full object-cover" />
          ) : displaySrc ? (
            <ImageIcon className="size-7 text-muted-foreground" />
          ) : (
            <Camera className="size-6 text-muted-foreground" />
          )}
          {loading ? (
            <span className="absolute inset-0 flex items-center justify-center bg-background/55">
              <Loader2 className="size-5 animate-spin text-primary" />
            </span>
          ) : null}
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
                onClick={() => {
                  if (localPreview?.startsWith("blob:")) {
                    URL.revokeObjectURL(localPreview);
                  }
                  setLocalPreview(null);
                  onChange(null);
                }}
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
