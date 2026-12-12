"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  Camera,
  ImagePlus,
  Instagram,
  Loader2,
  LogIn,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Ticket,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

const contactInfo = [
  {
    icon: Phone,
    label: "تلفن",
    value: "۰۹۹۸۲۵۰۹۳۹۳",
    href: "tel:09982509393",
  },
  {
    icon: Mail,
    label: "ایمیل",
    value: "sepandtan@gmail.com",
    href: "mailto:sepandtan@gmail.com",
  },
  {
    icon: MapPin,
    label: "آدرس",
    value: "گیلان، بندر کیاشهر",
    href: null as string | null,
  },
  {
    icon: Instagram,
    label: "اینستاگرام",
    value: "@sepandtan",
    href: "https://instagram.com/sepandtan",
  },
] as const;

function intentConfig(intent: string | null) {
  if (intent === "athlete-gallery") {
    return {
      badge: "گالری ورزشکاران هفته",
      heading: "ارسال عکس پیشرفت",
      description:
        "عکس پیشرفت یا لحظهٔ تمرینت را بارگذاری کن. پس از بررسی، منتخب‌ها در گالری هفتهٔ سپندتن نمایش داده می‌شوند.",
      titleDefault: "ارسال عکس برای گالری ورزشکاران هفته",
      contentPlaceholder:
        "نام نمایشی دلخواه و چند خط دربارهٔ مسیر تمرینت را بنویس…",
      priority: "MEDIUM" as const,
      requireImage: true,
      icon: Camera,
      highlight: true,
    };
  }

  return {
    badge: "پشتیبانی سپندتن",
    heading: "ثبت درخواست پشتیبانی",
    description:
      "موضوع را بنویس تا تیم سپندتن پیگیری کند. وضعیت تیکت را از بخش پشتیبانی حساب می‌بینی.",
    titleDefault: "",
    contentPlaceholder: "پیام خود را با جزئیات بنویس…",
    priority: "MEDIUM" as const,
    requireImage: false,
    icon: MessageSquare,
    highlight: false,
  };
}

