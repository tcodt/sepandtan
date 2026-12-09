/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import type { AdminCoachItem } from "@/features/admin/coaches/types";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<string, string> = {
  PENDING:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  APPROVED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  REJECTED:
    "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
  SUSPENDED:
    "border-orange-500/30 bg-orange-500/10 text-orange-800 dark:text-orange-300",
  DELETED: "border-border bg-muted text-muted-foreground",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
  SUSPENDED: "معلق",
  DELETED: "حذف‌شده",
};

function asString(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function asBool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === 1) return true;
  if (v === "false" || v === 0) return false;
  return null;
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => {
      if (typeof x === "string") return x.trim();
      if (x && typeof x === "object") {
        return asString((x as Record<string, unknown>).url);
      }
      return null;
    })
    .filter((x): x is string => Boolean(x));
}

/** Deep merge list row + GET /coach/get/admin/{id} payload */
export function mergeCoachDetail(
  base: AdminCoachItem,
  raw: unknown,
): AdminCoachItem {
  if (raw == null || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const coach = (r.coach ?? r) as Record<string, unknown>;
  const user = (r.user ?? coach.user ?? {}) as Record<string, unknown>;
  const city = (coach.city ?? r.city ?? {}) as Record<string, unknown>;
  const province = (coach.province ?? r.province ?? {}) as Record<
    string,
    unknown
  >;

  const banners =
    asStringArray(coach.banner).length > 0
      ? asStringArray(coach.banner)
      : asStringArray(r.banner).length > 0
        ? asStringArray(r.banner)
        : base.banners;

  return {
    ...base,
    coachId: asString(coach.id) || asString(r.id) || base.coachId || base.id,
    userId: asString(coach.userId) || asString(user.id) || base.userId,
    name:
      asString(user.name) ||
      asString(coach.title) ||
      asString(r.name) ||
      base.name,
    title: asString(coach.title) || asString(r.title) || base.title,
    email: asString(user.email) || asString(r.email) || base.email,
    phone: asString(user.phone) || asString(r.phone) || base.phone,
    avatarUrl:
      asString(user.avatar) || asString(user.avatarUrl) || base.avatarUrl,
    slug: asString(coach.slug) || asString(r.slug) || base.slug,
    headline: asString(coach.headline) || asString(r.headline) || base.headline,
    bio: asString(coach.bio) || asString(r.bio) || base.bio,
    instagram:
      asString(coach.instagram) || asString(r.instagram) || base.instagram,
    experienceYears:
      asString(coach.experienceYears) ||
      asString(r.experienceYears) ||
      base.experienceYears,
    maxClients: num(coach.maxClients) ?? num(r.maxClients) ?? base.maxClients,
    isAcceptingClients:
      asBool(coach.isAcceptingClients) ??
      asBool(r.isAcceptingClients) ??
      base.isAcceptingClients,
    commissionRate:
      num(coach.commissionRate) ?? num(r.commissionRate) ?? base.commissionRate,
    nationalId:
      asString(coach.nationalId) || asString(r.nationalId) || base.nationalId,
    banners,
    cityId: asString(coach.cityId) || asString(city.id) || base.cityId,
    provinceId:
      asString(coach.provinceId) || asString(province.id) || base.provinceId,
    cityName: asString(city.name) || base.cityName,
    provinceName: asString(province.name) || base.provinceName,
    addressId:
      asString(coach.addressId) || asString(r.addressId) || base.addressId,
    coachStatus:
      (asString(coach.status) as AdminCoachItem["coachStatus"]) ||
      (asString(r.status) as AdminCoachItem["coachStatus"]) ||
      base.coachStatus,
    rejectionReason:
      asString(coach.rejectionReason) ||
      asString(r.rejectionReason) ||
      base.rejectionReason,
    createdAt:
      asString(coach.createdAt) || asString(r.createdAt) || base.createdAt,
  };
}

function Field({
  label,
  value,
  copyable,
  mono,
}: {
  label: string;
  value: string | number | null | undefined;
  copyable?: boolean;
  mono?: boolean;
}) {
  const display =
    value === null || value === undefined || value === "" ? "—" : String(value);

  return (
    <div className="space-y-0.5 rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <div className="flex items-start justify-between gap-2">
        <p
          className={cn(
            "text-sm font-medium break-all",
            mono && "font-mono text-xs",
            display === "—" && "text-muted-foreground font-normal",
          )}
          dir={mono ? "ltr" : undefined}
        >
          {display}
        </p>
        {copyable && display !== "—" ? (
          <button
            type="button"
            className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => {
              void navigator.clipboard.writeText(display);
              toast.success("کپی شد");
            }}
            aria-label="کپی"
          >
            <Copy className="size-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function CoachDetailDialog({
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
  const [detail, setDetail] = useState<AdminCoachItem | null>(item);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    if (!open || !item) {
      setDetail(null);
      return;
    }
    setDetail(item);
    const id = item.coachId || item.id;
    let cancelled = false;
    setLoadingDetail(true);
    void (async () => {
      try {
        const { data } = await apiClient.get(
          `/coach/get/admin/${encodeURIComponent(id)}`,
        );
        if (cancelled) return;
        setDetail(mergeCoachDetail(item, data));
      } catch {
        // keep list row data
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, item]);

  const d = detail ?? item;
  if (!d) return null;

  const status = (d.coachStatus || "PENDING").toUpperCase();
  const isApproved = status === "APPROVED";
  const isRejected = status === "REJECTED";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="flex h-[88dvh] max-h-[88dvh] flex-col gap-0 overflow-hidden p-4 sm:max-w-lg"
        dir="rtl"
      >
        <DialogHeader className="shrink-0 space-y-2 border-b border-border/60 px-4 py-4 text-right sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                "h-5 text-[10px]",
                STATUS_STYLE[status] ?? STATUS_STYLE.PENDING,
              )}
            >
              {STATUS_LABEL[status] ?? status}
            </Badge>
            {loadingDetail ? (
              <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
            ) : null}
          </div>
          <DialogTitle className="text-start text-base sm:text-lg">
            {d.title || d.name || "مربی"}
          </DialogTitle>
          <DialogDescription className="text-start text-xs">
            {d.headline || d.email || d.phone || "جزئیات درخواست مربیگری"}
          </DialogDescription>
        </DialogHeader>

        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5",
            "scrollbar-thin [scrollbar-color:transparent_transparent]",
            "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5",
            "[&::-webkit-scrollbar-track]:bg-transparent",
            "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent",
          )}
        >
          <div className="space-y-4">
            {loadingDetail && !detail ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (
              <>
                <section className="grid gap-2 sm:grid-cols-2">
                  <Field label="نام کاربر" value={d.name} />
                  <Field label="عنوان مربی" value={d.title} />
                  <Field label="ایمیل" value={d.email} mono />
                  <Field label="موبایل" value={d.phone} mono />
                  <Field label="کد ملی" value={d.nationalId} mono copyable />
                  <Field label="اسلاگ" value={d.slug} mono copyable />
                  <Field label="اینستاگرام" value={d.instagram} mono />
                  <Field
                    label="شروع فعالیت"
                    value={
                      d.experienceYears ? formatDate(d.experienceYears) : null
                    }
                  />
                  <Field label="استان" value={d.provinceName || d.provinceId} />
                  <Field label="شهر" value={d.cityName || d.cityId} />
                  <Field
                    label="سقف شاگرد"
                    value={
                      d.maxClients != null
                        ? d.maxClients.toLocaleString("fa-IR")
                        : null
                    }
                  />
                  <Field
                    label="کمیسیون"
                    value={
                      d.commissionRate != null ? `${d.commissionRate}٪` : null
                    }
                  />
                  <Field
                    label="پذیرش شاگرد"
                    value={
                      d.isAcceptingClients == null
                        ? null
                        : d.isAcceptingClients
                          ? "بله"
                          : "خیر"
                    }
                  />
                  <Field label="ثبت" value={formatDate(d.createdAt)} />
                  <Field label="شناسه مربی" value={d.coachId} mono copyable />
                  <Field label="شناسه کاربر" value={d.userId} mono copyable />
                </section>

                {d.bio ? (
                  <section className="rounded-xl border border-border/60 bg-muted/15 px-3 py-2.5">
                    <p className="mb-1 text-[11px] text-muted-foreground">
                      بیو
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {d.bio}
                    </p>
                  </section>
                ) : null}

                {d.rejectionReason ? (
                  <section className="rounded-xl border border-rose-500/25 bg-rose-500/5 px-3 py-2.5">
                    <p className="mb-1 text-[11px] text-rose-700 dark:text-rose-300">
                      دلیل رد
                    </p>
                    <p className="text-sm leading-relaxed">
                      {d.rejectionReason}
                    </p>
                  </section>
                ) : null}

                {d.banners?.length ? (
                  <section className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      بنرها
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {d.banners.map((src) => (
                        <a
                          key={src}
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          className="overflow-hidden rounded-lg border border-border/60"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt=""
                            className="h-24 w-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  </section>
                ) : null}
              </>
            )}
          </div>
        </div>

        <DialogFooter className="shrink-0 flex-col gap-2 border-t border-border/60 px-4 py-3 sm:flex-row sm:justify-between sm:px-5">
          <Button
            type="button"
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
                type="button"
                variant="destructive"
                className="w-full sm:w-auto"
                disabled={isBusy}
                onClick={() => onReject(d)}
              >
                <X className="me-2 size-4" aria-hidden />
                رد
              </Button>
            ) : null}
            {!isApproved ? (
              <Button
                type="button"
                className="w-full bg-emerald-600 hover:bg-emerald-600/90 sm:w-auto"
                disabled={isBusy}
                onClick={() => onApprove(d)}
              >
                <Check className="me-2 size-4" aria-hidden />
                تأیید
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
