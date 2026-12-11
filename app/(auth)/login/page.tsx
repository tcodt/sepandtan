"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2, LogIn, Mail, Phone } from "lucide-react";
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
import { useLoginMutation } from "@/features/auth/hooks/use-auth-mutations";
import {
  AuthDivider,
  GoogleAuthButton,
} from "@/components/auth/google-auth-button";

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
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <Card className="border-border bg-muted/50 shadow-xl backdrop-blur-md">
        <CardHeader className="space-y-3 pb-4 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LogIn className="size-6" aria-hidden />
          </div>
          <CardTitle className="text-xl sm:text-2xl">ورود به سپندتن</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            با ایمیل یا حساب گوگل وارد شوید
          </CardDescription>
          {reasonMessage ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
              {reasonMessage}
            </p>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-4">
          <GoogleAuthButton mode="login" disabled={isLoading} />
          <AuthDivider />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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

            <div className="space-y-2">
              <Label htmlFor="contact">
                {contactType === "email" ? "ایمیل" : "موبایل"}
              </Label>
              <Input
                id="contact"
                className="h-11 bg-background"
                dir={contactType === "email" ? "ltr" : "ltr"}
                placeholder={
                  contactType === "email" ? "name@example.com" : "09123456789"
                }
                {...register("contact")}
                disabled={isLoading}
              />
              {errors.contact ? (
                <p className="text-sm text-destructive">
                  {errors.contact.message}
                </p>
              ) : null}
              {contactType === "phone" ? (
                <p className="text-[11px] text-muted-foreground">
                  ورود با موبایل هنوز فعال نیست؛ از ایمیل یا گوگل استفاده کنید.
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">رمز عبور</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-primary underline-offset-4 hover:underline"
                >
                  فراموشی رمز؟
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="رمز عبور"
                  className="h-11 bg-background pe-10"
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
                <p className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="h-11 w-full text-base font-medium"
              disabled={isLoading || contactType === "phone"}
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  در حال ورود…
                </>
              ) : (
                "ورود"
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center pb-6 pt-2">
          <p className="text-sm text-muted-foreground">
            حساب کاربری نداری؟{" "}
            <Link
              href={registerHref}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              ثبت‌نام کن
            </Link>
          </p>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
