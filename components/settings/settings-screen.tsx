"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  CircleUserRound,
  Info,
  Languages,
  Monitor,
  Moon,
  Ruler,
  Settings2,
  Shield,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { LogoutDialog } from "@/components/common/logout-dialog";
import { SettingsSection } from "./settings-section";
import { SettingsRow } from "./settings-row";
import { useSettingsStore } from "@/lib/store/settings-store";
import { useUserStore } from "@/lib/store/user-store";
import { cn } from "@/lib/utils";

const ROLE_FA: Record<string, string> = {
  USER: "کاربر",
  user: "کاربر",
  COACH: "مربی",
  coach: "مربی",
  STORE: "فروشنده",
  store: "فروشنده",
  ADMIN: "ادمین",
  admin: "ادمین",
  SUPERADMIN: "سوپرادمین",
};

function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled,
}: {
  value: T;
  options: { value: T; label: string; icon?: React.ReactNode }[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      className={cn(
        "inline-flex rounded-xl border border-border/70 bg-muted/50 p-0.5",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors",
              active
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsScreen() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const user = useUserStore((s) => s.user);

  const {
    notificationsEnabled,
    workoutReminders,
    mealReminders,
    weeklyReport,
    weightUnit,
    heightUnit,
    language,
    reduceMotion,
    setNotificationsEnabled,
    setWorkoutReminders,
    setMealReminders,
    setWeeklyReport,
    setWeightUnit,
    setHeightUnit,
    setLanguage,
    setReduceMotion,
    resetPreferences,
  } = useSettingsStore();

  /* Sync reduce-motion preference to document for CSS/Framer consumers */
  useEffect(() => {
    const root = document.documentElement;
    if (reduceMotion) root.setAttribute("data-reduce-motion", "true");
    else root.removeAttribute("data-reduce-motion");
  }, [reduceMotion]);

  const displayName = user?.name?.trim() || "کاربر سپندتن";
  const initial = displayName.charAt(0) || "س";
  const roleKey = String(user?.role ?? "USER");
  const roleLabel = ROLE_FA[roleKey] ?? roleKey;
  const contact = user?.email || user?.phone || null;

  return (
    <div dir="rtl" className="relative min-h-dvh bg-background pb-24 lg:pb-10">
      {/* Ambient — SepandTan signature */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
      >
        <div className="absolute -inset-s-20 top-0 size-72 rounded-full bg-primary/12 blur-3xl dark:bg-primary/18" />
        <div className="absolute -inset-e-16 top-40 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-3xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="h-9 gap-1.5 rounded-xl px-2"
          >
            <Link href="/dashboard">
              <ArrowRight className="size-4" />
              <span className="text-xs sm:text-sm">داشبورد</span>
            </Link>
          </Button>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Settings2 className="size-4" />
            <span className="text-sm font-semibold text-foreground">
              تنظیمات
            </span>
          </div>
          <div className="w-16" aria-hidden />
        </div>

        {/* Profile hero card */}
        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card/90 shadow-sm backdrop-blur-md">
          <div className="h-1.5 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
          <div className="flex items-center gap-3.5 p-4 sm:p-5">
            <Avatar className="size-14 ring-2 ring-primary/20 sm:size-16">
              <AvatarImage src={user?.avatarUrl || undefined} alt="" />
              <AvatarFallback className="bg-primary/15 text-lg font-bold text-primary">
                {initial}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold text-foreground sm:text-lg">
                  {displayName}
                </h1>
                <Badge variant="secondary" className="text-[10px] font-medium">
                  {roleLabel}
                </Badge>
              </div>
              {contact ? (
                <p
                  className="mt-0.5 truncate text-xs text-muted-foreground"
                  dir="ltr"
                >
                  {contact}
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  حساب سپندتن شما
                </p>
              )}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button
                  asChild
                  size="sm"
                  variant="secondary"
                  className="h-8 rounded-lg text-xs"
                >
                  <Link href="/account" className="gap-1.5">
                    <CircleUserRound className="size-3.5" />
                    مدیریت حساب
                  </Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-lg text-xs"
                >
                  <Link href="/account/billing" className="gap-1.5">
                    اشتراک و پرداخت
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Appearance */}
        <SettingsSection title="ظاهر" description="تم و حس بصری اپ" icon={Sun}>
          <SettingsRow
            label="حالت نمایش"
            description={
              resolvedTheme === "dark"
                ? "الان تاریک فعال است"
                : "الان روشن فعال است"
            }
          >
            <Segmented
              value={(theme as "light" | "dark" | "system") || "system"}
              onChange={(v) => {
                setTheme(v);
                toast.success(
                  v === "light"
                    ? "تم روشن"
                    : v === "dark"
                      ? "تم تاریک"
                      : "تم سیستم",
                );
              }}
              options={[
                {
                  value: "light",
                  label: "روشن",
                  icon: <Sun className="size-3.5" />,
                },
                {
                  value: "dark",
                  label: "تاریک",
                  icon: <Moon className="size-3.5" />,
                },
                {
                  value: "system",
                  label: "سیستم",
                  icon: <Monitor className="size-3.5" />,
                },
              ]}
            />
          </SettingsRow>
          <SettingsRow
            label="کاهش حرکت"
            description="انیمیشن‌ها را برای راحتی بیشتر کم می‌کند"
          >
            <Switch
              checked={reduceMotion}
              onCheckedChange={(v) => {
                setReduceMotion(v);
                toast.success(v ? "کاهش حرکت روشن شد" : "انیمیشن‌ها فعال شد");
              }}
              aria-label="کاهش حرکت"
            />
          </SettingsRow>
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection
          title="اعلان‌ها"
          description="یادآوری تمرین و گزارش هفتگی"
          icon={Bell}
        >
          <SettingsRow
            label="اعلان‌های سپندتن"
            description="کلید اصلی؛ خاموش کردن همه را قطع می‌کند"
          >
            <Switch
              checked={notificationsEnabled}
              onCheckedChange={(v) => {
                setNotificationsEnabled(v);
                toast.success(v ? "اعلان‌ها فعال شد" : "اعلان‌ها خاموش شد");
              }}
              aria-label="اعلان‌ها"
            />
          </SettingsRow>
          <SettingsRow
            label="یادآوری تمرین"
            description="قبل از جلسه تمرین"
            disabled={!notificationsEnabled}
          >
            <Switch
              checked={workoutReminders && notificationsEnabled}
              disabled={!notificationsEnabled}
              onCheckedChange={(v) => {
                setWorkoutReminders(v);
                toast.success(v ? "یادآوری تمرین روشن" : "یادآوری تمرین خاموش");
              }}
              aria-label="یادآوری تمرین"
            />
          </SettingsRow>
          <SettingsRow
            label="یادآوری وعده"
            description="برای ثبت تغذیه روزانه"
            disabled={!notificationsEnabled}
          >
            <Switch
              checked={mealReminders && notificationsEnabled}
              disabled={!notificationsEnabled}
              onCheckedChange={(v) => {
                setMealReminders(v);
                toast.success(v ? "یادآوری وعده روشن" : "یادآوری وعده خاموش");
              }}
              aria-label="یادآوری وعده"
            />
          </SettingsRow>
          <SettingsRow
            label="گزارش هفتگی"
            description="خلاصه پیشرفت هر هفته"
            disabled={!notificationsEnabled}
          >
            <Switch
              checked={weeklyReport && notificationsEnabled}
              disabled={!notificationsEnabled}
              onCheckedChange={(v) => {
                setWeeklyReport(v);
                toast.success(v ? "گزارش هفتگی روشن" : "گزارش هفتگی خاموش");
              }}
              aria-label="گزارش هفتگی"
            />
          </SettingsRow>
        </SettingsSection>

        {/* Units & language */}
        <SettingsSection
          title="واحد و زبان"
          description="نمایش وزن، قد و زبان رابط"
          icon={Ruler}
        >
          <SettingsRow label="واحد وزن" description="در نمودارها و ثبت وزن">
            <Segmented
              value={weightUnit}
              onChange={(v) => {
                setWeightUnit(v);
                toast.success(v === "kg" ? "کیلوگرم" : "پوند");
              }}
              options={[
                { value: "kg", label: "kg" },
                { value: "lb", label: "lb" },
              ]}
            />
          </SettingsRow>
          <SettingsRow label="واحد قد">
            <Segmented
              value={heightUnit}
              onChange={(v) => {
                setHeightUnit(v);
                toast.success(v === "cm" ? "سانتی‌متر" : "فوت");
              }}
              options={[
                { value: "cm", label: "cm" },
                { value: "ft", label: "ft" },
              ]}
            />
          </SettingsRow>
          <SettingsRow
            label="زبان"
            description="رابط کاربری (محتوای برنامه بعداً کامل می‌شود)"
          >
            <Segmented
              value={language}
              onChange={(v) => {
                setLanguage(v);
                toast.success(v === "fa" ? "زبان: فارسی" : "Language: English");
              }}
              options={[
                {
                  value: "fa",
                  label: "فارسی",
                  icon: <Languages className="size-3.5" />,
                },
                { value: "en", label: "EN" },
              ]}
            />
          </SettingsRow>
        </SettingsSection>

        {/* Account shortcuts */}
        <SettingsSection
          title="حساب و امنیت"
          description="پروفایل، آدرس و پشتیبانی"
          icon={User}
        >
          <Link
            href="/account"
            className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <span className="flex items-center gap-2.5 text-sm">
              <User className="size-4 text-muted-foreground" />
              پروفایل و نقش‌ها
            </span>
            <ChevronLeft className="size-4 text-muted-foreground" />
          </Link>
          <Link
            href="/account/addresses"
            className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <span className="flex items-center gap-2.5 text-sm">
              <Shield className="size-4 text-muted-foreground" />
              آدرس‌های من
            </span>
            <ChevronLeft className="size-4 text-muted-foreground" />
          </Link>
          <Link
            href="/account/orders"
            className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <span className="flex items-center gap-2.5 text-sm">
              <Info className="size-4 text-muted-foreground" />
              سفارش‌ها
            </span>
            <ChevronLeft className="size-4 text-muted-foreground" />
          </Link>
        </SettingsSection>

        {/* More */}
        <SettingsSection title="درباره و پشتیبانی" icon={Info}>
          <Link
            href="/about"
            className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <span className="flex items-center gap-2.5 text-sm">
              درباره سپندتن
            </span>
            <ChevronLeft className="size-4 text-muted-foreground" />
          </Link>
          <Link
            href="/contact"
            className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <span className="flex items-center gap-2.5 text-sm">
              ارتباط با ما
            </span>
            <ChevronLeft className="size-4 text-muted-foreground" />
          </Link>
          <Link
            href="/support"
            className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <span className="flex items-center gap-2.5 text-sm">
              پشتیبانی و تیکت‌ها
            </span>
            <ChevronLeft className="size-4 text-muted-foreground" />
          </Link>
          <SettingsRow
            label="بازنشانی تنظیمات محلی"
            description="تم و اعلان‌های ذخیره‌شده روی این دستگاه"
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-lg text-xs"
              onClick={() => {
                resetPreferences();
                toast.success("تنظیمات محلی به حالت پیش‌فرض برگشت");
              }}
            >
              بازنشانی
            </Button>
          </SettingsRow>
        </SettingsSection>

        <LogoutDialog
          triggerClassName="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-destructive text-sm font-semibold text-destructive-foreground shadow-lg shadow-destructive/15 hover:bg-destructive/90 sm:h-12"
          triggerLabel="خروج از حساب"
        />

        <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[11px] text-muted-foreground">
          <Sparkles className="size-3 text-primary" />
          سپندتن · تنظیمات روی این دستگاه ذخیره می‌شود
        </p>
      </div>
    </div>
  );
}
