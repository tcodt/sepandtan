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

/** Desktop sidebar — primary work areas */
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

export const COACH_MOBILE_LEFT_TABS = [
  { href: "/coach", label: "داشبورد", icon: LayoutDashboard },
  { href: "/coach/requests", label: "درخواست‌ها", icon: Inbox },
] as const;

export const COACH_MOBILE_RIGHT_TABS = [
  { href: "/coach/clients", label: "هنرجویان", icon: Users },
] as const;

export const COACH_SECONDARY_NAV: {
  href: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/coach/plans", label: "برنامه‌ها", icon: FileText },
  { href: "/coach/financial", label: "مالی", icon: Wallet },
  { href: "/coach/profile", label: "پروفایل مربی", icon: UserRound },
  { href: "/account", label: "حساب کاربری", icon: UserRound },
  { href: "/settings", label: "تنظیمات", icon: Settings },
];

export const COACH_DESKTOP_FOOTER_NAV = COACH_SECONDARY_NAV.filter(
  (i) =>
    i.href === "/" ||
    i.href === "/account" ||
    i.href === "/settings" ||
    i.href === "/coach/profile",
);

export const COACH_CENTER_ACTION = {
  href: "/coach/plans/new",
  label: "برنامه جدید",
  icon: Plus,
} as const;

export const COACH_BUILDER_ROUTES = ["/coach/plans/new"] as const;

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
