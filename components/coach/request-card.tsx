"use client";

/**
 * Compact request card for dashboard — same language as /coach/requests
 */

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  Clock,
  Loader2,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useAcceptCoachPlanRequest,
  useRejectCoachPlanRequest,
} from "@/features/coach/plan-requests/hooks/use-coach-plan-requests";
import type { CoachPlanRequest } from "@/features/coach/plan-requests/types";
import { cn } from "@/lib/utils";

const STATUS_META: Record<string, { label: string; className: string }> = {
  PENDING: {
    label: "در انتظار",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  ACCEPTED: {
    label: "پذیرفته‌شده",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  PAID: {
    label: "پرداخت‌شده",
    className:
      "border-violet-500/30 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  },
  DELIVERED: {
    label: "تحویل‌شده",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  REJECTED: {
    label: "رد شده",
    className: "border-destructive/20 bg-destructive/10 text-destructive",
  },
  CANCELLED: {
    label: "لغو شده",
    className: "border-border bg-muted text-muted-foreground",
  },
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return "ثبت نشده";
  try {
    return new Date(iso).toLocaleDateString("fa-IR");
  } catch {
    return "ثبت نشده";
  }
}

type Props = {
  request: CoachPlanRequest;
  onChanged?: () => void;
};

export function RequestCard({ request, onChanged }: Props) {
  const acceptMut = useAcceptCoachPlanRequest();
  const rejectMut = useRejectCoachPlanRequest();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");

  const status = String(request.status || "PENDING").toUpperCase();
  const meta = STATUS_META[status] ?? STATUS_META.PENDING!;
  const isPending = status === "PENDING";
  const busy = acceptMut.isPending || rejectMut.isPending;
  const name = request.clientName || "هنرجو";

  const handleAccept = async () => {
    await acceptMut.mutateAsync(request.id);
    onChanged?.();
  };

  const handleReject = async () => {
    const r = reason.trim();
    if (!r) return;
    await rejectMut.mutateAsync({ id: request.id, input: { reason: r } });
    setRejectOpen(false);
    setReason("");
    onChanged?.();
  };

  return (
    <>
      <Card className="overflow-hidden border-border/70">
        <div className="h-1 bg-linear-to-l from-primary/70 via-emerald-500/50 to-transparent" />
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                <Clock className="size-3" />
                {formatDate(request.createdAt)}
              </p>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "h-5 shrink-0 rounded-full text-[10px]",
                meta.className,
              )}
            >
              {meta.label}
            </Badge>
          </div>

          {request.note ? (
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {request.note}
            </p>
          ) : null}

          {request.rejectionReason ? (
            <p className="text-[11px] text-destructive">
              دلیل رد: {request.rejectionReason}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-9 rounded-xl"
              asChild
            >
              <Link href={`/coach/requests/${request.id}`}>
                جزئیات
                <ChevronLeft className="ms-1 size-3.5 opacity-60" />
              </Link>
            </Button>
            {isPending ? (
              <>
                <Button
                  size="sm"
                  className="h-9 flex-1 rounded-xl sm:flex-none"
                  onClick={() => void handleAccept()}
                  disabled={busy}
                >
                  {acceptMut.isPending ? (
                    <Loader2 className="me-1 size-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="me-1 size-3.5" />
                  )}
                  پذیرش
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 flex-1 rounded-xl text-destructive hover:text-destructive sm:flex-none"
                  onClick={() => setRejectOpen(true)}
                  disabled={busy}
                >
                  <XCircle className="me-1 size-3.5" />
                  رد
                </Button>
              </>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="gap-0 p-0 sm:max-w-md" dir="rtl">
          <DialogHeader className="border-b border-border/60 px-5 py-4 text-right">
            <DialogTitle className="text-base">رد درخواست</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 px-5 py-4">
            <div className="space-y-1.5">
              <Label htmlFor={`reject-${request.id}`}>دلیل رد</Label>
              <Textarea
                id={`reject-${request.id}`}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="resize-none rounded-xl"
                placeholder="دلیل را برای هنرجو بنویسید…"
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
              disabled={rejectMut.isPending || !reason.trim()}
              onClick={() => void handleReject()}
            >
              {rejectMut.isPending ? (
                <Loader2 className="me-2 size-4 animate-spin" />
              ) : null}
              رد درخواست
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
