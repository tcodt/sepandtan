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

export type CoachNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  description?: string;
};

/**
 * Desktop primary — full coach work surface
 * Order matches daily workflow.
 */
export const COACH_PRIMARY_NAV: CoachNavItem[] = [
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
    description: "کیف پول و برداشت",
  },
  {
    href: "/coach/profile",
    label: "پروفایل مربی",
    icon: UserRound,
    description: "تخصص، مدرک، حضور، نظرات",
  },
];

/** Mobile bottom bar — left of center FAB */
export const COACH_MOBILE_LEFT_TABS: CoachNavItem[] = [
  { href: "/coach", label: "داشبورد", icon: LayoutDashboard },
  { href: "/coach/requests", label: "درخواست‌ها", icon: Inbox },
];

/** Mobile bottom bar — right of center FAB (before «بیشتر») */
export const COACH_MOBILE_RIGHT_TABS: CoachNavItem[] = [
  { href: "/coach/clients", label: "هنرجویان", icon: Users },
];

/**
 * Mobile «بیشتر» sheet + items not on the bottom bar
 * Plans / financial / profile live here so every option is reachable.
 */
export const COACH_SECONDARY_NAV: CoachNavItem[] = [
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
    description: "کیف پول و برداشت",
  },
  {
    href: "/coach/profile",
    label: "پروفایل مربی",
    icon: UserRound,
    description: "تخصص، مدرک، حضور",
  },
  { href: "/", label: "خانه", icon: Home },
  { href: "/account", label: "حساب کاربری", icon: UserRound },
  { href: "/settings", label: "تنظیمات", icon: Settings },
];

/**
 * Desktop sidebar footer — account shortcuts only
 * (profile is already in primary)
 */
export const COACH_DESKTOP_FOOTER_NAV: CoachNavItem[] = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/account", label: "حساب کاربری", icon: UserRound },
  { href: "/settings", label: "تنظیمات", icon: Settings },
];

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
