"use client";

import { AlertTriangle, Loader2, RefreshCw, Shield } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function CertificationListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true">
      <span className="sr-only">در حال بارگذاری مدارک…</span>
      {Array.from({ length: rows }).map((_, i) => (
        <Card
          key={i}
          className="border-border/60"
          style={{ opacity: 1 - i * 0.08 }}
        >
          <CardContent className="flex gap-3 p-4">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-8 w-24" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function CertificationEmptyState({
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
          <Shield
            className="h-6 w-6 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            {hasFilter ? "مدرکی با این فیلتر یافت نشد" : "هنوز مدرکی ثبت نشده"}
          </p>
          <p className="text-xs text-muted-foreground">
            {hasFilter
              ? "جستجو یا فیلتر تأیید را تغییر دهید."
              : "مدارک ارسال‌شده توسط مربی‌ها اینجا برای تأیید نمایش داده می‌شوند."}
          </p>
        </div>
        {hasFilter ? (
          <Button variant="outline" size="sm" onClick={onClear}>
            پاک کردن فیلتر
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function CertificationErrorState({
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
        <AlertTriangle
          className="h-6 w-6 text-destructive"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold">دریافت مدارک ناموفق بود</p>
        <p className="mx-auto max-w-md text-xs text-muted-foreground wrap-break-word">
          {message}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="me-2 h-4 w-4" aria-hidden="true" />
          )}
          تلاش دوباره
        </Button>
      </CardContent>
    </Card>
  );
}
