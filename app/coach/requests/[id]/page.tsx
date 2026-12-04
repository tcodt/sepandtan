"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, ImageIcon, Loader2, User } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useAcceptCoachPlanRequest,
  useCoachPlanRequest,
  useRejectCoachPlanRequest,
} from "@/features/coach/plan-requests/hooks/use-coach-plan-requests";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<string, string> = {
  PENDING:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  ACCEPTED: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  PAID: "border-violet-500/30 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  DELIVERED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  REJECTED:
    "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
  CANCELLED: "border-border bg-muted text-muted-foreground",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار",
  ACCEPTED: "پذیرفته‌شده",
  PAID: "پرداخت‌شده",
  DELIVERED: "تحویل‌شده",
  REJECTED: "ردشده",
  CANCELLED: "لغو شده",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

function ProfileRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-3 border-b border-border/40 py-2 text-sm last:border-0">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="text-left font-medium">{value}</span>
    </div>
  );
}

export default function CoachPlanRequestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id ?? "");

  const detailQ = useCoachPlanRequest(id);
  const acceptMut = useAcceptCoachPlanRequest();
  const rejectMut = useRejectCoachPlanRequest();

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const item = detailQ.data;
  const busy = acceptMut.isPending || rejectMut.isPending;
  const isPending = item?.status === "PENDING";
  const isPaid = item?.status === "PAID";
  const client = item?.client;

  const handleAccept = async () => {
    await acceptMut.mutateAsync(id);
    void detailQ.refetch();
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;
    await rejectMut.mutateAsync({
      id,
      input: { reason: rejectReason.trim() },
    });
    setRejectOpen(false);
    setRejectReason("");
    void detailQ.refetch();
  };

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7"
    >
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5"
          asChild
        >
          <Link href="/coach/requests">
            <ArrowRight className="size-4" aria-hidden />
            بازگشت
          </Link>
        </Button>
      </div>

      {detailQ.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : detailQ.isError || !item ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-sm font-semibold text-destructive">
              درخواست پیدا نشد
            </p>
            <Button type="button" size="sm" variant="outline" asChild>
              <Link href="/coach/requests">بازگشت به لیست</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "h-5 text-[10px] font-medium",
                  STATUS_STYLE[item.status] ?? STATUS_STYLE.PENDING,
                )}
              >
                {STATUS_LABEL[item.status] ?? item.status}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatDate(item.createdAt)}
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {item.clientName ?? "درخواست برنامه"}
            </h1>
            {item.payableUntil && item.status === "ACCEPTED" ? (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                مهلت پرداخت تا {formatDate(item.payableUntil)}
              </p>
            ) : null}
          </header>

          {item.note ? (
            <Card className="border-border/70">
              <CardContent className="space-y-1 p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  یادداشت شاگرد
                </p>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {item.note}
                </p>
              </CardContent>
            </Card>
          ) : null}

          <Card className="border-border/70">
            <CardContent className="p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <User className="size-4 text-muted-foreground" aria-hidden />
                پروفایل شاگرد
              </div>
              <div>
                <ProfileRow
                  label="نام"
                  value={client?.name ?? item.clientName}
                />
                <ProfileRow label="جنسیت" value={client?.gender ?? null} />
                <ProfileRow
                  label="قد"
                  value={
                    client?.heightCm != null
                      ? `${client.heightCm.toLocaleString("fa-IR")} سانتی‌متر`
                      : null
                  }
                />
                <ProfileRow
                  label="وزن"
                  value={
                    client?.weightKg != null
                      ? `${client.weightKg.toLocaleString("fa-IR")} کیلوگرم`
                      : null
                  }
                />
                <ProfileRow label="سطح" value={client?.fitnessLevel ?? null} />
                <ProfileRow label="آسیب‌ها" value={client?.injuries ?? null} />
                <ProfileRow label="بیماری" value={client?.diseases ?? null} />
                <ProfileRow label="حساسیت" value={client?.allergies ?? null} />
                <ProfileRow
                  label="محدودیت غذایی"
                  value={client?.foodRestrictions ?? null}
                />
                <ProfileRow label="اهداف" value={client?.goals ?? null} />
              </div>
            </CardContent>
          </Card>

          {item.images.length > 0 ? (
            <Card className="border-border/70">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ImageIcon
                    className="size-4 text-muted-foreground"
                    aria-hidden
                  />
                  تصاویر
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {item.images.map((src) => (
                    <a
                      key={src}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="overflow-hidden rounded-xl border border-border/60"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt=""
                        className="aspect-square w-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {item.rejectionReason ? (
            <Card className="border-rose-500/20 bg-rose-500/5">
              <CardContent className="space-y-1 p-4">
                <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  دلیل رد
                </p>
                <p className="text-sm leading-relaxed">
                  {item.rejectionReason}
                </p>
              </CardContent>
            </Card>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            {isPending ? (
              <>
                <Button
                  type="button"
                  className="h-11 flex-1"
                  disabled={busy}
                  onClick={() => void handleAccept()}
                >
                  {acceptMut.isPending ? (
                    <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
                  ) : null}
                  پذیرش درخواست
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1 text-destructive"
                  disabled={busy}
                  onClick={() => setRejectOpen(true)}
                >
                  رد درخواست
                </Button>
              </>
            ) : null}
            {isPaid ? (
              <Button
                type="button"
                className="h-11 flex-1"
                onClick={() =>
                  router.push(
                    `/coach/clients?fromRequest=${encodeURIComponent(item.id)}`,
                  )
                }
              >
                ساخت برنامه از این درخواست
              </Button>
            ) : null}
          </div>
        </>
      )}

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="gap-0 p-0 sm:max-w-md" dir="rtl">
          <DialogHeader className="border-b border-border/60 px-5 py-4 text-right">
            <DialogTitle className="text-base">رد درخواست</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 px-5 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="detail-reject-reason">دلیل</Label>
              <Textarea
                id="detail-reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="resize-none"
                placeholder="دلیل را بنویسید…"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 border-t border-border/60 px-5 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={rejectMut.isPending}
              onClick={() => setRejectOpen(false)}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="h-10"
              disabled={rejectMut.isPending || !rejectReason.trim()}
              onClick={() => void handleReject()}
            >
              {rejectMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
              ) : null}
              رد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
