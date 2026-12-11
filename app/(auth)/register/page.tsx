"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Flame, Mail, Phone, User } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRegisterMutation } from "@/features/auth/hooks/use-auth-mutations";
import {
  AuthDivider,
  GoogleAuthButton,
} from "@/components/auth/google-auth-button";
import type { RegisterDto } from "@/lib/types/api";

/**
 * RegisterDto (swagger): name?, email?, phone?, password?, googleIdToken?
 *
 * referralCode در swagger فعلی RegisterDto نیست؛ در بک‌اند مدل User
 * فیلدهای referralCode / referredBy دیده شده. ارسال اختیاری است تا وقتی
 * ValidationPipe اجازه دهد ثبت شود — مخصوص دعوت کاربر جدید (عمومی، نه فقط مربی).
 */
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
  /** کد دعوت از لینک اشتراک‌گذاری: /register?ref=XXXX */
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
    } else {
      if (!/^09\d{9}$/.test(contact)) {
        toast.error("شماره موبایل معتبر وارد کنید (مثال: 09123456789)");
        return;
      }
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
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <Card className="border-border bg-muted/50 shadow-xl backdrop-blur-md">
        <CardHeader className="space-y-3 pb-4 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Flame className="size-6" aria-hidden />
          </div>
          <CardTitle className="text-xl sm:text-2xl">
            ثبت‌نام در سپندتن
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            با ایمیل/موبایل یا حساب گوگل عضو شو
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <GoogleAuthButton mode="register" disabled={isLoading} />
          <AuthDivider />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">نام</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="name"
                    className="h-11 bg-background ps-9"
                    {...register("name")}
                    disabled={isLoading}
                  />
                </div>
                {errors.name ? (
                  <p className="text-xs text-destructive">
                    {errors.name.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">نام خانوادگی</Label>
                <Input
                  id="lastName"
                  className="h-11 bg-background"
                  {...register("lastName")}
                  disabled={isLoading}
                />
                {errors.lastName ? (
                  <p className="text-xs text-destructive">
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
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="email" className="gap-1.5">
                  <Mail className="size-3.5" />
                  ایمیل
                </TabsTrigger>
                <TabsTrigger value="phone" className="gap-1.5">
                  <Phone className="size-3.5" />
                  موبایل
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="space-y-1.5">
              <Label htmlFor="contact">
                {contactType === "email" ? "ایمیل" : "موبایل"}
              </Label>
              <Input
                id="contact"
                className="h-11 bg-background"
                dir="ltr"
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
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">رمز عبور</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="h-11 bg-background pe-10"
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
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">تکرار رمز عبور</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  className="h-11 bg-background pe-10"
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
                <p className="text-xs text-destructive">
                  {errors.confirmPassword.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="h-11 w-full text-base font-medium"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  در حال ثبت‌نام…
                </>
              ) : (
                "ایجاد حساب"
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center pb-6 pt-2">
          <p className="text-sm text-muted-foreground">
            قبلاً ثبت‌نام کرده‌ای؟{" "}
            <Link
              href={loginHref}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              ورود
            </Link>
          </p>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
