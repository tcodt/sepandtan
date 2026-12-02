"use client";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminReport, ReportStatus } from "@/features/admin/reports/types";
import { cn } from "@/lib/utils";

const ACTIONS: { status: ReportStatus; label: string }[] = [
  { status: "PENDING", label: "در انتظار" },
  { status: "RESOLVED", label: "رسیدگی‌شده" },
  { status: "CLOSED", label: "بسته" },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: AdminReport | null;
  isLoadingDetail: boolean;
  updating: boolean;
  onChangeStatus: (status: ReportStatus) => void;
};

export function ReportDetailDialog({
  open,
  onOpenChange,
  report,
  isLoadingDetail,
  updating,
  onChangeStatus,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>جزئیات گزارش</DialogTitle>
          <DialogDescription>
            مشاهده محتوا و تغییر وضعیت رسیدگی
          </DialogDescription>
        </DialogHeader>

        {isLoadingDetail && !report ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            در حال بارگذاری…
          </div>
        ) : report ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold">{report.title}</p>
              <p className="text-xs text-muted-foreground">
                سفارش{" "}
                <span dir="ltr" className="font-mono">
                  {report.orderCode}
                </span>
                {report.nameSeller ? ` · ${report.nameSeller}` : ""}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-wrap">
              {report.content || "—"}
            </div>

            {report.images.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {report.images.map((src) => (
                  <a
                    key={src}
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-16 w-16 overflow-hidden rounded-md border border-border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </a>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {ACTIONS.map((a) => (
                <Button
                  key={a.status}
                  size="sm"
                  variant={report.status === a.status ? "default" : "outline"}
                  disabled={updating || report.status === a.status}
                  onClick={() => onChangeStatus(a.status)}
                  className={cn(
                    report.status === a.status && "pointer-events-none",
                  )}
                >
                  {updating ? (
                    <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  {a.label}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">
            گزارشی انتخاب نشده
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            بستن
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
