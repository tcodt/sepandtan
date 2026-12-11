"use client";

import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  Calendar,
  Crown,
  Loader2,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { AvatarUpload } from "./avatar-upload";
import { Button } from "@/components/ui/button";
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
import { updateMyProfile } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { mapProfileResponseToUser } from "@/lib/api/mappers/user";
import { useUserStore } from "@/lib/store/user-store";
import type { SubscriptionStatus, UserRole } from "@/lib/types/plan";
import { cn } from "@/lib/utils";

const ROLE_FA: Record<UserRole, string> = {
  trainee: "کاربر",
  coach: "مربی",
  seller: "فروشنده",
  admin: "ادمین",
};

const PLAN_META: Partial<
  Record<SubscriptionStatus, { label: string; className: string }>
> = {
  free: {
    label: "رایگان",
    className: "bg-muted/80 text-muted-foreground ring-border/60",
  },
  basic: {
    label: "پایه",
    className: "bg-sky-500/10 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  },
  pro: {
    label: "حرفه‌ای",
    className:
      "bg-blue-500/10 text-blue-700 ring-blue-500/25 dark:text-blue-300",
  },
  premium: {
    label: "پیشرفته",
    className:
      "bg-amber-500/10 text-amber-800 ring-amber-500/30 dark:text-amber-300",
  },
  coach_plan: {
    label: "پلن مربی",
    className:
      "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  },
  ai_plan: {
    label: "پلن هوشمند",
    className:
      "bg-fuchsia-500/10 text-fuchsia-700 ring-fuchsia-500/25 dark:text-fuchsia-300",
  },
  vip: {
    label: "ویژه",
    className:
      "bg-purple-500/10 text-purple-700 ring-purple-500/25 dark:text-purple-300",
  },
};

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "نام باید حداقل ۲ کاراکتر باشد")
    .max(80, "حداکثر ۸۰ کاراکتر"),
});

type NameForm = z.infer<typeof nameSchema>;

function splitDisplayName(full: string): {
  firstName: string;
  lastName?: string;
} {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: full.trim() };
  return {
    firstName: parts[0]!,
    lastName: parts.slice(1).join(" "),
  };
}

