"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Camera,
  ImagePlus,
  Loader2,
  LogIn,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { uploadImage } from "@/features/catalog/media/api";
import { createTicket } from "@/features/tickets/api";
import { getErrorMessage } from "@/lib/api/client";
import { useUserStore } from "@/lib/store/user-store";
import { cn } from "@/lib/utils";

const PRIORITIES = [
  { value: "LOW", label: "کم" },
  { value: "MEDIUM", label: "متوسط" },
  { value: "HIGH", label: "بالا" },
  { value: "URGENT", label: "فوری" },
] as const;

const ticketSchema = z.object({
  title: z.string().min(3, "عنوان حداقل ۳ کاراکتر باشد"),
  content: z.string().min(10, "متن پیام حداقل ۱۰ کاراکتر باشد"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT", "CRITICAL"]),
});

type TicketForm = z.infer<typeof ticketSchema>;

type AttachedImage = {
  path: string;
  previewUrl: string;
};

function intentConfig(intent: string | null) {
  if (intent === "athlete-gallery") {
    return {
      heading: "ارسال عکس پیشرفت",
      description:
        "تصویر پیشرفت تمرین را پیوست کن. پس از بررسی، منتخب‌ها در گالری هفته نمایش داده می‌شوند.",
      titleDefault: "ارسال عکس برای گالری ورزشکاران هفته",
      contentPlaceholder: "نام نمایشی و چند خط دربارهٔ مسیر تمرین…",
      priority: "MEDIUM" as const,
      requireImage: true,
      icon: Camera,
    };
  }

  return {
    heading: "گفتگوی جدید با پشتیبانی",
    description: "موضوع و پیام را بنویس؛ پاسخ‌ها در همین گفتگو می‌آید.",
    titleDefault: "",
    contentPlaceholder: "پیام خود را بنویس…",
    priority: "MEDIUM" as const,
    requireImage: false,
    icon: MessageSquare,
  };
}

export function CreateTicketForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const intent = searchParams.get("intent");
  const config = useMemo(() => intentConfig(intent), [intent]);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachments, setAttachments] = useState<AttachedImage[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const contentId = useId();

  const form = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title: config.titleDefault,
      content: "",
      priority: config.priority,
    },
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = form;

  const priority = useWatch({ control, name: "priority" });
  const ConfigIcon = config.icon;
  const busy = submitting || uploading;

  useEffect(() => {
    setValue("title", config.titleDefault, { shouldValidate: false });
    setValue("priority", config.priority, { shouldValidate: false });
  }, [config.titleDefault, config.priority, setValue]);

  const loginHref = `/login?next=${encodeURIComponent(
    `/support/new${intent ? `?intent=${encodeURIComponent(intent)}` : ""}`,
  )}`;

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("فقط فایل تصویری مجاز است");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حداکثر حجم تصویر ۵ مگابایت است");
      return;
    }
    if (attachments.length >= 3) {
      toast.error("حداکثر ۳ تصویر می‌توانی پیوست کنی");
      return;
    }

    setUploading(true);
    try {
      const media = await uploadImage({
        file,
        alt: "پیوست گفتگوی پشتیبانی",
        useCase: "ATTACHMENT",
        type: "IMAGE",
      });
      const path = media.path || media.url;
      if (!path) throw new Error("آدرس تصویر دریافت نشد");
      setAttachments((prev) => [
        ...prev,
        { path, previewUrl: media.url || path },
      ]);
    } catch (e) {
      toast.error(getErrorMessage(e, "بارگذاری تصویر ناموفق بود"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onSubmit = handleSubmit(async (data) => {
    if (!isAuthenticated) {
      toast.error("برای شروع گفتگو وارد حساب شو");
      return;
    }
    if (config.requireImage && attachments.length === 0) {
      toast.error("حداقل یک تصویر پیوست کن");
      return;
    }

    setSubmitting(true);
    try {
      await createTicket({
        title: data.title.trim(),
        priority: data.priority,
        content: data.content.trim(),
        ...(attachments.length
          ? { images: attachments.map((a) => a.path) }
          : {}),
      });
      toast.success("گفتگو ایجاد شد");
      setAttachments([]);
      reset({
        title: config.titleDefault,
        content: "",
        priority: config.priority,
      });
      router.replace("/support");
    } catch (e) {
      toast.error(getErrorMessage(e, "ایجاد گفتگو ناموفق بود"));
    } finally {
      setSubmitting(false);
    }
  });

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/70 bg-card px-4 py-12 text-center">
        <ConfigIcon className="size-10 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          برای گفتگو با پشتیبانی وارد حساب شو.
        </p>
        <Button asChild className="h-11 rounded-xl gap-2">
          <Link href={loginHref}>
            <LogIn className="size-4" />
            ورود
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-2xl space-y-4">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ConfigIcon className="size-5 text-primary" />
          {config.heading}
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {config.description}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={titleId}>موضوع</Label>
        <Input
          id={titleId}
          className="h-11 rounded-xl"
          placeholder="مثلاً مشکل ورود به حساب"
          disabled={busy}
          {...register("title")}
        />
        {errors.title ? (
          <p className="text-xs text-destructive">{errors.title.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label>اولویت</Label>
        <Select
          value={priority}
          onValueChange={(v) =>
            setValue("priority", v as TicketForm["priority"], {
              shouldValidate: true,
            })
          }
          disabled={busy}
        >
          <SelectTrigger className="h-11 rounded-xl">
            <SelectValue placeholder="اولویت" />
          </SelectTrigger>
          <SelectContent>
            {PRIORITIES.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={contentId}>پیام</Label>
        <textarea
          id={contentId}
          rows={4}
          disabled={busy}
          placeholder={config.contentPlaceholder}
          className={cn(
            "min-h-28 w-full resize-y rounded-2xl border border-input bg-background px-3.5 py-3 text-sm",
            "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "disabled:opacity-50",
          )}
          {...register("content")}
        />
        {errors.content ? (
          <p className="text-xs text-destructive">{errors.content.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label>تصویر {config.requireImage ? "(لازم)" : "(اختیاری)"}</Label>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void onPickFile(e.target.files?.[0])}
        />
        <div className="flex flex-wrap gap-2">
          {attachments.map((a) => (
            <div
              key={a.path}
              className="relative size-[4.5rem] overflow-hidden rounded-xl border border-border sm:size-20"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={a.previewUrl}
                alt=""
                className="size-full object-cover"
              />
              <button
                type="button"
                className="absolute end-1 top-1 flex size-6 items-center justify-center rounded-full bg-background/90 text-destructive shadow"
                onClick={() =>
                  setAttachments((prev) =>
                    prev.filter((x) => x.path !== a.path),
                  )
                }
                aria-label="حذف"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          {attachments.length < 3 ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="flex size-[4.5rem] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50 sm:size-20"
            >
              {uploading ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <ImagePlus className="size-5" />
              )}
              <span className="text-[10px]">پیوست</span>
            </button>
          ) : null}
        </div>
      </div>

      <Button
        type="submit"
        className="h-12 w-full rounded-2xl text-base font-semibold gap-2"
        disabled={busy}
      >
        {submitting ? (
          <Loader2 className="size-5 animate-spin" />
        ) : (
          <Send className="size-5" />
        )}
        شروع گفتگو
      </Button>
    </form>
  );
}
