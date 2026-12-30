/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { useTheme } from "next-themes";
import {
  Loader2,
  LayoutDashboard,
  Users,
  LogOut,
  UserCheck,
  Store,
  Menu,
  ShieldCheck,
  Sun,
  Moon,
  User,
  X,
  Tags,
  Package,
  Award,
  Palette,
  Target,
  FolderTree,
  Dumbbell,
  Activity,
  Home,
  Wrench,
  Apple,
  CreditCard,
  MessageSquare,
  Wallet,
  ClipboardList,
  MapPinned,
  FileText,
  Flag,
  Shield,
  TicketPercent,
  Truck,
  Globe2,
  Images,
  Search,
  ChevronDown,
  ChevronLeft,
  Command,
  Sparkles,
  Settings2,
  ImageIcon,
  FileSearch,
} from "lucide-react";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useRequireAuth } from "@/hooks/use-require-auth";

/* -------------------------------------------------------------------------- */
/*                                Nav config                                  */
/* -------------------------------------------------------------------------- */

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    id: "overview",
    label: "نمای کلی",
    items: [{ href: "/admin", label: "داشبورد", icon: LayoutDashboard }],
  },
  {
    id: "people",
    label: "کاربران و نقش‌ها",
    items: [
      { href: "/admin/users", label: "کاربران", icon: Users },
      { href: "/admin/coaches", label: "مربیان", icon: UserCheck },
      { href: "/admin/stores", label: "فروشندگان", icon: Store },
      { href: "/admin/certifications", label: "مدارک مربی", icon: Shield },
      { href: "/admin/achievements", label: "دستاورد مربی", icon: Award },
    ],
  },
  {
    id: "content",
    label: "برنامه و محتوا",
    items: [
      {
        href: "/admin/plan-requests",
        label: "درخواست برنامه",
        icon: ClipboardList,
      },
      {
        href: "/admin/coach-plans",
        label: "قالب برنامه‌ها",
        icon: ClipboardList,
      },
      {
        href: "/admin/user-plans",
        label: "برنامه کاربران",
        icon: FileText,
      },
      { href: "/admin/training-goals", label: "اهداف تمرینی", icon: Target },
      { href: "/admin/specialty", label: "تخصص‌ها", icon: Tags },
      { href: "/admin/muscle-group", label: "گروه عضلانی", icon: Dumbbell },
      { href: "/admin/exercise", label: "حرکت‌ها", icon: Activity },
      { href: "/admin/equipment", label: "تجهیزات", icon: Wrench },
      { href: "/admin/food", label: "غذاها", icon: Apple },
    ],
  },
  {
    id: "commerce",
    label: "فروشگاه و مالی",
    items: [
      { href: "/admin/products", label: "محصولات", icon: Package },
      { href: "/admin/orders", label: "سفارش‌ها", icon: Package },
      { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: FolderTree },
      { href: "/admin/brands", label: "برندها", icon: Award },
      { href: "/admin/colors", label: "رنگ‌ها", icon: Palette },
      {
        href: "/admin/attribute-definitions",
        label: "تعریف ویژگی",
        icon: Tags,
      },
      { href: "/admin/shipping", label: "ارسال", icon: Truck },
      { href: "/admin/payments", label: "پرداخت‌ها", icon: CreditCard },
      { href: "/admin/discounts", label: "تخفیف‌ها", icon: TicketPercent },
      { href: "/admin/wallet", label: "کیف پول", icon: Wallet },
    ],
  },
  {
    id: "subscriptions",
    label: "اشتراک",
    items: [
      {
        href: "/admin/subscription-plans",
        label: "پلن اشتراک",
        icon: CreditCard,
      },
      {
        href: "/admin/subscriptions",
        label: "اشتراک کاربران",
        icon: CreditCard,
      },
    ],
  },
  {
    id: "engagement",
    label: "پشتیبانی و نظرات",
    items: [
      { href: "/admin/tickets", label: "تیکت‌ها", icon: MessageSquare },
      {
        href: "/admin/reviews",
        label: "نظرات محصول و مربی",
        icon: MessageSquare,
      },
      { href: "/admin/store-reviews", label: "نظرات فروشگاه", icon: Store },
      { href: "/admin/reports", label: "گزارش‌ها", icon: Flag },
    ],
  },
  {
    id: "system",
    label: "سیستم",
    items: [
      { href: "/admin/countries", label: "کشورها", icon: Globe2 },
      { href: "/admin/province", label: "استان و شهر", icon: MapPinned },
      { href: "/admin/media", label: "رسانه", icon: Images },
    ],
  },
  {
    id: "site-content",
    label: "سایت و محتوا",
    items: [
      { href: "/admin/settings", label: "تنظیمات سایت", icon: Settings2 },
      { href: "/admin/banners", label: "بنرها", icon: ImageIcon },
      { href: "/admin/seo", label: "سئو و صفحات", icon: FileSearch },
    ],
  },
  {
    id: "quick",
    label: "دسترسی سریع",
    items: [
      { href: "/", label: "سایت", icon: Home },
      { href: "/account", label: "حساب کاربری", icon: User },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* -------------------------------------------------------------------------- */
/*                              Theme toggle                                  */
/* -------------------------------------------------------------------------- */

function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          "h-9 w-9 shrink-0 rounded-xl border border-border/60",
          className,
        )}
        aria-label="تغییر تم"
        disabled
      >
        <Sun className="h-4 w-4 opacity-0" />
      </Button>
    );
  }

  const isDark = resolvedTheme === "dark";
  const next = isDark ? "light" : "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        "group relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-border/60",
        "text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
      onClick={() => setTheme(next)}
      aria-label={isDark ? "حالت روشن" : "حالت تاریک"}
      title={isDark ? "حالت روشن" : "حالت تاریک"}
    >
      <span className="absolute inset-0 bg-linear-to-br from-primary/10 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </Button>
  );
}

