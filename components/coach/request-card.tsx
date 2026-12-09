"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Clock, Loader2, MessageSquare, X } from "lucide-react";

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
      "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300",
  },
  ACCEPTED: {
    label: "پذیرفته‌شده",
    className: "bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300",
  },
  PAID: {
    label: "پرداخت‌شده",
    className:
      "bg-violet-500/10 text-violet-700 border-violet-500/20 dark:text-violet-300",
  },
  DELIVERED: {
    label: "تحویل‌شده",
    className:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300",
  },
  REJECTED: {
    label: "رد شده",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  CANCELLED: {
    label: "لغو شده",
    className: "bg-muted text-muted-foreground border-border",
  },
};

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
  const meta = STATUS_META[status] ?? STATUS_META.PENDING;
  const isPending = status === "PENDING";
  const busy = acceptMut.isPending || rejectMut.isPending;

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
      <Card className="border-border/60 bg-card/80">
        <CardContent className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {request.clientName || "هنرجو"}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                <Clock className="h-3 w-3" aria-hidden />
                {request.createdAt
                  ? new Date(request.createdAt).toLocaleDateString("fa-IR")
                  : "—"}
              </p>
            </div>
            <Badge
              variant="outline"
              className={cn("shrink-0 text-[10px]", meta.className)}
            >
              {meta.label}
            </Badge>
          </div>

          {request.note ? (
            <div className="flex gap-2 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-foreground/90">
              <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="whitespace-pre-wrap wrap-break-word">
                {request.note}
              </span>
            </div>
          ) : null}

          {request.rejectionReason ? (
            <p className="text-[11px] text-destructive">
              دلیل رد: {request.rejectionReason}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" variant="outline" className="h-9" asChild>
              <Link href={`/coach/requests/${request.id}`}>جزئیات</Link>
            </Button>
            {isPending ? (
              <>
                <Button
                  size="sm"
                  className="h-9 flex-1"
                  onClick={() => void handleAccept()}
                  disabled={busy}
                >
                  {acceptMut.isPending ? (
                    <Loader2 className="me-1 h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="me-1 h-4 w-4" />
                  )}
                  پذیرش
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 flex-1 text-destructive"
                  onClick={() => setRejectOpen(true)}
                  disabled={busy}
                >
                  <X className="me-1 h-4 w-4" />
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
                className="resize-none"
                placeholder="دلیل را برای شاگرد بنویسید…"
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
              disabled={rejectMut.isPending || !reason.trim()}
              onClick={() => void handleReject()}
            >
              {rejectMut.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : null}
              رد درخواست
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
