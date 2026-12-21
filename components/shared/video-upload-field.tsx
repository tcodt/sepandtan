"use client";

/**
 * Shared video upload → POST /media/upload (multipart)
 * Swagger: mp4/webm/mov up to 300MB; CDN display via Parspack.
 */

import { useEffect, useRef, useState } from "react";
import { Film, Loader2, Trash2, Video } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import {
  resolveMediaUrl,
  uploadMediaFile,
} from "@/components/shared/image-upload-field";

const MAX_SIZE_MB = 300;
const ACCEPTED = "video/mp4,video/webm,video/quicktime,video/x-m4v";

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

export async function uploadVideoFile(
  file: File,
  opts?: { useCase?: MediaUseCase; alt?: string },
): Promise<string> {
  // Same endpoint as image; server sniffs content-type
  return uploadMediaFile(file, {
    useCase: opts?.useCase ?? "ATTACHMENT",
    alt: opts?.alt,
  });
}

export function VideoUploadField({
  value,
  onChange,
  useCase = "ATTACHMENT",
  alt,
  disabled,
  className,
  label = "ویدیو",
  hint = "MP4، WebM یا MOV · حداکثر ۳۰۰MB",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const displaySrc =
    localPreview || (value?.trim() ? resolveMediaUrl(value.trim()) : "");

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    const okType =
      file.type.startsWith("video/") ||
      /\.(mp4|webm|mov|m4v)$/i.test(file.name);
    if (!okType) {
      toast.error("فقط فایل ویدیو مجاز است");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`حجم ویدیو حداکثر ${MAX_SIZE_MB} مگابایت باشد`);
      return;
    }

    if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    const blobUrl = URL.createObjectURL(file);
    setLocalPreview(blobUrl);

    setLoading(true);
    try {
      const url = await uploadVideoFile(file, { useCase, alt });
      onChange(url);
      toast.success("ویدیو بارگذاری شد");
      URL.revokeObjectURL(blobUrl);
      setLocalPreview(null);
    } catch (e) {
      toast.error(getErrorMessage(e, "بارگذاری ویدیو ناموفق بود"));
      URL.revokeObjectURL(blobUrl);
      setLocalPreview(null);
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const clear = () => {
    if (localPreview?.startsWith("blob:")) URL.revokeObjectURL(localPreview);
    setLocalPreview(null);
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      {label ? (
        <p className="text-sm font-medium leading-none">{label}</p>
      ) : null}

      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-border/70 bg-muted/30",
          "min-w-0",
        )}
      >
        {displaySrc ? (
          <div className="relative aspect-video w-full bg-black/80">
            <video
              key={displaySrc}
              src={displaySrc}
              controls
              playsInline
              className="size-full object-contain"
              preload="metadata"
            />
            {loading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
                <Loader2 className="size-8 animate-spin text-primary" />
              </div>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled || loading}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex aspect-video w-full flex-col items-center justify-center gap-2 px-4",
              "text-muted-foreground transition-colors hover:bg-muted/50",
              (disabled || loading) && "pointer-events-none opacity-60",
            )}
          >
            {loading ? (
              <Loader2 className="size-8 animate-spin text-primary" />
            ) : (
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Film className="size-6" />
              </span>
            )}
            <span className="text-sm font-medium text-foreground">
              انتخاب ویدیو
            </span>
            {hint ? (
              <span className="max-w-[16rem] text-center text-[11px] leading-relaxed">
                {hint}
              </span>
            ) : null}
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          className="sr-only"
          disabled={disabled || loading}
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
      </div>

      {displaySrc ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-xl"
            disabled={disabled || loading}
            onClick={() => inputRef.current?.click()}
          >
            <Video className="me-1.5 size-3.5" />
            تعویض ویدیو
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-xl text-destructive hover:text-destructive"
            disabled={disabled || loading}
            onClick={clear}
          >
            <Trash2 className="me-1.5 size-3.5" />
            حذف
          </Button>
        </div>
      ) : null}
    </div>
  );
}