export function ProfileHeader() {
  const user = useUserStore((s) => s.user);
  const setAuthFromBackend = useUserStore((s) => s.setAuthFromBackend);
  const updateProfileLocal = useUserStore((s) => s.updateProfile);

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const nameId = useId();

  const form = useForm<NameForm>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user?.name ?? "" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ name: user?.name ?? "" });
  }, [open, user?.name, form]);

  const displayName = user?.name?.trim() || "کاربر سپندتن";
  const roleLabel = user?.role ? ROLE_FA[user.role] : null;
  const plan =
    user?.role === "trainee" && user.subscriptionStatus
      ? PLAN_META[user.subscriptionStatus]
      : null;
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  const onSave = form.handleSubmit(async (values) => {
    setSaving(true);
    try {
      const { firstName, lastName } = splitDisplayName(values.name);
      const res = await updateMyProfile({
        firstName,
        lastName: lastName || undefined,
      });
      const mapped = mapProfileResponseToUser(res);
      if (mapped?.id) setAuthFromBackend(mapped);
      else updateProfileLocal({ name: values.name.trim() });
      toast.success("نام نمایشی ذخیره شد");
      setOpen(false);
    } catch (e) {
      toast.error(getErrorMessage(e, "ذخیره نام ناموفق بود"));
    } finally {
      setSaving(false);
    }
  });

  return (
    <>
      <motion.section
        dir="rtl"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card/90 shadow-sm backdrop-blur-md"
      >
        {/* Brand strip */}
        <div
          className="h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400"
          aria-hidden
        />

        {/* Ambient */}
        <div
          className="pointer-events-none absolute -inset-e-10 -top-12 size-36 rounded-full bg-primary/15 blur-3xl transition-opacity duration-500 group-hover:opacity-100 opacity-70"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -inset-s-8 bottom-0 size-28 rounded-full bg-emerald-500/10 blur-2xl"
          aria-hidden
        />

        <div className="relative flex flex-col gap-5 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
          {/* Avatar */}
          <div className="flex justify-center sm:justify-start">
            <div className="relative">
              <div className="rounded-full bg-linear-to-br from-primary/30 via-emerald-500/20 to-orange-400/25 p-0.5 shadow-md shadow-primary/10 transition-transform duration-300 group-hover:scale-[1.02]">
                <div className="rounded-full bg-background p-0.5">
                  <AvatarUpload compact />
                </div>
              </div>
              <span className="absolute -bottom-1 -inset-e-1 flex size-7 items-center justify-center rounded-full border border-border/80 bg-card text-primary shadow-sm">
                <Sparkles className="size-3.5" aria-hidden />
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="min-w-0 flex-1 space-y-3 text-center sm:text-start">
            {/* Name row */}
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <h2 className="max-w-60 truncate text-xl font-bold tracking-tight text-foreground sm:max-w-xs sm:text-2xl">
                {displayName}
              </h2>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 gap-1.5 rounded-full border border-border/50 px-3 text-xs shadow-none transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-primary"
                onClick={() => setOpen(true)}
              >
                <Pencil className="size-3.5" aria-hidden />
                ویرایش نام
              </Button>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
              {roleLabel ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary ring-1 ring-primary/20">
                  <ShieldCheck className="size-3" aria-hidden />
                  {roleLabel}
                </span>
              ) : null}
              {plan ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1",
                    plan.className,
                  )}
                >
                  <Crown className="size-3 opacity-80" aria-hidden />
                  {plan.label}
                </span>
              ) : null}
              {memberSince ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 px-2.5 py-1 text-[11px] text-muted-foreground ring-1 ring-border/50">
                  <Calendar className="size-3" aria-hidden />
                  عضو از {memberSince}
                </span>
              ) : null}
            </div>

            {/* Contact — interactive feel, copy on click */}
            <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:flex-wrap sm:gap-2">
              {user?.email ? (
                <ContactChip
                  icon={Mail}
                  value={user.email}
                  dir="ltr"
                  label="کپی ایمیل"
                />
              ) : null}
              {user?.phone ? (
                <ContactChip
                  icon={Phone}
                  value={user.phone}
                  dir="ltr"
                  label="کپی موبایل"
                />
              ) : null}
            </div>
          </div>
        </div>
      </motion.section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          dir="rtl"
          className="max-w-sm gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-md"
        >
          <div className="space-y-4 p-5 sm:p-6">
            <DialogHeader className="space-y-1.5 text-start">
              <DialogTitle>ویرایش نام نمایشی</DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                این نام در حساب و داشبورد سپندتن دیده می‌شود.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={onSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor={nameId}>نام و نام خانوادگی</Label>
                <Input
                  id={nameId}
                  className="h-11 rounded-xl"
                  autoComplete="name"
                  placeholder="مثلاً علی رضایی"
                  disabled={saving}
                  {...form.register("name")}
                />
                {form.formState.errors.name ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 rounded-xl"
                  disabled={saving}
                  onClick={() => setOpen(false)}
                >
                  انصراف
                </Button>
                <Button
                  type="submit"
                  className="h-10 rounded-xl font-semibold"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="me-2 size-4 animate-spin" />
                  ) : null}
                  ذخیره
                </Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ContactChip({
  icon: Icon,
  value,
  dir,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  dir?: "ltr" | "rtl";
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("کپی شد");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("کپی نشد");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      title={label}
      dir={dir}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-xl border border-border/60 bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground",
        "transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        copied &&
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      )}
    >
      <Icon className="size-3.5 shrink-0 opacity-80" />
      <span className="truncate">{value}</span>
    </button>
  );
}
