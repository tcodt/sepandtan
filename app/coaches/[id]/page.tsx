"use client";

/**
 * F1 + F1b — Public coach detail
 * GET /catalog/coach/{slug}
 * Achievements: GET /catalog/achievement/{coachId}
 */

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2, AlertTriangle } from "lucide-react";

import { CoachProfile } from "@/components/coaches/coach-profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useCoachDetail } from "@/features/coaches/hooks";
import { toLegacyCoach } from "@/features/coaches/adapters";

export default function CoachDetailPage() {
  const params = useParams();
  const slug = typeof params.id === "string" ? params.id : "";

  const { isLoading: authLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: true,
  });

  const detailQ = useCoachDetail(
    authLoading || !isAuthenticated ? null : slug || null,
  );

  if (authLoading || !isAuthenticated || detailQ.isLoading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-background"
      >
        <Loader2
          className="size-8 animate-spin text-primary"
          aria-label="در حال بارگذاری"
        />
      </div>
    );
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-background px-4"
      >
        <Card className="w-full max-w-md border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <AlertTriangle className="size-8 text-muted-foreground/60" />
            <p className="text-sm font-semibold">مربی پیدا نشد</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              {detailQ.error instanceof Error
                ? detailQ.error.message
                : "این پروفایل در دسترس نیست."}
            </p>
            <Button asChild className="mt-1 rounded-xl">
              <Link href="/coaches">بازگشت به لیست مربیان</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const coach = toLegacyCoach(detailQ.data);

  return <CoachProfile coach={coach} detail={detailQ.data} />;
}
