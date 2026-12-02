"use client";

import { Eye, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AdminReport, ReportStatus } from "@/features/admin/reports/types";
import { cn } from "@/lib/utils";

const STATUS_META: Record<ReportStatus, { label: string; className: string }> =
  {
    PENDING: {
      label: "در انتظار",
      className:
        "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300",
    },
    RESOLVED: {
      label: "رسیدگی‌شده",
      className:
        "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300",
    },
    CLOSED: {
      label: "بسته",
      className: "bg-muted text-muted-foreground border-border",
    },
  };

const dateFmt = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatDate(iso: string) {
  if (!iso) return "—";
  try {
    return dateFmt.format(new Date(iso));
  } catch {
    return "—";
  }
}

type Props = {
  items: AdminReport[];
  onOpen: (item: AdminReport) => void;
  onDelete: (item: AdminReport) => void;
};

export function ReportList({ items, onOpen, onDelete }: Props) {
  return (
    <div className="space-y-2">
      {items.map((item) => {
        const meta = STATUS_META[item.status];
        return (
          <Card key={item.id} className="border-border/60">
            <CardContent className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.title}
                  </p>
                  <Badge
                    variant="outline"
                    className={cn("text-[10px] font-medium", meta.className)}
                  >
                    {meta.label}
                  </Badge>
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {item.content || "بدون متن"}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                  <span dir="ltr" className="font-mono">
                    #{item.orderCode}
                  </span>
                  {item.nameSeller ? (
                    <span>فروشنده: {item.nameSeller}</span>
                  ) : null}
                  {item.userName ? (
                    <span>گزارش‌دهنده: {item.userName}</span>
                  ) : null}
                  <span className="tabular-nums">
                    {formatDate(item.createdAt)}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => onOpen(item)}
                  aria-label={`مشاهده ${item.title}`}
                >
                  <Eye className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => onDelete(item)}
                  aria-label={`حذف ${item.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
