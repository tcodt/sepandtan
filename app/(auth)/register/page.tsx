"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Flame, Loader2, Mail, Phone, User } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRegisterMutation } from "@/features/auth/hooks/use-auth-mutations";
import {
  AuthDivider,
  GoogleAuthButton,
} from "@/components/auth/google-auth-button";
import { AuthShell } from "@/components/auth/auth-shell";
import type { RegisterDto } from "@/lib/types/api";

const registerSchema = z
  .object({
    name: z.string().min(2, "نام باید حداقل ۲ کاراکتر باشد"),
    lastName: z.string().min(2, "نام خانوادگی باید حداقل ۲ کاراکتر باشد"),
    contact: z.string().min(1, "این فیلد الزامی است"),
    password: z
      .string()
      .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد")
      .max(72, "حداکثر ۷۲ کاراکتر"),
    confirmPassword: z.string(),
    referralCode: z
      .string()
      .trim()
      .max(32, "کد دعوت حداکثر ۳۲ کاراکتر")
      .optional()
      .or(z.literal("")),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "رمز عبور و تکرار آن یکسان نیستند",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

function buildRegisterDto(
  data: RegisterForm,
  contactType: "email" | "phone",
): RegisterDto & { referralCode?: string } {
  const contact = data.contact.trim();
  const fullName = `${data.name.trim()} ${data.lastName.trim()}`.trim();
  const code = data.referralCode?.trim();
  return {
    name: fullName,
    email: contactType === "email" ? contact : undefined,
    phone: contactType === "phone" ? contact : undefined,
    password: data.password,
    ...(code ? { referralCode: code } : {}),
  };
}

export default function RegisterPage() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const plan = searchParams.get("plan");
  const refFromUrl =
    searchParams.get("ref")?.trim() ||
    searchParams.get("referral")?.trim() ||
    "";

  const [contactType, setContactType] = useState<"email" | "phone">("email");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const registerMutation = useRegisterMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    clearErrors,
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      lastName: "",
      contact: "",
      password: "",
      confirmPassword: "",
      referralCode: refFromUrl,
    },
  });

  useEffect(() => {
    if (refFromUrl) {
      setValue("referralCode", refFromUrl, { shouldDirty: false });
    }
  }, [refFromUrl, setValue]);

  const isLoading = registerMutation.isPending;

  const handleContactTypeChange = (value: string) => {
    setContactType(value as "email" | "phone");
    setValue("contact", "");
    clearErrors("contact");
  };

  const onSubmit = (data: RegisterForm) => {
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
    } else if (!/^09\d{9}$/.test(contact)) {
      toast.error("شماره موبایل معتبر وارد کنید (مثال: 09123456789)");
      return;
    }

    registerMutation.mutate(buildRegisterDto(data, contactType));
  };

  const loginHref =
    next || plan
      ? `/login?${new URLSearchParams({
          ...(next ? { next } : {}),
          ...(plan ? { plan } : {}),
        }).toString()}`
      : "/login";

  return (
    <AuthShell variant="register">
      {/* <AuthSteps current={1} /> */}

      <div className="space-y-1.5 pb-4">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Flame className="size-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              ساخت حساب سپندتن
            </h2>
            <p className="text-xs text-muted-foreground">
              کمتر از ۲ دقیقه، بعدش می‌توانی هدف و برنامه‌ات را تنظیم کنی
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <GoogleAuthButton mode="register" disabled={isLoading} />
        <AuthDivider label="یا با مشخصات خودت" />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs">
                نام
              </Label>
              <div className="relative">
                <User className="pointer-events-none absolute inset-s-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="name"
                  className="h-11 rounded-xl bg-background ps-9"
                  autoComplete="given-name"
                  {...register("name")}
                  disabled={isLoading}
                />
              </div>
              {errors.name ? (
                <p className="text-[11px] text-destructive">
                  {errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName" className="text-xs">
                نام خانوادگی
              </Label>
              <Input
                id="lastName"
                className="h-11 rounded-xl bg-background"
                autoComplete="family-name"
                {...register("lastName")}
                disabled={isLoading}
              />
              {errors.lastName ? (
                <p className="text-[11px] text-destructive">
                  {errors.lastName.message}
                </p>
              ) : null}
            </div>
          </div>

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
              <p className="text-[11px] text-destructive">
                {errors.contact.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs">
                رمز عبور
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="h-11 rounded-xl bg-background pe-10"
                  autoComplete="new-password"
                  {...register("password")}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="absolute inset-e-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword((v) => !v)}
                  tabIndex={-1}
                  aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password ? (
                <p className="text-[11px] text-destructive">
                  {errors.password.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-xs">
                تکرار رمز
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  className="h-11 rounded-xl bg-background pe-10"
                  autoComplete="new-password"
                  {...register("confirmPassword")}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="absolute inset-e-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowConfirm((v) => !v)}
                  tabIndex={-1}
                  aria-label={showConfirm ? "مخفی کردن رمز" : "نمایش رمز"}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.confirmPassword ? (
                <p className="text-[11px] text-destructive">
                  {errors.confirmPassword.message}
                </p>
              ) : null}
            </div>
          </div>

          {/* <div className="space-y-1.5">
            <Label
              htmlFor="referralCode"
              className="flex items-center gap-1.5 text-xs"
            >
              <Gift className="size-3.5 text-muted-foreground" />
              کد دعوت (اختیاری)
            </Label>
            <Input
              id="referralCode"
              className="h-11 rounded-xl bg-background font-mono text-sm"
              dir="ltr"
              placeholder="اگر لینک دعوت داشتی"
              {...register("referralCode")}
              disabled={isLoading}
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              با لینک دعوت دوست یا مربی، کد خودکار پر می‌شود.
            </p>
          </div> */}

          <Button
            type="submit"
            className="h-11 w-full rounded-xl text-sm font-semibold"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                در حال ساخت حساب…
              </>
            ) : (
              "ادامه و ساخت حساب"
            )}
          </Button>
        </form>

        <p className="pt-1 text-center text-xs text-muted-foreground">
          قبلاً ثبت‌نام کرده‌ای؟{" "}
          <Link
            href={loginHref}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            ورود
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
