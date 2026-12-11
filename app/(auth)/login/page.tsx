"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2, LogIn, Mail, Phone } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLoginMutation } from "@/features/auth/hooks/use-auth-mutations";
import {
  AuthDivider,
  GoogleAuthButton,
} from "@/components/auth/google-auth-button";
import { AuthShell } from "@/components/auth/auth-shell";

const loginSchema = z.object({
  contact: z.string().min(1, "این فیلد الزامی است"),
  password: z.string().min(1, "رمز عبور را وارد کنید"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const plan = searchParams.get("plan");
  const reason = searchParams.get("reason");
  const reasonMessage =
    reason === "suspended"
      ? "حساب شما توسط مدیریت معلق شده است."
      : reason === "deleted"
        ? "حساب شما حذف شده و امکان ورود نیست."
        : reason === "seller_revoked"
          ? "دسترسی فروشندگی شما لغو شده است. با حساب عادی وارد شوید."
          : reason === "coach_revoked"
            ? "دسترسی مربیگری شما لغو شده است."
            : reason === "session"
              ? "نشست منقضی شده؛ دوباره وارد شوید."
              : null;

  const [contactType, setContactType] = useState<"email" | "phone">("email");
  const [showPassword, setShowPassword] = useState(false);
  const loginMutation = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    clearErrors,
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { contact: "", password: "" },
  });

  const isLoading = loginMutation.isPending;

  const handleContactTypeChange = (value: string) => {
    setContactType(value as "email" | "phone");
    setValue("contact", "");
    clearErrors("contact");
  };

  const onSubmit = (data: LoginForm) => {
    const contact = data.contact.trim();
    if (contactType === "email") {
      const parsed = z
        .string()
        .email("ایمیل معتبر وارد کنید")
        .safeParse(contact);
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message ?? "ایمیل معتبر وارد کنید");
        return;
      }
      loginMutation.mutate({
        email: contact,
        password: data.password,
      });
      return;
    }
    toast.error(
      "ورود با موبایل هنوز فعال نیست؛ از ایمیل یا گوگل استفاده کنید.",
    );
  };

  const registerHref =
    next || plan
      ? `/register?${new URLSearchParams({
          ...(next ? { next } : {}),
          ...(plan ? { plan } : {}),
        }).toString()}`
      : "/register";

  return (
    <AuthShell variant="login">
      <div className="space-y-1.5 pb-4">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LogIn className="size-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              ورود به حساب
            </h2>
            <p className="text-xs text-muted-foreground">
              برنامه، گزارش‌ها و مربی‌ات همین‌جا منتظرند
            </p>
          </div>
        </div>
      </div>

      {reasonMessage ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs leading-relaxed text-destructive"
        >
          {reasonMessage}
        </p>
      ) : null}

      <div className="space-y-4">
        <GoogleAuthButton mode="login" disabled={isLoading} />
        <AuthDivider label="یا با ایمیل" />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <Tabs
            value={contactType}
            onValueChange={handleContactTypeChange}
            className="w-full"
          >
            <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl">
              <TabsTrigger value="email" className="gap-1.5 rounded-lg text-xs">
                <Mail className="size-3.5" />
                ایمیل
              </TabsTrigger>
              <TabsTrigger value="phone" className="gap-1.5 rounded-lg text-xs">
                <Phone className="size-3.5" />
                موبایل
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="space-y-1.5">
            <Label htmlFor="contact" className="text-xs">
              {contactType === "email" ? "ایمیل" : "موبایل"}
            </Label>
            <Input
              id="contact"
              className="h-11 rounded-xl bg-background"
              dir="ltr"
              autoComplete={contactType === "email" ? "email" : "tel"}
              placeholder={
                contactType === "email" ? "name@example.com" : "09123456789"
              }
              {...register("contact")}
              disabled={isLoading}
            />
            {errors.contact ? (
              <p className="text-xs text-destructive">
                {errors.contact.message}
              </p>
            ) : null}
            {contactType === "phone" ? (
              <p className="text-[11px] text-muted-foreground">
                فعلاً ورود با موبایل در دسترس نیست — ایمیل یا گوگل را انتخاب کن.
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="password" className="text-xs">
                رمز عبور
              </Label>
              <Link
                href="/forgot-password"
                className="text-[11px] text-primary underline-offset-4 hover:underline"
              >
                فراموشی رمز؟
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                className="h-11 rounded-xl bg-background pe-10"
                autoComplete="current-password"
                placeholder="رمز عبور"
                {...register("password")}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-e-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
                aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            className="h-11 w-full rounded-xl text-sm font-semibold"
            disabled={isLoading || contactType === "phone"}
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                در حال ورود…
              </>
            ) : (
              "ورود به سپندتن"
            )}
          </Button>
        </form>

        <p className="pt-1 text-center text-xs text-muted-foreground">
          حساب نداری؟{" "}
          <Link
            href={registerHref}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            رایگان ثبت‌نام کن
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
