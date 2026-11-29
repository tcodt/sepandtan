"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  Check,
  X,
  Loader2,
  RefreshCw,
  UserRound,
  UserCheck,
  Instagram,
  MapPin,
  Calendar,
  Users,
  Eye,
  Search,
  AlertTriangle,
  Inbox,
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  UserX,
  Copy,
  Hash,
  FileText,
  ImageIcon,
  IdCard,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  useAdminCoaches,
  useUpdateCoachByAdmin,
} from "@/features/admin/coaches/hooks/use-admin-coaches";
import type {
  AdminCoachItem,
  CoachRequestStatus,
} from "@/features/admin/coaches/types";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const SEARCH_DEBOUNCE_MS = 350;
const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  APPROVED: "تأیید شده",
  REJECTED: "رد شده",
  SUSPENDED: "معلق",
  DELETED: "حذف‌شده",
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  INACTIVE: "غیرفعال",
  UNKNOWN: "نامشخص",
};

const STATUS_STYLES: Record<string, string> = {
  PENDING:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  APPROVED:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  REJECTED:
    "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25",
  SUSPENDED:
    "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/25",
  DELETED: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
  DRAFT: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
  ACTIVE:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  INACTIVE:
    "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
  UNKNOWN: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
};

const STATUS_DOT: Record<string, string> = {
  PENDING: "bg-amber-500",
  APPROVED: "bg-emerald-500",
  REJECTED: "bg-rose-500",
  SUSPENDED: "bg-orange-500",
  DELETED: "bg-zinc-400",
  DRAFT: "bg-zinc-400",
  ACTIVE: "bg-emerald-500",
  INACTIVE: "bg-zinc-400",
  UNKNOWN: "bg-zinc-400",
};

const ROLE_LABEL: Record<string, string> = {
  USER: "کاربر",
  COACH: "مربی",
  SELLER: "فروشنده",
  ADMIN: "مدیر",
  SUPER_ADMIN: "مدیر ارشد",
};

const ACCOUNT_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "فعال",
  INACTIVE: "غیرفعال",
  SUSPENDED: "معلق",
  BANNED: "مسدود",
  DELETED: "حذف‌شده",
  PENDING: "در انتظار",
  VERIFIED: "تأیید‌شده",
  UNVERIFIED: "تأییدنشده",
};

type StatusFilter = CoachRequestStatus | "ALL";

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "PENDING", label: "در انتظار" },
  { id: "APPROVED", label: "تأیید شده" },
  { id: "REJECTED", label: "رد شده" },
  { id: "SUSPENDED", label: "معلق" },
  { id: "ALL", label: "همه" },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const yearFormatter = new Intl.DateTimeFormat("fa-IR", { year: "numeric" });
const dateTimeFormatter = new Intl.DateTimeFormat("fa-IR", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatExperienceYear(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return yearFormatter.format(d);
  } catch {
    return "—";
  }
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return dateTimeFormatter.format(d);
  } catch {
    return "—";
  }
}

function normalizeStatus(s: unknown): string {
  if (s == null) return "PENDING";

  if (typeof s === "object" && s !== null && "value" in s) {
    const v = (s as { value: unknown }).value;
    if (typeof v === "string") {
      const upper = v.trim().toUpperCase();
      return upper || "PENDING";
    }
  }

  if (typeof s === "string") {
    const upper = s.trim().toUpperCase();
    return upper || "PENDING";
  }

  return "UNKNOWN";
}

function humanizeEnum(
  raw: string | null | undefined,
  map: Record<string, string>,
): string {
  if (!raw) return "—";
  const key = raw.trim().toUpperCase();
  return map[key] ?? raw;
}

