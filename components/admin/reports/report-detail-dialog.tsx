"use client";

/**
 * Report detail — AdminResponsiveSheet
 * Status: PATCH /reports/{id}/status  body { status }
 */

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminResponsiveSheet } from "@/components/admin/admin-responsive-sheet";
import type { AdminReport, ReportStatus } from "@/features/admin/reports/types";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<ReportStatus, string> = {
  PENDING: "در انتظار",
  RESOLVED: "حل‌شده",
  CLOSED: "بسته",
};

const STATUS_STYLE: Record<ReportStatus, string> = {
  PENDING:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  RESOLVED:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  CLOSED: "border-zinc-500/25 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
};

const ACTIONS: { status: ReportStatus; label: string }[] = [
  { status: "PENDING", label: "در انتظار" },
  { status: "RESOLVED", label: "حل‌شده" },
  { status: "CLOSED", label: "بسته" },
];

export function ReportDetailDialog({
  open,
  onOpenChange,
  report,
  updating,
  onChangeStatus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: AdminReport | null;
  updating?: boolean;
  onChangeStatus: (status: ReportStatus) => void;
}) {
  return (
    <AdminResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={report?.title || "جزئیات گزارش"}
      description={
        report
          ? `کد سفارش ${report.orderCode}${
              report.nameSeller ? ` · ${report.nameSeller}` : ""
            }`
          : "گزارشی انتخاب نشده"
      }
      desktopWidthClassName="sm:max-w-md"
      footer={
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full sm:w-auto"
          onClick={() => onOpenChange(false)}
        >
          بستن
        </Button>
      }
    >
      {report ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn("text-[10px]", STATUS_STYLE[report.status])}
            >
              {STATUS_LABEL[report.status]}
            </Badge>
            {report.userName ? (
              <span className="text-xs text-muted-foreground">
                گزارش‌دهنده: {report.userName}
              </span>
            ) : null}
          </div>

          <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-wrap">
            {report.content || "-"}
          </div>

          {report.images.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {report.images.map((src) => (
                <a
                  key={src}
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block size-16 overflow-hidden rounded-lg border border-border"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="size-full object-cover" />
                </a>
              ))}
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              تغییر وضعیت
            </p>
            <div className="flex flex-wrap gap-2">
              {ACTIONS.map((a) => (
                <Button
                  key={a.status}
                  size="sm"
                  variant={report.status === a.status ? "default" : "outline"}
                  disabled={updating || report.status === a.status}
                  onClick={() => onChangeStatus(a.status)}
                >
                  {updating ? (
                    <Loader2 className="me-1.5 size-3.5 animate-spin" />
                  ) : null}
                  {a.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">
          گزارشی انتخاب نشده
        </p>
      )}
    </AdminResponsiveSheet>
  );
}
