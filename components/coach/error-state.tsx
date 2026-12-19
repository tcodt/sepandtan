"use client";

/**
 * G2 — Unified coach error state
 * Use instead of one-off destructive cards on coach screens
 */

import { AlertTriangle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Props = {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
};

export function CoachErrorState({
  title = "دریافت اطلاعات ناموفق بود",
  description,
  onRetry,
  retrying,
  className,
}: Props) {
  return (
    <Card className={cn("border-destructive/25 bg-destructive/5", className)}>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <AlertTriangle className="size-8 text-destructive/70" aria-hidden />
        <p className="text-sm font-semibold text-destructive">{title}</p>
        {description ? (
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
        {onRetry ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-1 rounded-xl"
            disabled={retrying}
            onClick={onRetry}
          >
            {retrying ? (
              <Loader2 className="me-1.5 size-3.5 animate-spin" />
            ) : null}
            تلاش دوباره
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