async function copyText(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} کپی شد`);
  } catch {
    toast.error("کپی ناموفق بود");
  }
}

/* -------------------------------------------------------------------------- */
/* Debounce                                                                   */
/* -------------------------------------------------------------------------- */

function useDebouncedValue(
  input: string,
  onCommit: (value: string) => void,
  delay: number,
) {
  useEffect(() => {
    const t = setTimeout(() => onCommit(input.trim()), delay);
    return () => clearTimeout(t);
  }, [input, onCommit, delay]);
}

/* -------------------------------------------------------------------------- */
/* Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: unknown }) {
  const key = normalizeStatus(status);
  const label = STATUS_LABEL[key] ?? STATUS_LABEL.UNKNOWN;
  const style = STATUS_STYLES[key] ?? STATUS_STYLES.UNKNOWN;
  const dot = STATUS_DOT[key] ?? STATUS_DOT.UNKNOWN;
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 text-[10px] font-medium", style)}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} aria-hidden />
      {label}
    </Badge>
  );
}

function MetaChip({
  icon: Icon,
  children,
  dir,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  dir?: "ltr" | "rtl";
}) {
  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
      dir={dir}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden />
      {children}
    </span>
  );
}

function DetailField({
  label,
  value,
  dir,
  mono,
  copyable,
  full,
}: {
  label: string;
  value: React.ReactNode;
  dir?: "ltr" | "rtl";
  mono?: boolean;
  copyable?: string | null;
  full?: boolean;
}) {
  const empty =
    value === null ||
    value === undefined ||
    value === "" ||
    (typeof value === "string" && !value.trim());

  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-muted/20 p-3",
        full && "sm:col-span-2",
      )}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        {copyable ? (
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => void copyText(copyable, label)}
            aria-label={`کپی ${label}`}
          >
            <Copy className="h-3 w-3" aria-hidden />
            کپی
          </button>
        ) : null}
      </div>
      <div
        className={cn(
          "text-sm font-medium text-foreground wrap-break-word",
          mono && "font-mono text-xs",
          empty && "font-normal text-muted-foreground",
        )}
        dir={dir}
      >
        {empty ? "—" : value}
      </div>
    </div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background">
          <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
        </div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true">
      <span className="sr-only">در حال بارگذاری مربی‌ها…</span>
      {Array.from({ length: rows }).map((_, i) => (
        <Card
          key={i}
          className="border-border/60"
          style={{ opacity: 1 - i * 0.08 }}
        >
          <CardContent className="flex flex-col gap-3 p-4">
            <div className="flex items-start gap-3">
              <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
                <Skeleton className="h-3 w-72" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Skeleton className="h-9 w-24 rounded-md" />
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-20 rounded-md" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState({
  hasFilters,
  onClear,
}: {
  hasFilters: boolean;
  onClear: () => void;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/40">
          <Inbox className="h-6 w-6 text-muted-foreground" aria-hidden />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {hasFilters
              ? "مربی‌ای با این فیلترها یافت نشد"
              : "هنوز درخواست مربیگری ثبت نشده است"}
          </p>
          <p className="text-xs text-muted-foreground">
            {hasFilters
              ? "عبارت جستجو یا فیلتر را تغییر دهید."
              : "به‌محض ثبت اولین درخواست اینجا نمایش داده می‌شود."}
          </p>
        </div>
        {hasFilters ? (
          <Button variant="outline" size="sm" onClick={onClear}>
            <X className="me-1.5 h-3.5 w-3.5" />
            پاک کردن فیلترها
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ErrorState({
  message,
  onRetry,
  isRetrying,
}: {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10">
          <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold">دریافت لیست ناموفق بود</p>
          <p className="mx-auto max-w-md text-xs text-muted-foreground wrap-break-word">
            {message}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="me-2 h-4 w-4" />
          )}
          تلاش دوباره
        </Button>
      </CardContent>
    </Card>
  );
}

function CoachAvatar({
  src,
  name,
  size = 12,
}: {
  src: string | null;
  name?: string | null;
  size?: 10 | 12 | 14;
}) {
  const dim =
    size === 10 ? "h-10 w-10" : size === 14 ? "h-14 w-14" : "h-12 w-12";
  const iconClass =
    size === 14 ? "h-6 w-6" : size === 10 ? "h-4 w-4" : "h-5 w-5";
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-border",
        dim,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name ? `تصویر ${name}` : ""}
          width={size * 4}
          height={size * 4}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <UserRound
          className={cn("text-muted-foreground", iconClass)}
          aria-hidden
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Row card — summary only (no bio, no email, no rejection reason)            */
/* -------------------------------------------------------------------------- */

function CoachRowCard({
  item,
  busy,
  isApproved,
  isRejected,
  approveBusy,
  onOpenDetail,
  onApprove,
  onReject,
}: {
  item: AdminCoachItem;
  busy: boolean;
  isApproved: boolean;
  isRejected: boolean;
  approveBusy: boolean;
  onOpenDetail: () => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const pathId = item.coachId || item.id;
  const displayName = item.title || item.name || "بدون نام";

  return (
    <Card
      className={cn(
        "border-border/60 transition-colors duration-150",
        busy && "border-primary/30 bg-primary/5",
      )}
    >
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <CoachAvatar src={item.avatarUrl} name={displayName} size={12} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <StatusBadge status={item.coachStatus} />
              {!item.userId ? (
                <Badge
                  variant="outline"
                  className="border-amber-500/30 text-[10px] text-amber-700 dark:text-amber-400"
                >
                  بدون شناسه کاربری
                </Badge>
              ) : null}
            </div>

            {item.headline ? (
              <p className="line-clamp-1 text-xs text-muted-foreground">
                {item.headline}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {item.instagram ? (
                <MetaChip icon={Instagram} dir="ltr">
                  {item.instagram}
                </MetaChip>
              ) : null}
              {item.experienceYears ? (
                <MetaChip icon={Calendar}>
                  از {formatExperienceYear(item.experienceYears)}
                </MetaChip>
              ) : null}
              {item.maxClients != null ? (
                <MetaChip icon={Users}>
                  حداکثر {item.maxClients.toLocaleString("fa-IR")} شاگرد
                </MetaChip>
              ) : null}
              {item.cityName || item.provinceName ? (
                <MetaChip icon={MapPin}>
                  {[item.cityName, item.provinceName]
                    .filter(Boolean)
                    .join("، ")}
                </MetaChip>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 sm:justify-start">
          <Button
            size="sm"
            variant="outline"
            className="h-9 gap-1.5"
            onClick={onOpenDetail}
            aria-label={`جزئیات کامل ${displayName}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden />
            جزئیات
          </Button>
          <Button
            size="sm"
            className="h-9 flex-1 gap-1.5 sm:flex-none"
            disabled={busy || isApproved || !pathId}
            onClick={onApprove}
            aria-label={`تأیید درخواست ${displayName}`}
          >
            {approveBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <Check className="h-3.5 w-3.5" aria-hidden />
            )}
            {isApproved ? "تأیید شده" : "تأیید"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-9 flex-1 gap-1.5 text-destructive hover:text-destructive sm:flex-none"
            disabled={busy || isRejected || !pathId}
            onClick={onReject}
            aria-label={`رد درخواست ${displayName}`}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            {isRejected ? "رد شده" : "رد"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Confirm dialog                                                             */
/* -------------------------------------------------------------------------- */

type ConfirmIntent = "success" | "danger" | "warning";

type ConfirmState = {
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  intent: ConfirmIntent;
  icon?: React.ComponentType<{ className?: string }>;
  onConfirm: () => void | Promise<void>;
} | null;

const INTENT_STYLES: Record<ConfirmIntent, string> = {
  success: "bg-emerald-600 text-white hover:bg-emerald-600/90",
  danger: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  warning: "bg-amber-600 text-white hover:bg-amber-600/90",
};

const INTENT_ICON_STYLES: Record<ConfirmIntent, string> = {
  success:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
  warning:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

const INTENT_ICON: Record<ConfirmIntent, typeof Check> = {
  success: UserCheck,
  danger: UserX,
  warning: AlertTriangle,
};

function ConfirmDialog({
  state,
  onClose,
  isBusy,
}: {
  state: ConfirmState;
  onClose: () => void;
  isBusy: boolean;
}) {
  const intent = state?.intent ?? "warning";
  const Icon = state?.icon ?? INTENT_ICON[intent];

  return (
    <AlertDialog
      open={!!state}
      onOpenChange={(open) => {
        if (!open && !isBusy) onClose();
      }}
    >
      <AlertDialogContent
        dir="rtl"
        className="max-w-[calc(100vw-2rem)] sm:max-w-md"
      >
        <AlertDialogHeader className="text-start">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border",
                INTENT_ICON_STYLES[intent],
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <AlertDialogTitle className="text-start">
                {state?.title}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-1 text-start">
                {state?.description}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
          <AlertDialogCancel className="w-full sm:w-auto" disabled={isBusy}>
            انصراف
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              void state?.onConfirm();
            }}
            disabled={isBusy}
            className={cn("w-full sm:w-auto", INTENT_STYLES[intent])}
          >
            {isBusy ? (
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
            ) : (
              <Icon className="me-2 h-4 w-4" />
            )}
            {state?.confirmLabel ?? "تأیید"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail dialog                                                              */
/* -------------------------------------------------------------------------- */

function CoachDetailDialog({
  open,
  item,
  isBusy,
  onClose,
  onApprove,
  onReject,
}: {
  open: boolean;
  item: AdminCoachItem | null;
  isBusy: boolean;
  onClose: () => void;
  onApprove: (item: AdminCoachItem) => void;
  onReject: (item: AdminCoachItem) => void;
}) {
  if (!item) return null;

  const status = normalizeStatus(item.coachStatus);
  const isApproved = status === "APPROVED";
  const isRejected = status === "REJECTED";
  const location =
    [item.cityName, item.provinceName].filter(Boolean).join("، ") || null;
  const missingUserId = !item.userId;
  const displayName = item.title || item.name || "بدون نام";

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        dir="rtl"
        className="flex max-h-[92dvh] w-full max-w-[calc(100vw-1.25rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
      >
        {/* Fixed header */}
        <DialogHeader className="shrink-0 space-y-3 border-b border-border px-4 py-4 text-start sm:px-6">
          <div className="flex items-start gap-3">
            <CoachAvatar src={item.avatarUrl} name={displayName} size={14} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <DialogTitle className="text-start text-base sm:text-lg">
                {displayName}
              </DialogTitle>
              <DialogDescription className="text-start">
                {item.headline ||
                  "برای بررسی کامل، اطلاعات این درخواست را مرور کنید."}
              </DialogDescription>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <StatusBadge status={item.coachStatus} />
                <Badge variant="outline" className="text-[10px]">
                  نقش: {humanizeEnum(item.role, ROLE_LABEL)}
                </Badge>
                {missingUserId ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-400"
                  >
                    بدون شناسه کاربری
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable body — min-h-0 is the critical fix */}
        <ScrollArea className="min-h-0 flex-1" dir="rtl">
          <div className="space-y-5 px-4 py-4 sm:px-6">
            {missingUserId ? (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-900 dark:text-amber-100">
                <p className="font-semibold">شناسه کاربری ثبت نشده است</p>
                <p className="mt-1 leading-relaxed text-amber-900/90 dark:text-amber-50/90">
                  این درخواست به حساب کاربری متصل نیست. پیش از تأیید، از بخش
                  کاربران، اتصال آن را بررسی کنید.
                </p>
              </div>
            ) : null}

            {/* Bio + rejection reason — the "story" the row omits */}
            <section className="space-y-3">
              {item.bio ? (
                <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                  <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                    بیو
                  </p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                    {item.bio}
                  </p>
                </div>
              ) : null}

              {item.rejectionReason ? (
                <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                    <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden />
                    دلیل رد
                  </p>
                  <p className="text-sm leading-relaxed text-foreground">
                    {item.rejectionReason}
                  </p>
                </div>
              ) : null}
            </section>

            <SectionCard title="پروفایل مربی" icon={FileText}>
              <DetailField label="نام نمایشی" value={displayName} full />
              <DetailField label="تیتر" value={item.headline} full />
              <DetailField
                label="نشانی یکتا"
                value={item.slug}
                dir="ltr"
                mono
                copyable={item.slug}
              />
              <DetailField
                label="اینستاگرام"
                value={item.instagram ? `@${item.instagram}` : null}
                dir="ltr"
                copyable={item.instagram}
              />
            </SectionCard>

            <SectionCard title="ظرفیت و تجربه" icon={Users}>
              <DetailField
                label="سال شروع فعالیت"
                value={formatExperienceYear(item.experienceYears)}
              />
              <DetailField
                label="حداکثر شاگرد"
                value={
                  item.maxClients != null
                    ? item.maxClients.toLocaleString("fa-IR")
                    : null
                }
              />
              <DetailField
                label="پذیرش شاگرد جدید"
                value={
                  item.isAcceptingClients == null
                    ? null
                    : item.isAcceptingClients
                      ? "بله"
                      : "خیر"
                }
              />
              <DetailField
                label="نرخ کمیسیون"
                value={
                  item.commissionRate != null
                    ? `${item.commissionRate.toLocaleString("fa-IR")}٪`
                    : null
                }
              />
            </SectionCard>

            <SectionCard title="هویت و تماس" icon={IdCard}>
              <DetailField
                label="کد ملی"
                value={item.nationalId}
                dir="ltr"
                mono
                copyable={item.nationalId}
              />
              <DetailField label="موقعیت" value={location} />
              <DetailField
                label="ایمیل"
                value={item.email}
                dir="ltr"
                copyable={item.email}
              />
              <DetailField
                label="موبایل"
                value={item.phone}
                dir="ltr"
                copyable={item.phone}
              />
            </SectionCard>

            <SectionCard title="اطلاعات فنی" icon={Hash}>
              <DetailField
                label="شناسه کاربر"
                value={item.userId}
                dir="ltr"
                mono
                copyable={item.userId}
                full
              />
              <DetailField
                label="شناسه مربی"
                value={item.coachId || item.id}
                dir="ltr"
                mono
                copyable={item.coachId || item.id}
                full
              />
              <DetailField
                label="نقش سیستم"
                value={humanizeEnum(item.role, ROLE_LABEL)}
              />
              <DetailField
                label="وضعیت حساب"
                value={humanizeEnum(item.accountStatus, ACCOUNT_STATUS_LABEL)}
              />
              <DetailField
                label="تاریخ ایجاد"
                value={formatDateTime(item.createdAt)}
                full
              />
            </SectionCard>

            {(item.banners?.length ?? 0) > 0 ? (
              <section className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background">
                    <ImageIcon
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden
                    />
                  </div>
                  <h3 className="text-sm font-semibold">بنرها</h3>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(item.banners ?? []).map((src) => (
                    <a
                      key={src}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="group overflow-hidden rounded-lg border border-border"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="h-28 w-full object-cover transition group-hover:scale-[1.02]"
                      />
                    </a>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </ScrollArea>

        {/* Fixed footer */}
        <DialogFooter className="shrink-0 gap-2 border-t border-border px-4 py-3 sm:justify-between sm:px-6">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={onClose}
            disabled={isBusy}
          >
            بستن
          </Button>
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
            {!isRejected ? (
              <Button
                variant="destructive"
                className="w-full sm:w-auto"
                disabled={isBusy}
                onClick={() => onReject(item)}
              >
                <X className="me-2 h-4 w-4" aria-hidden />
                رد درخواست
              </Button>
            ) : null}
            {!isApproved ? (
              <Button
                className="w-full gap-1.5 bg-emerald-600 text-white hover:bg-emerald-600/90 sm:w-auto"
                disabled={isBusy}
                onClick={() => onApprove(item)}
              >
                <Check className="me-2 h-4 w-4" aria-hidden />
                تأیید مربی
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminCoachesPage() {
  const [filter, setFilter] = useState<StatusFilter>("PENDING");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<AdminCoachItem | null>(null);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AdminCoachItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const searchId = useId();
  const resultCountId = useId();
  const updateMutation = useUpdateCoachByAdmin();

  const filters = useMemo(
    () => ({
      status: filter,
      page,
      limit: pageSize,
      order: "desc" as const,
      search: search || undefined,
    }),
    [filter, page, pageSize, search],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminCoaches(filters);

  const items = data?.data ?? [];
  const total = data?.pagination.total ?? items.length;
  const totalPages = Math.max(1, data?.pagination.totalPages ?? 1);
  const hasFilters = filter !== "ALL" || !!search;

  const commitSearch = useCallback((v: string) => {
    setSearch(v);
    setPage(1);
  }, []);

  useDebouncedValue(searchInput, commitSearch, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const inFlight = updateMutation.variables;
  const isRowBusy = useCallback(
    (item: AdminCoachItem) => {
      if (!updateMutation.isPending || !inFlight) return false;
      const pathId = item.coachId || item.id;
      return inFlight.coachId === pathId;
    },
    [updateMutation.isPending, inFlight],
  );

  const resetFilters = useCallback(() => {
    setFilter("PENDING");
    setSearch("");
    setSearchInput("");
    setPage(1);
  }, []);

  const openDetail = useCallback((item: AdminCoachItem) => {
    setDetail(item);
    setDetailOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
  }, []);

  const requestApprove = useCallback(
    (item: AdminCoachItem) => {
      setConfirm({
        title: "تأیید درخواست مربیگری",
        description: (
          <span className="block space-y-2">
            <span className="block">
              درخواست «
              <strong className="text-foreground">
                {item.title || item.name}
              </strong>
              » تأیید شود؟
            </span>
            <span className="block rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-2 text-xs text-emerald-900 dark:text-emerald-100">
              با تأیید، این حساب به‌عنوان مربی فعال می‌شود و به پنل مربیگری
              دسترسی پیدا می‌کند.
            </span>
            {!item.userId ? (
              <span className="block rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-900 dark:text-amber-100">
                این درخواست به حساب کاربری متصل نیست. پس از تأیید، ممکن است لازم
                باشد نقش کاربر را به‌صورت دستی تنظیم کنید.
              </span>
            ) : null}
          </span>
        ),
        confirmLabel: "تأیید مربی",
        intent: "success",
        onConfirm: async () => {
          try {
            await updateMutation.mutateAsync({
              coachId: item.coachId || item.id,
              userId: item.userId,
              payload: { status: "APPROVED" },
            });
            setConfirm(null);
            closeDetail();
          } catch {
            /* hook toasts */
          }
        },
      });
    },
    [updateMutation, closeDetail],
  );

  const openReject = useCallback((item: AdminCoachItem) => {
    setRejectTarget(item);
    setRejectReason("");
    setRejectOpen(true);
  }, []);

  const closeReject = useCallback(() => {
    if (updateMutation.isPending) return;
    setRejectOpen(false);
    setRejectTarget(null);
    setRejectReason("");
  }, [updateMutation.isPending]);

  const trimmedReason = rejectReason.trim();
  const canSubmitReject = trimmedReason.length > 0 && !updateMutation.isPending;

  const confirmReject = useCallback(async () => {
    if (!rejectTarget || !trimmedReason) return;
    try {
      await updateMutation.mutateAsync({
        coachId: rejectTarget.coachId || rejectTarget.id,
        userId: rejectTarget.userId,
        payload: {
          status: "REJECTED",
          rejectionReason: trimmedReason,
        },
      });
      setRejectOpen(false);
      setRejectTarget(null);
      setRejectReason("");
      closeDetail();
    } catch {
      /* keep open */
    }
  }, [rejectTarget, trimmedReason, updateMutation, closeDetail]);

  const displayError = error instanceof Error ? error.message : "خطای ناشناخته";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserCheck className="h-5 w-5" aria-hidden />
          </div>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">
              مدیریت مربی‌ها
            </h1>
            <p className="text-xs text-muted-foreground">
              بررسی و اقدام روی درخواست‌های مربیگری
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9 shrink-0 gap-1.5 self-start sm:self-auto"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
          />
          بروزرسانی
        </Button>
      </header>

      <section aria-label="فیلترها" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            className="-mx-1 flex flex-wrap items-center gap-2 px-1"
            role="group"
            aria-label="فیلتر وضعیت"
          >
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <Button
                  key={f.id}
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className="h-8 text-xs"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(f.id);
                    setPage(1);
                  }}
                >
                  {f.label}
                </Button>
              );
            })}
          </div>

          <div className="relative w-full sm:ms-auto sm:max-w-xs">
            <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor={searchId} className="sr-only">
              جستجوی مربی
            </label>
            <Input
              id={searchId}
              placeholder="نام، ایمیل، اینستاگرام، کد ملی…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && searchInput) {
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }
              }}
              className="h-9 ps-9 pe-9"
              aria-describedby={resultCountId}
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
                className="absolute inset-e-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="پاک کردن جستجو"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <p
          id={resultCountId}
          className="text-xs text-muted-foreground"
          aria-live="polite"
        >
          {isLoading
            ? "در حال بارگذاری…"
            : isError
              ? "—"
              : `${total.toLocaleString("fa-IR")} مربی یافت شد${
                  hasFilters ? " (با فیلتر فعال)" : ""
                }`}
        </p>
      </section>

      <section
        aria-label="لیست مربی‌ها"
        aria-busy={isLoading || isFetching}
        className="space-y-3"
      >
        {isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <ErrorState
            message={displayError}
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        ) : items.length === 0 ? (
          <EmptyState hasFilters={hasFilters} onClear={resetFilters} />
        ) : (
          items.map((item) => {
            const pathId = item.coachId || item.id;
            const busy = isRowBusy(item);
            const status = normalizeStatus(item.coachStatus);
            const isApproved = status === "APPROVED";
            const isRejected = status === "REJECTED";
            const approveBusy = busy && inFlight?.payload.status === "APPROVED";

            return (
              <CoachRowCard
                key={`${item.userId ?? "no-user"}-${pathId}`}
                item={item}
                busy={busy}
                isApproved={isApproved}
                isRejected={isRejected}
                approveBusy={approveBusy}
                onOpenDetail={() => openDetail(item)}
                onApprove={() => requestApprove(item)}
                onReject={() => openReject(item)}
              />
            );
          })
        )}
      </section>

      {items.length > 0 && !isError ? (
        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="order-2 flex items-center justify-between gap-3 sm:order-1 sm:justify-start">
            <p className="text-xs text-muted-foreground">
              {total.toLocaleString("fa-IR")} مورد
            </p>
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="coaches-page-size"
                className="text-xs text-muted-foreground"
              >
                هر صفحه:
              </label>
              <Select
                value={String(pageSize)}
                onValueChange={(v) => {
                  setPageSize(Number(v));
                  setPage(1);
                }}
              >
                <SelectTrigger
                  id="coaches-page-size"
                  className="h-8 w-20 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n.toLocaleString("fa-IR")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="order-1 flex items-center justify-center gap-2 sm:order-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 flex-1 gap-1 sm:flex-none"
              aria-label="صفحه قبل"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
              قبلی
            </Button>
            <span className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">
              {page.toLocaleString("fa-IR")} /{" "}
              {totalPages.toLocaleString("fa-IR")}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isFetching}
              onClick={() => setPage((p) => p + 1)}
              className="h-9 flex-1 gap-1 sm:flex-none"
              aria-label="صفحه بعد"
            >
              بعدی
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}

      <CoachDetailDialog
        open={detailOpen}
        item={detail}
        isBusy={updateMutation.isPending}
        onClose={closeDetail}
        onApprove={requestApprove}
        onReject={(target) => {
          closeDetail();
          openReject(target);
        }}
      />

      <Dialog
        open={rejectOpen}
        onOpenChange={(open) => {
          if (!open) closeReject();
        }}
      >
        <DialogContent
          dir="rtl"
          className="max-w-[calc(100vw-2rem)] sm:max-w-md"
        >
          <DialogHeader className="text-start">
            <DialogTitle className="text-start">رد درخواست مربی</DialogTitle>
            <DialogDescription className="text-start">
              {rejectTarget?.title || rejectTarget?.name
                ? `درخواست «${rejectTarget.title || rejectTarget.name}» رد شود؟`
                : "درخواست رد شود؟"}{" "}
              دلیل رد برای کاربر ذخیره و نمایش داده می‌شود.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label
              htmlFor="coach-reject-reason"
              className="text-xs text-muted-foreground"
            >
              دلیل رد <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="coach-reject-reason"
              rows={4}
              placeholder="مثلاً: مدارک مربیگری ناقص است…"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              maxLength={500}
              className="resize-none"
              autoFocus
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>حداکثر ۵۰۰ کاراکتر</span>
              <span className="tabular-nums">
                {rejectReason.length.toLocaleString("fa-IR")}/۵۰۰
              </span>
            </div>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={closeReject}
              disabled={updateMutation.isPending}
            >
              انصراف
            </Button>
            <Button
              variant="destructive"
              className="w-full sm:w-auto"
              disabled={!canSubmitReject}
              onClick={() => void confirmReject()}
            >
              {updateMutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <X className="me-2 h-4 w-4" aria-hidden />
              )}
              تأیید رد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        state={confirm}
        onClose={() => setConfirm(null)}
        isBusy={updateMutation.isPending}
      />
    </div>
  );
}