export default function ContactPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const intent = searchParams.get("intent");
  const config = useMemo(() => intentConfig(intent), [intent]);

  const user = useUserStore((s) => s.user);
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

  useEffect(() => {
    setValue("title", config.titleDefault, { shouldValidate: false });
    setValue("priority", config.priority, { shouldValidate: false });
  }, [config.titleDefault, config.priority, setValue]);

  const loginHref = `/login?next=${encodeURIComponent(
    `/contact${intent ? `?intent=${encodeURIComponent(intent)}` : ""}`,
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
        alt: "پیوست تیکت پشتیبانی",
        useCase: "ATTACHMENT",
        type: "IMAGE",
      });
      const path = media.path || media.url;
      if (!path) throw new Error("آدرس تصویر دریافت نشد");
      setAttachments((prev) => [
        ...prev,
        { path, previewUrl: media.url || path },
      ]);
      toast.success("تصویر بارگذاری شد");
    } catch (e) {
      toast.error(getErrorMessage(e, "بارگذاری تصویر ناموفق بود"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeAttachment = (path: string) => {
    setAttachments((prev) => prev.filter((a) => a.path !== path));
  };

  const onSubmit = handleSubmit(async (data) => {
    if (!isAuthenticated) {
      toast.error("برای ثبت درخواست وارد حساب شو");
      return;
    }
    if (config.requireImage && attachments.length === 0) {
      toast.error("برای گالری حداقل یک تصویر بارگذاری کن");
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
      toast.success("درخواست شما ثبت شد");
      setAttachments([]);
      reset({
        title: config.titleDefault,
        content: "",
        priority: config.priority,
      });
      router.replace("/support?from=/contact");
    } catch (e) {
      toast.error(getErrorMessage(e, "ثبت درخواست ناموفق بود"));
    } finally {
      setSubmitting(false);
    }
  });

  const Icon = config.icon;
  const busy = submitting || uploading;

  return (
    <div dir="rtl" className="min-h-dvh bg-background">
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -inset-e-20 top-0 size-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute -inset-s-16 bottom-0 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span
              className={cn(
                "mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                config.highlight
                  ? "border border-primary/25 bg-primary/10 text-primary"
                  : "border border-border bg-muted/60 text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {config.badge}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {config.heading}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {config.description}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              راه‌های ارتباطی
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {contactInfo.map((item) => {
                const body = (
                  <span className="flex items-start gap-3 rounded-2xl border border-border/70 bg-card/80 p-4 transition-colors hover:border-primary/30">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <item.icon className="size-4" />
                    </span>
                    <span>
                      <span className="block text-[11px] text-muted-foreground">
                        {item.label}
                      </span>
                      <span
                        className="mt-0.5 block text-sm font-medium"
                        dir={item.label === "ایمیل" ? "ltr" : undefined}
                      >
                        {item.value}
                      </span>
                    </span>
                  </span>
                );
                return (
                  <li key={item.label}>
                    {item.href ? (
                      <a
                        href={item.href}
                        target={
                          item.href.startsWith("http") ? "_blank" : undefined
                        }
                        rel={
                          item.href.startsWith("http")
                            ? "noopener noreferrer"
                            : undefined
                        }
                        className="block"
                      >
                        {body}
                      </a>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>

            {isAuthenticated ? (
              <Button
                asChild
                variant="secondary"
                className="h-12 w-full rounded-xl gap-2"
              >
                <Link href="/support?from=/contact">
                  <Ticket className="size-4" />
                  مشاهده درخواست‌های من
                </Link>
              </Button>
            ) : null}
          </div>

          <Card className="overflow-hidden rounded-3xl border-border/70 shadow-sm">
            <div className="h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
            <CardHeader className="space-y-1.5 pb-2">
              <CardTitle className="text-base">فرم درخواست</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                {isAuthenticated
                  ? "پس از ثبت، وضعیت را در پشتیبانی حساب پیگیری کن."
                  : "برای ثبت درخواست لازم است وارد حساب سپندتن شوی."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!isAuthenticated || !user ? (
                <div className="space-y-3 py-1 text-center">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    با ورود می‌توانی درخواست پشتیبانی یا ارسال عکس گالری را ثبت
                    کنی و پاسخ را در حسابت ببینی.
                  </p>
                  <Button asChild className="h-11 w-full rounded-xl gap-2">
                    <Link href={loginHref}>
                      <LogIn className="size-4" />
                      ورود به حساب
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 w-full rounded-xl"
                  >
                    <Link href="/register">ساخت حساب</Link>
                  </Button>
                </div>
              ) : (
                <form onSubmit={onSubmit} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <Label htmlFor={titleId}>عنوان</Label>
                    <Input
                      id={titleId}
                      className="h-11 rounded-xl"
                      disabled={busy}
                      {...register("title")}
                    />
                    {errors.title ? (
                      <p className="text-xs text-destructive">
                        {errors.title.message}
                      </p>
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
                      <SelectTrigger className="h-11 w-full rounded-xl">
                        <SelectValue />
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
                      rows={5}
                      placeholder={config.contentPlaceholder}
                      className="flex min-h-30 w-full resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
                      disabled={busy}
                      {...register("content")}
                    />
                    {errors.content ? (
                      <p className="text-xs text-destructive">
                        {errors.content.message}
                      </p>
                    ) : null}
                  </div>

                  {/* Upload — POST /media */}
                  <div className="space-y-2">
                    <Label>
                      تصویر
                      {config.requireImage ? " (ضروری)" : " (اختیاری)"}
                    </Label>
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
                          className="relative size-20 overflow-hidden rounded-xl border border-border"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={a.previewUrl}
                            alt=""
                            className="size-full object-cover"
                          />
                          <button
                            type="button"
                            className="absolute inset-e-1 top-1 flex size-6 items-center justify-center rounded-full bg-background/90 text-destructive shadow"
                            onClick={() => removeAttachment(a.path)}
                            aria-label="حذف تصویر"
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
                          className="flex size-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-muted/30 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
                        >
                          {uploading ? (
                            <Loader2 className="size-5 animate-spin" />
                          ) : (
                            <ImagePlus className="size-5" />
                          )}
                          <span className="text-[10px]">آپلود</span>
                        </button>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      JPG، PNG یا WebP · حداکثر ۵ مگابایت · تا ۳ تصویر
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="h-11 w-full rounded-xl font-semibold gap-2"
                    disabled={busy}
                  >
                    {submitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                    ثبت درخواست
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
