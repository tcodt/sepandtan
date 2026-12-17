"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ImageIcon,
  Loader2,
  RefreshCw,
  User,
  XCircle,
  Ruler,
  Scale,
  Target,
  AlertTriangle,
  FilePlus2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { useCreateDraftFromRequest } from "@/features/user-plan/hooks";
import { getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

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

function initialsOf(name: string | null | undefined) {
  if (!name) return "ه";
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("") || "ه"
  );
}

function ProfileRow({
  icon: Icon,
  label,
  value,
}: {
  icon?: ComponentType<{ className?: string }>;
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/40 py-2.5 text-sm last:border-0">
      <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
        {Icon ? <Icon className="size-3.5 opacity-70" aria-hidden /> : null}
        {label}
      </span>
      <span className="text-left font-medium leading-relaxed">{value}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Create plan CTA                                                            */
/* -------------------------------------------------------------------------- */

function CreatePlanFromRequestButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const createDraft = useCreateDraftFromRequest();

  const onClick = async () => {
    try {
      const res = await createDraft.mutateAsync(requestId);
      const id =
        res && typeof res === "object" && "id" in res
          ? String((res as { id: string }).id)
          : null;
      toast.success("پیش‌نویس برنامه ساخته شد");
      router.push(id ? `/coach/clients` : "/coach/clients");
    } catch (e) {
      toast.error(getErrorMessage(e, "ساخت برنامه از درخواست ناموفق بود"));
    }
  };

  return (
    <Button
      type="button"
      className="h-11 flex-1 rounded-xl"
      disabled={createDraft.isPending}
      onClick={() => void onClick()}
    >
      {createDraft.isPending ? (
        <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
      ) : (
        <FilePlus2 className="me-2 size-4" aria-hidden />
      )}
      ساخت برنامه برای هنرجو
    </Button>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function CoachPlanRequestDetailPage() {
  const params = useParams();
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
  const displayName = item?.clientName ?? client?.name ?? "درخواست برنامه";
  const avatar = client?.avatar ?? null;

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
    <div dir="rtl" className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-xl text-muted-foreground"
          asChild
        >
          <Link href="/coach/requests">
            <ArrowRight className="size-4" aria-hidden />
            بازگشت به درخواست‌ها
          </Link>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 rounded-xl"
          disabled={detailQ.isFetching || !id}
          onClick={() => void detailQ.refetch()}
          aria-label="بروزرسانی"
        >
          <RefreshCw
            className={cn("size-4", detailQ.isFetching && "animate-spin")}
          />
        </Button>
      </div>

      {detailQ.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-36 w-full rounded-3xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : detailQ.isError || !item ? (
        <Card className="border-destructive/25 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <AlertTriangle className="size-8 text-destructive/70" aria-hidden />
            <p className="text-sm font-semibold text-destructive">
              درخواست پیدا نشد
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              ممکن است حذف شده باشد یا دسترسی نداشته باشی.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              asChild
            >
              <Link href="/coach/requests">بازگشت به لیست</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Hero profile */}
          <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card">
            <div
              className="pointer-events-none absolute inset-0 opacity-90"
              aria-hidden
            >
              <div className="absolute -inset-e-16 -top-16 size-44 rounded-full bg-primary/20 blur-3xl" />
              <div className="absolute -inset-s-10 bottom-0 size-36 rounded-full bg-emerald-500/15 blur-3xl" />
              <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-primary via-emerald-500 to-orange-400" />
            </div>

            <div className="relative space-y-4 p-4 sm:p-6">
              <div className="flex items-start gap-3 sm:gap-4">
                <Avatar className="size-14 border border-border/60 shadow-sm sm:size-16">
                  {avatar ? (
                    <AvatarImage src={avatar} alt={displayName} />
                  ) : null}
                  <AvatarFallback className="bg-primary/15 text-lg font-semibold text-primary">
                    {initialsOf(displayName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 space-y-1.5">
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
                    <span className="text-[11px] text-muted-foreground">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                  <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                    {displayName}
                  </h1>
                  {item.payableUntil && item.status === "ACCEPTED" ? (
                    <p className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                      <Clock className="size-3.5" aria-hidden />
                      مهلت پرداخت تا {formatDate(item.payableUntil)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {item.workoutTemplateId ? (
                  <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                    برنامه تمرینی
                  </span>
                ) : null}
                {item.dietTemplateId ? (
                  <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                    برنامه غذایی
                  </span>
                ) : null}
              </div>
            </div>
          </header>

          {/* Note */}
          {item.note ? (
            <Card className="border-border/70">
              <CardContent className="space-y-2 p-4 sm:p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  یادداشت هنرجو
                </p>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {item.note}
                </p>
              </CardContent>
            </Card>
          ) : null}

          {/* Profile grid */}
          <Card className="border-border/70">
            <CardContent className="p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <User className="size-4" aria-hidden />
                </span>
                پروفایل هنرجو
              </div>
              <div>
                <ProfileRow
                  label="نام"
                  value={client?.name ?? item.clientName}
                />
                <ProfileRow label="جنسیت" value={client?.gender} />
                <ProfileRow
                  icon={Ruler}
                  label="قد"
                  value={
                    client?.heightCm != null
                      ? `${client.heightCm.toLocaleString("fa-IR")} سانتی‌متر`
                      : null
                  }
                />
                <ProfileRow
                  icon={Scale}
                  label="وزن"
                  value={
                    client?.weightKg != null
                      ? `${client.weightKg.toLocaleString("fa-IR")} کیلوگرم`
                      : null
                  }
                />
                <ProfileRow label="سطح" value={client?.fitnessLevel} />
                <ProfileRow label="آسیب‌ها" value={client?.injuries} />
                <ProfileRow label="بیماری" value={client?.diseases} />
                <ProfileRow label="حساسیت" value={client?.allergies} />
                <ProfileRow
                  label="محدودیت غذایی"
                  value={client?.foodRestrictions}
                />
                <ProfileRow icon={Target} label="اهداف" value={client?.goals} />
              </div>
            </CardContent>
          </Card>

          {/* Images */}
          {item.images.length > 0 ? (
            <Card className="border-border/70">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <ImageIcon className="size-4" aria-hidden />
                  </span>
                  تصاویر ({item.images.length.toLocaleString("fa-IR")})
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {item.images.map((src) => (
                    <a
                      key={src}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="overflow-hidden rounded-xl border border-border/60 transition-opacity hover:opacity-90"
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

          {/* Rejection reason */}
          {item.rejectionReason ? (
            <Card className="border-rose-500/20 bg-rose-500/5">
              <CardContent className="space-y-1.5 p-4 sm:p-5">
                <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  دلیل رد
                </p>
                <p className="text-sm leading-relaxed">
                  {item.rejectionReason}
                </p>
              </CardContent>
            </Card>
          ) : null}

          {/* Actions */}
          <div className="flex flex-col gap-2 sm:flex-row">
            {isPending ? (
              <>
                <Button
                  type="button"
                  className="h-11 flex-1 rounded-xl"
                  disabled={busy}
                  onClick={() => void handleAccept()}
                >
                  {acceptMut.isPending ? (
                    <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
                  ) : (
                    <CheckCircle2 className="me-2 size-4" aria-hidden />
                  )}
                  پذیرش درخواست
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1 rounded-xl text-destructive hover:text-destructive"
                  disabled={busy}
                  onClick={() => setRejectOpen(true)}
                >
                  <XCircle className="me-2 size-4" aria-hidden />
                  رد درخواست
                </Button>
              </>
            ) : null}
            {isPaid || item.status === "ACCEPTED" ? (
              <CreatePlanFromRequestButton requestId={item.id} />
            ) : null}
          </div>
        </>
      )}

      {/* Reject dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="gap-0 p-0 sm:max-w-md" dir="rtl">
          <DialogHeader className="border-b border-border/60 px-5 py-4 text-right">
            <DialogTitle className="text-base">رد درخواست</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 px-5 py-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              دلیل رد برای هنرجو نمایش داده می‌شود.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="detail-reject-reason">دلیل</Label>
              <Textarea
                id="detail-reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="resize-none rounded-xl"
                placeholder="دلیل را بنویس…"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 border-t border-border/60 px-5 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl"
              disabled={rejectMut.isPending}
              onClick={() => setRejectOpen(false)}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="h-10 rounded-xl"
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