/* -------------------------------------------------------------------------- */
/*                          Icon-first theme logo                             */
/* -------------------------------------------------------------------------- */

function ThemeLogo({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [imageOk, setImageOk] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={cn("rounded-xl bg-muted", className)}
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
    );
  }

  const src =
    resolvedTheme === "dark"
      ? "/images/logo-st-light.png"
      : "/images/logo-st-dark.png";

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-xl ring-1 ring-border/60",
        imageOk ? "bg-transparent" : "bg-primary/10 text-primary",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {!imageOk && <ShieldCheck className="h-1/2 w-1/2" aria-hidden="true" />}
      <Image
        key={src}
        src={src}
        alt="سپندتن"
        width={size}
        height={size}
        className={cn(
          "absolute inset-0 h-full w-full rounded-xl object-cover transition-opacity duration-200",
          imageOk ? "opacity-100" : "opacity-0",
        )}
        priority
        onLoad={() => setImageOk(true)}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Nav list                                    */
/* -------------------------------------------------------------------------- */

function NavList({
  pathname,
  onNavigate,
  query,
  onQueryChange,
  searchRef,
}: {
  pathname: string;
  onNavigate?: () => void;
  query: string;
  onQueryChange: (v: string) => void;
  searchRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const navRef = useRef<HTMLElement | null>(null);
  const activeRef = useRef<HTMLAnchorElement | null>(null);
  const didInitialScroll = useRef(false);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navGroups;
    return navGroups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) =>
            i.label.toLowerCase().includes(q) ||
            i.href.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [query]);

  const toggleGroup = (id: string) =>
    setCollapsed((c) => ({ ...c, [id]: !c[id] }));

  const hasQuery = query.trim().length > 0;

  /* ---------------------------------------------------------------------- */
  /*  Smart auto-scroll: keep the active item comfortably in view           */
  /* ---------------------------------------------------------------------- */
  useEffect(() => {
    const nav = navRef.current;
    const active = activeRef.current;
    if (!nav || !active) return;

    // Wait a frame so layout (incl. expanded groups) is settled.
    const raf = requestAnimationFrame(() => {
      const navRect = nav.getBoundingClientRect();
      const itemRect = active.getBoundingClientRect();

      // Where the item currently sits relative to the visible nav viewport.
      const itemTop = itemRect.top - navRect.top + nav.scrollTop;
      const itemBottom = itemTop + itemRect.height;

      // Comfort zone: keep the item within the middle band of the viewport
      // so it never sits flush against the edges (which feels jarring).
      const comfortTop = nav.scrollTop + nav.clientHeight * 0.25;
      const comfortBottom = nav.scrollTop + nav.clientHeight * 0.75;

      const isInComfortZone =
        itemTop >= comfortTop && itemBottom <= comfortBottom;

      // On very first load, always center; afterwards only nudge if needed.
      const shouldScroll = !didInitialScroll.current || !isInComfortZone;
      didInitialScroll.current = true;

      if (!shouldScroll) return;

      // Center the active item in the nav viewport.
      const target = itemTop - nav.clientHeight / 2 + itemRect.height / 2;

      nav.scrollTo({
        top: Math.max(0, target),
        behavior: "smooth",
      });
    });

    return () => cancelAnimationFrame(raf);
  }, [pathname, query, filteredGroups]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Search */}
      <div className="px-3 pb-2 pt-3">
        <div className="group relative">
          <Search
            className="pointer-events-none absolute inset-e-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="جستجوی منو..."
            aria-label="جستجوی منو"
            className={cn(
              "h-9 w-full rounded-xl border border-border/60 bg-background/60 ps-11 pe-10 text-xs",
              "placeholder:text-muted-foreground/70",
              "outline-none transition-all duration-200",
              "focus:border-primary/50 focus:bg-background focus:ring-2 focus:ring-primary/15",
            )}
          />
          <kbd
            className={cn(
              "pointer-events-none absolute inset-s-2 top-1/2 -translate-y-1/2 items-center gap-0.5 rounded-md border border-border/60 bg-muted/60 px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground",
              "sm:flex",
            )}
            aria-hidden="true"
          >
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </div>
      </div>

      {/* Groups */}
      <nav
        ref={navRef}
        className={cn(
          "min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3",
          "scroll-smooth",
          "scrollbar-thin [scrollbar-color:transparent_transparent]",
          "hover:[scrollbar-color:rgba(148,163,184,0.35)_transparent]",
          "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:bg-transparent",
          "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent",
          "hover:[&::-webkit-scrollbar-thumb]:bg-zinc-400/30",
        )}
        aria-label="منوی ادمین"
      >
        {filteredGroups.length === 0 && (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            نتیجه‌ای یافت نشد
          </div>
        )}

        {filteredGroups.map((group) => {
          const isCollapsed = !hasQuery && collapsed[group.id];
          return (
            <div key={group.id} className="pb-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs font-semibold uppercase tracking-wider",
                  "text-muted-foreground/80 transition-colors hover:text-foreground",
                  hasQuery && "cursor-default",
                )}
                aria-expanded={!isCollapsed}
                disabled={hasQuery}
              >
                <span>{group.label}</span>
                <ChevronDown
                  className={cn(
                    "h-3 w-3 transition-transform duration-200",
                    isCollapsed && "-rotate-90",
                    hasQuery && "opacity-0",
                  )}
                  aria-hidden="true"
                />
              </button>

              {!isCollapsed && (
                <div className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        ref={active ? activeRef : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium",
                          "transition-all duration-150",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                          active
                            ? "bg-linear-to-r from-primary/15 to-primary/5 text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
                            : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                        )}
                      >
                        {/* Active left accent bar */}
                        <span
                          className={cn(
                            "absolute inset-y-1.5 inset-s-0 w-0.5 rounded-full bg-primary transition-all duration-200",
                            active ? "opacity-100" : "opacity-0",
                          )}
                          aria-hidden="true"
                        />
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                            active
                              ? "bg-primary/15 text-primary"
                              : "bg-muted/60 text-muted-foreground group-hover:bg-muted group-hover:text-foreground",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden={true} />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Brand / Sidebar header                          */
/* -------------------------------------------------------------------------- */

function BrandHeader({ name }: { name?: string | null }) {
  return (
    <div className="relative flex h-16 shrink-0 items-center gap-3 border-b border-border/60 px-4">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/40 to-transparent" />
      <ThemeLogo size={36} className="h-9 w-9" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-bold text-foreground">
            {name || "پنل ادمین"}
          </span>
          <Sparkles
            className="h-3 w-3 shrink-0 text-primary/70"
            aria-hidden="true"
          />
        </div>
        <div className="truncate text-[10px] text-muted-foreground">
          سپندتن · مربی شخصی هوشمند
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                User chip                                   */
/* -------------------------------------------------------------------------- */

function UserChip({
  onLogout,
  user,
}: {
  onLogout: () => void;
  user?: { avatarUrl?: string | null; name?: string | null } | null;
}) {
  // Derive initials from auth user if available; keep resilient.
  const initials = "AD"; // replace with real user initials if you have them

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/60 p-1.5">
      <Link
        href="/account"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary to-primary/60 text-[11px] font-bold text-primary-foreground"
      >
        {user?.avatarUrl ? (
          <Image
            src={user.avatarUrl}
            alt={user.name ?? ""}
            width={32}
            height={32}
            className="h-full w-full rounded-lg object-cover"
          />
        ) : (
          initials
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[11px] font-semibold text-foreground">
          مدیر سیستم
        </div>
        <div className="truncate text-[9px] text-muted-foreground">Admin</div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onLogout}
        aria-label="خروج"
        title="خروج"
        className="h-7 w-7 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Breadcrumb helper                               */
/* -------------------------------------------------------------------------- */

function findLabel(pathname: string): string {
  for (const g of navGroups) {
    for (const i of g.items) {
      if (isActive(pathname, i.href)) return i.label;
    }
  }
  return "پنل ادمین";
}

/* -------------------------------------------------------------------------- */
/*                                 Layout                                     */
/* -------------------------------------------------------------------------- */

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isReady, isAuthenticated } = useRequireAuth({
    allowedRoles: ["admin"],
    redirectToLogin: "/login",
  });
  const { logout, user } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [query, setQuery] = useState("");
  const desktopSearchRef = useRef<HTMLInputElement | null>(null);

  // Global ⌘K / Ctrl+K to focus search, Esc to clear
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        desktopSearchRef.current?.focus();
        desktopSearchRef.current?.select();
      }
      if (
        e.key === "Escape" &&
        document.activeElement === desktopSearchRef.current
      ) {
        setQuery("");
        desktopSearchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close mobile sheet on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl" />
            <Loader2
              className="relative h-8 w-8 animate-spin text-primary"
              aria-hidden="true"
            />
          </div>
          <p className="text-xs text-muted-foreground">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const currentLabel = findLabel(pathname);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* --------------------------- Desktop sidebar -------------------------- */}
      <aside
        className={cn(
          "relative hidden h-screen w-64 shrink-0 flex-col border-e border-border/60 md:sticky md:top-0 md:flex",
          "bg-linear-to-b from-muted/40 via-background to-background",
        )}
        aria-label="نوار کناری ادمین"
      >
        {/* Subtle top glow */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-primary/6 to-transparent"
          aria-hidden="true"
        />
        <BrandHeader name={user?.name} />
        <NavList
          pathname={pathname}
          query={query}
          onQueryChange={setQuery}
          searchRef={desktopSearchRef}
        />

        <div className="shrink-0 space-y-2 border-t border-border/60 p-3">
          <UserChip user={user} onLogout={() => setLogoutOpen(true)} />
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-[10px] text-muted-foreground/70">
              ظاهر برنامه
            </span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* ------------------------------- Main -------------------------------- */}
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar (unified mobile + desktop) */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border/60 bg-background/70 px-3 backdrop-blur-xl supports-backdrop-filter:bg-background/50 sm:px-5">
          {/* Mobile menu trigger */}
          <div className="md:hidden">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 shrink-0 rounded-xl border border-border/60"
                  aria-label="باز کردن منو"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>

              <SheetContent
                side="right"
                className="flex h-full w-[85vw] max-w-xs flex-col gap-0 overflow-hidden p-0 sm:w-80"
                showCloseButton={false}
              >
                {/* Sheet header */}
                <div className="relative shrink-0 border-b border-border/60">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/40 to-transparent" />
                  <div className="flex items-center gap-3 px-4 pt-4">
                    <ThemeLogo size={36} className="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                      <SheetTitle className="truncate text-[13px] font-bold text-foreground">
                        {user?.name || "پنل ادمین"}
                      </SheetTitle>
                      <p className="truncate text-[10px] text-muted-foreground">
                        سپندتن · مربی شخصی هوشمند
                      </p>
                    </div>
                    <SheetClose asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
                        aria-label="بستن منو"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </SheetClose>
                  </div>
                </div>

                <NavList
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                  query={query}
                  onQueryChange={setQuery}
                />

                <div className="shrink-0 space-y-2 border-t border-border/60 bg-background/95 p-3 backdrop-blur supports-backdrop-filter:bg-background/80">
                  <UserChip
                    user={user}
                    onLogout={() => {
                      setMobileOpen(false);
                      setLogoutOpen(true);
                    }}
                  />
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-[10px] text-muted-foreground/70">
                      ظاهر برنامه
                    </span>
                    <ThemeToggle />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Breadcrumb / title */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="hidden sm:inline">ادمین</span>
              <ChevronLeft
                className="hidden h-3 w-3 shrink-0 opacity-60 sm:inline"
                aria-hidden="true"
              />
            </div>
            <h1 className="truncate text-sm font-semibold text-foreground">
              {currentLabel}
            </h1>
          </div>

          {/* Desktop theme toggle */}
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
        </header>

        {/* ONLY main scrolls */}
        <main className="relative flex-1 overflow-y-auto bg-muted/20 dark:bg-background">
          {/* Soft ambient linear */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-linear-to-b from-primary/4 to-transparent"
            aria-hidden="true"
          />
          <div className="relative mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
            {children}
          </div>
        </main>
      </div>

      {/* ----------------------- Logout confirmation ----------------------- */}
      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent
          dir="rtl"
          className="max-w-[calc(100vw-2rem)] rounded-2xl border-border/60 sm:max-w-md"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>خروج از حساب</AlertDialogTitle>
            <AlertDialogDescription>
              آیا می‌خواهید از پنل ادمین خارج شوید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel className="w-full rounded-xl sm:w-auto">
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              className="w-full rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 sm:w-auto"
              onClick={() => logout()}
            >
              <LogOut className="me-2 h-4 w-4" aria-hidden="true" />
              خروج
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
