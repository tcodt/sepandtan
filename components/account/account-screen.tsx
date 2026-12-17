"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Settings,
  Shield,
  LayoutDashboard,
  Dumbbell,
  Store,
  Package,
  ClipboardList,
  Users,
  Inbox,
  CreditCard,
  ShoppingBag,
  Heart,
  Flag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProfileHeader } from "./profile-header";
import { ProfileForm } from "./profile-form";
import { AccountSubscriptionSection } from "./account-subscription-section";
import { AccountSummaryCards } from "./account-summary-cards";
import { CoachAccountSection } from "./coach-account-section";
import { AddressesSection } from "./addresses-section";
import { ProfessionalUpgradeSection } from "./professional-upgrade-section";
import { RoleApplicationProgress } from "./role-application-progress";
import { AccountOnboardingCta } from "./account-onboarding-cta";
import { useUserStore } from "@/lib/store/user-store";
import {
  getAccountPageLinks,
  type NavContext,
  type ResolvedNavItem,
} from "@/features/auth/nav-config";
import {
  getHomePathForRole,
  needsOnboarding,
} from "@/features/onboarding/utils";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/lib/types/plan";

function normalizeRole(
  role: string | undefined | null,
): UserProfile["role"] | undefined {
  if (!role) return undefined;
  const r = role.toLowerCase();
  if (r === "user" || r === "trainee" || r === "member" || r === "author")
    return "trainee";
  if (r === "coach") return "coach";
  if (r === "seller" || r === "store") return "seller";
  if (r === "admin" || r === "superadmin" || r === "super_admin")
    return "admin";
  return role as UserProfile["role"];
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

// function roleLabel(role: string | undefined): string {
//   switch (role) {
//     case "admin":
//       return "ادمین";
//     case "seller":
//       return "فروشنده";
//     case "coach":
//       return "مربی";
//     case "trainee":
//       return "کاربر";
//     default:
//       return "کاربر";
//   }
// }

function roleStatusLabel(status: string | undefined): string {
  switch (status) {
    case "approved":
      return "تأیید‌شده";
    case "pending":
      return "در انتظار تأیید";
    case "rejected":
      return "رد شده";
    case "suspended":
      return "معلق";
    default:
      return status ?? "";
  }
}

function backMeta(role: string | undefined): { href: string; label: string } {
  if (!role) return { href: "/dashboard", label: "داشبورد" };
  return {
    href: getHomePathForRole(role as UserProfile["role"]),
    label:
      role === "seller"
        ? "پنل فروشنده"
        : role === "coach"
          ? "پنل مربی"
          : role === "admin"
            ? "پنل ادمین"
            : "داشبورد",
  };
}

/* -------------------------------------------------------------------------- */
/* Quick links                                                                */
/* -------------------------------------------------------------------------- */

function AccountQuickLinks({
  items,
  title = "دسترسی سریع",
  className,
}: {
  items: ResolvedNavItem[];
  title?: string;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section className={cn("space-y-2", className)}>
      <h2 className="px-0.5 text-sm font-semibold text-foreground">{title}</h2>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-2xl border border-border bg-card/80 p-4 backdrop-blur-sm transition-all dark:bg-card/60",
                  "hover:border-primary/40 hover:bg-card hover:shadow-sm",
                )}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
                  {item.label}
                </span>
                <ArrowLeft className="size-4 text-muted-foreground transition group-hover:text-primary" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Role hub — primary CTA per role                                            */
/* -------------------------------------------------------------------------- */

function RoleHub({ user }: { user: UserProfile }) {
  const role = normalizeRole(user.role) ?? user.role;
  const approved = user.roleStatus === "approved";
  const pending = user.roleStatus === "pending";

  if (role === "admin") {
    return (
      <Card className="border-primary/25 bg-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="size-4 text-primary" />
            پنل مدیریت
          </CardTitle>
          <CardDescription className="text-xs leading-relaxed">
            دسترسی کامل به کاربران، مربیان، فروشگاه‌ها، سفارش‌ها و گزارش‌ها.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/admin">
              <LayoutDashboard className="size-4" />
              داشبورد ادمین
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href="/admin/users">
              <Users className="size-4" />
              کاربران
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href="/admin/reports">
              <Flag className="size-4" />
              گزارش‌ها
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (role === "coach") {
    return (
      <Card
        className={cn(
          "border-border/60",
          approved && "border-emerald-500/25 bg-emerald-500/5",
          pending && "border-amber-500/25 bg-amber-500/5",
        )}
      >
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Dumbbell className="size-4 text-primary" />
              فضای مربیگری
            </CardTitle>
            <Badge
              variant={approved ? "default" : "outline"}
              className="rounded-full text-[11px]"
            >
              {approved
                ? "فعال"
                : pending
                  ? "در انتظار تأیید"
                  : roleStatusLabel(user.roleStatus)}
            </Badge>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            {approved
              ? "مدیریت هنرجو، برنامه و درخواست‌ها از پنل مربی."
              : pending
                ? "درخواست مربیگری در صف بررسی ادمین است."
                : "وضعیت حساب مربیگری فعال نیست."}
          </CardDescription>
        </CardHeader>
        {approved ? (
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/coach">
                <LayoutDashboard className="size-4" />
                پنل مربی
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/coach/clients">
                <Users className="size-4" />
                هنرجوها
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/coach/plans">
                <ClipboardList className="size-4" />
                برنامه‌ها
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/coach/requests">
                <Inbox className="size-4" />
                درخواست‌ها
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/support">
                <Inbox className="size-4" />
                پشتیبانی / تیکت‌ها
              </Link>
            </Button>
          </CardContent>
        ) : null}
      </Card>
    );
  }

  if (role === "seller") {
    return (
      <Card
        className={cn(
          "border-border/60",
          approved && "border-violet-500/25 bg-violet-500/5",
          pending && "border-amber-500/25 bg-amber-500/5",
        )}
      >
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Store className="size-4 text-primary" />
              فروشگاه شما
            </CardTitle>
            <Badge
              variant={approved ? "default" : "outline"}
              className="rounded-full text-[11px]"
            >
              {approved
                ? "فعال"
                : pending
                  ? "در انتظار تأیید"
                  : roleStatusLabel(user.roleStatus)}
            </Badge>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            {approved
              ? "محصولات، سفارش‌ها و ارسال را از پنل فروشنده مدیریت کنید."
              : pending
                ? "درخواست فروشندگی در صف بررسی است."
                : "وضعیت فروشگاه فعال نیست."}
          </CardDescription>
        </CardHeader>
        {approved ? (
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/seller">
                <LayoutDashboard className="size-4" />
                پنل فروشنده
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/seller/products">
                <Package className="size-4" />
                محصولات
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/seller/orders">
                <ClipboardList className="size-4" />
                سفارش‌ها
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/support">
                <Inbox className="size-4" />
                پشتیبانی / تیکت‌ها
              </Link>
            </Button>
          </CardContent>
        ) : null}
      </Card>
    );
  }

  /* trainee */
  return (
    <Card className="border-border/60 bg-card/50">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <ShoppingBag className="size-4 text-primary" />
          فضای کاربری
        </CardTitle>
        <CardDescription className="text-xs leading-relaxed">
          پلن تناسب‌اندام، سفارش‌های فروشگاه و علاقه‌مندی‌ها از اینجا در
          دسترس‌اند.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button asChild size="sm" className="gap-1.5">
          <Link href="/dashboard">
            <LayoutDashboard className="size-4" />
            داشبورد
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline" className="gap-1.5">
          <Link href="/account/orders">
            <ClipboardList className="size-4" />
            سفارش‌ها
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline" className="gap-1.5">
          <Link href="/wishlist">
            <Heart className="size-4" />
            علاقه‌مندی
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline" className="gap-1.5">
          <Link href="/account/billing">
            <CreditCard className="size-4" />
            پرداخت‌ها
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline" className="gap-1.5">
          <Link href="/support">
            <Inbox className="size-4" />
            پشتیبانی / تیکت‌ها
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen                                                                     */
/* -------------------------------------------------------------------------- */

export function AccountScreen() {
  const user = useUserStore((s) => s.user);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const role = normalizeRole(user?.role) ?? user?.role;
  const isCoach = role === "coach";
  const isSeller = role === "seller";
  const isAdmin = role === "admin";
  const isTrainee =
    role === "trainee" || (!isCoach && !isSeller && !isAdmin && Boolean(user));
  const isPendingPro =
    (isCoach || isSeller) &&
    Boolean(user?.roleStatus) &&
    user!.roleStatus !== "approved";

  const ctx: NavContext = {
    user,
    isAuthenticated: Boolean(isAuthenticated && user),
  };

  /** لینک‌های نقش‌محور — بدون داشبورد/تنظیمات تکراری با هدر */
  const quickLinks = getAccountPageLinks(ctx).filter(
    (item) =>
      item.id !== "dashboard" &&
      item.id !== "settings" &&
      /* هاب نقش جداگانه دارد */
      item.id !== "seller-panel" &&
      item.id !== "coach-panel" &&
      item.id !== "admin-panel",
  );

  const back = backMeta(role);

  const footerHint = isCoach
    ? "اطلاعات پروفایل مربی در پنل و صفحه عمومی مربیان نمایش داده می‌شود."
    : isSeller
      ? "سفارش‌ها و محصولات فروشگاه فقط از پنل فروشنده مدیریت می‌شوند."
      : isAdmin
        ? "عملیات مدیریتی از پنل ادمین انجام می‌شود؛ این صفحه فقط پروفایل شخصی است."
        : "تغییرات پروفایل روی برنامه، سفارش و اشتراک اثر می‌گذارند.";

  return (
    <div dir="rtl" className="min-h-screen bg-muted pb-20 lg:pb-8">
      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="-ms-2 gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <Link href={back.href}>
              <ArrowRight className="size-4" />
              <span className="hidden sm:inline">{back.label}</span>
            </Link>
          </Button>

          <h1 className="flex items-center gap-2 text-base font-bold sm:text-lg">
            حساب کاربری
          </h1>

          <Button
            variant="ghost"
            size="icon"
            asChild
            className="size-9"
            aria-label="تنظیمات"
          >
            <Link href="/settings">
              <Settings className="size-4 sm:size-5" />
            </Link>
          </Button>
        </div>

        {/* Profile identity — card lives inside ProfileHeader */}
        <ProfileHeader />

        {/* Onboarding gate — USER/trainee بدون تکمیل آنبوردینگ */}
        {user && isTrainee && needsOnboarding(user) ? (
          <AccountOnboardingCta user={user} />
        ) : null}

        {/* Role hub */}
        {user ? <RoleHub user={user} /> : null}

        {/* Coach detailed section */}
        {isCoach ? <CoachAccountSection /> : null}

        {/*
          خلاصه تناسب‌اندام و اشتراک فقط بعد از آنبوردینگ —
          قبل از آن داده معنی‌دار نیست و فرم پیش‌فرض گمراه‌کننده است.
        */}
        {isTrainee && user && !needsOnboarding(user) ? (
          <>
            <AccountSummaryCards />
            <AccountSubscriptionSection />
          </>
        ) : null}

        {/* Role-filtered quick links */}
        <AccountQuickLinks items={quickLinks} />

        {/*
          درخواست در جریان → نوار پیشرفت (تا تأیید ادمین)
          کاربر عادی → کارت اختیاری مربی/فروشنده
        */}
        {user && isPendingPro && (isCoach || isSeller) ? (
          <RoleApplicationProgress
            user={user}
            kind={isCoach ? "coach" : "seller"}
          />
        ) : null}

        {user && isTrainee && !isPendingPro ? (
          <div className="space-y-2 border-t border-border/40 pt-2">
            <p className="px-0.5 text-[11px] leading-relaxed text-muted-foreground">
              همکاری به‌عنوان مربی یا فروشنده اختیاری است. اگر مسیر حرفه‌ای
              می‌خواهی از اینجا درخواست بده.
            </p>
            <ProfessionalUpgradeSection user={{ ...user, role: "trainee" }} />
          </div>
        ) : null}

        {/* آدرس — trainee تکمیل‌شده یا seller */}
        {((isTrainee && user && !needsOnboarding(user)) || isSeller) && (
          <AddressesSection />
        )}

        {/*
          ویرایش پروفایل تناسب‌اندام:
          - trainee قبل از آنبوردینگ: فرم نشان داده نمی‌شود (باید /onboarding)
          - بعد از آنبوردینگ یا نقش‌های دیگر: فرم نمایش داده می‌شود
        */}
        {user && !(isTrainee && needsOnboarding(user)) ? (
          <div className="rounded-2xl border border-border/50 bg-card/80 p-4 backdrop-blur-sm dark:bg-card/60 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground sm:text-base">
              <Shield className="size-4 text-primary" />
              ویرایش اطلاعات
            </h2>
            <ProfileForm />
          </div>
        ) : null}

        <p className="pb-2 text-center text-[11px] text-muted-foreground sm:text-xs">
          {footerHint}
        </p>
      </div>
    </div>
  );
}
