"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store/user-store";
import { cn } from "@/lib/utils";

const MAX_SIZE_MB = 2;
const ACCEPTED = "image/jpeg,image/png,image/webp";

type Props = {
  /** Header / tight layouts: only circular control, no extra buttons */
  compact?: boolean;
  className?: string;
};

export function AvatarUpload({ compact = false, className }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const user = useUserStore((s) => s.user);
  const updateProfile = useUserStore((s) => s.updateProfile);
  const [loading, setLoading] = useState(false);

  const initial = user?.name?.trim()?.charAt(0) || "س";

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("فقط فایل تصویری مجاز است");
      return;
    }

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`حجم تصویر حداکثر ${MAX_SIZE_MB} مگابایت باشد`);
      return;
    }

    setLoading(true);
    try {
      const dataUrl = await readFileAsDataURL(file);
      updateProfile({ avatarUrl: dataUrl });
      toast.success("عکس پروفایل به‌روز شد");
    } catch {
      toast.error("آپلود تصویر ناموفق بود");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = () => {
    updateProfile({ avatarUrl: undefined });
    toast.success("عکس پروفایل حذف شد");
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center",
        compact ? "gap-0" : "gap-3",
        className,
      )}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className={cn(
            "relative flex items-center justify-center overflow-hidden rounded-full border-2 border-primary/25 bg-primary/10",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            compact ? "size-20" : "size-24",
            loading && "opacity-70",
          )}
          aria-label="تغییر عکس پروفایل"
        >
          {user?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt={user.name || "پروفایل"}
              className="size-full object-cover"
            />
          ) : (
            <span
              className={cn(
                "font-bold text-primary",
                compact ? "text-2xl" : "text-3xl",
              )}
            >
              {initial}
            </span>
          )}

          <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100">
            {loading ? (
              <Loader2 className="size-6 animate-spin text-white" />
            ) : (
              <Camera className="size-5 text-white" />
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className={cn(
            "absolute flex items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-md",
            compact
              ? "-bottom-0.5 -inset-s-0.5 size-8"
              : "-bottom-1 -inset-s-1 size-9",
          )}
          aria-label="آپلود عکس"
        >
          <Camera className={compact ? "size-3.5" : "size-4"} />
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!compact ? (
        <>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => inputRef.current?.click()}
            >
              انتخاب عکس
            </Button>
            {user?.avatarUrl ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1 text-destructive hover:text-destructive"
                onClick={handleRemove}
                disabled={loading}
              >
                <Trash2 className="size-3.5" />
                حذف
              </Button>
            ) : null}
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            JPG، PNG یا WebP · حداکثر {MAX_SIZE_MB}MB
          </p>
        </>
      ) : null}
    </div>
  );
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
