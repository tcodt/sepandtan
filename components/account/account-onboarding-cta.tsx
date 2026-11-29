"use client";

import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { clearRoleFlowIntent } from "@/lib/auth/resolve-post-auth-path";
import { needsOnboarding } from "@/features/onboarding/utils";
import type { UserProfile } from "@/lib/types/plan";

export function AccountOnboardingCta({ user }: { user: UserProfile }) {
  if (!needsOnboarding(user)) return null;

  return (
    <Card dir="rtl" className="border-primary/25 bg-primary/5 shadow-sm">
      <CardHeader className="space-y-2 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden />
          </div>
        </div>
        <CardTitle className="text-sm sm:text-base">تکمیل آنبوردینگ</CardTitle>
        <CardDescription className="text-xs leading-relaxed">
          پروفایل تناسب‌اندام ناقص است. تا زمان تکمیل، بخشی از امکانات (برنامه و
          پیگیری) محدود می‌ماند.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild size="sm" className="h-10 w-full gap-1.5 sm:w-auto">
          <Link
            href="/onboarding?from=account"
            onClick={() => clearRoleFlowIntent()}
          >
            ادامه آنبوردینگ
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
