"use client";

import { AlertTriangle, Flag, Loader2, RefreshCw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function ReportListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <Card
          key={i}
          className="border-border/60"
          style={{ opacity: 1 - i * 0.08 }}
        >
          <CardContent className="flex gap-3 p-4">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-full max-w-md" />
            </div>
            <Skeleton className="h-7 w-20 rounded-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function ReportEmptyState({
  hasFilter,
  onClear,
}: {
  hasFilter: boolean;
  onClear: () => void;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/40">
          <Flag className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {hasFilter
              ? "گزارشی با این فیلتر یافت نشد"
              : "هنوز گزارشی ثبت نشده"}
          </p>
          <p className="text-xs text-muted-foreground">
            {hasFilter
              ? "فیلتر یا جستجو را تغییر دهید."
              : "گزارش‌های کاربران اینجا نمایش داده می‌شوند."}
          </p>
        </div>
        {hasFilter ? (
          <Button variant="outline" size="sm" onClick={onClear}>
            <X className="me-1.5 h-3.5 w-3.5" />
            پاک کردن فیلتر
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function ReportErrorState({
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
        <AlertTriangle className="h-6 w-6 text-destructive" />
        <p className="text-sm font-semibold">دریافت گزارش‌ها ناموفق بود</p>
        <p className="max-w-md text-xs text-muted-foreground wrap-break-word">
          {message}
        </p>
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
