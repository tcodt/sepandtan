import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Inbox,
  Users,
  FileText,
  Wallet,
  UserRound,
  Settings,
  Home,
  Plus,
} from "lucide-react";

/** Desktop sidebar — primary work areas (Phase A–E core) */
export const COACH_PRIMARY_NAV: {
  href: string;
  label: string;
  icon: LucideIcon;
  description?: string;
}[] = [
  {
    href: "/coach",
    label: "داشبورد",
    icon: LayoutDashboard,
    description: "خلاصه کار امروز",
  },
  {
    href: "/coach/requests",
    label: "درخواست‌ها",
    icon: Inbox,
    description: "پذیرش و مدیریت درخواست",
  },
  {
    href: "/coach/clients",
    label: "هنرجویان",
    icon: Users,
    description: "پیشرفت و برنامه‌ها",
  },
  {
    href: "/coach/plans",
    label: "برنامه‌ها",
    icon: FileText,
    description: "قالب تمرین و تغذیه",
  },
  {
    href: "/coach/financial",
    label: "مالی",
    icon: Wallet,
    description: "کیف پول و درآمد",
  },
];

/** Mobile bottom: left of center FAB */
export const COACH_MOBILE_LEFT_TABS = [
  { href: "/coach", label: "داشبورد", icon: LayoutDashboard },
  { href: "/coach/requests", label: "درخواست‌ها", icon: Inbox },
] as const;

/** Mobile bottom: right of center FAB (هنرجویان؛ «بیشتر» ستون پنجم است) */
export const COACH_MOBILE_RIGHT_TABS = [
  { href: "/coach/clients", label: "هنرجویان", icon: Users },
] as const;

/**
 * «بیشتر» در موبایل + لینک‌های ثانویه دسکتاپ.
 * برنامه‌ها و مالی در primary هستند؛ اینجا برای دسترسی سریع از sheet نگه داشته شده‌اند.
 */
export const COACH_SECONDARY_NAV: {
  href: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/coach/plans", label: "برنامه‌ها", icon: FileText },
  { href: "/coach/financial", label: "مالی", icon: Wallet },
  { href: "/account", label: "حساب کاربری", icon: UserRound },
  { href: "/settings", label: "تنظیمات", icon: Settings },
];

/** فقط حساب / تنظیمات / خانه در فوتر سایدبار دسکتاپ */
export const COACH_DESKTOP_FOOTER_NAV = COACH_SECONDARY_NAV.filter(
  (i) => i.href === "/" || i.href === "/account" || i.href === "/settings",
);

export const COACH_CENTER_ACTION = {
  href: "/coach/plans/new",
  label: "برنامه جدید",
  icon: Plus,
} as const;

/** Hide mobile nav / full-bleed builder */
export const COACH_BUILDER_ROUTES = [
  "/coach/plans/new",
  // edit: /coach/plans/[id]/edit
] as const;

export function isCoachBuilderRoute(pathname: string): boolean {
  const p = (pathname || "/").replace(/\/+$/, "") || "/";
  if (p === "/coach/plans/new" || p.startsWith("/coach/plans/new/"))
    return true;
  if (/^\/coach\/plans\/[^/]+\/edit$/.test(p)) return true;
  return false;
}

const EXACT = new Set(["/", "/coach"]);

export function isCoachNavActive(pathname: string, href: string): boolean {
  const normalized = (pathname || "/").replace(/\/+$/, "") || "/";
  const base = href.replace(/\/+$/, "") || "/";
  if (EXACT.has(href) || EXACT.has(base)) return normalized === base;
  return normalized === base || normalized.startsWith(`${base}/`);
}
