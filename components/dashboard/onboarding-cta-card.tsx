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

export function OnboardingCtaCard({ className }: { className?: string }) {
  return (
    <Card dir="rtl" className={className ?? "border-primary/25 bg-primary/5"}>
      <CardHeader className="space-y-2 pb-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background">
          <Sparkles className="h-5 w-5 text-primary" aria-hidden />
        </div>
        <CardTitle className="text-base">تکمیل پروفایل تناسب‌اندام</CardTitle>
        <CardDescription className="text-xs leading-relaxed">
          آنبوردینگ هنوز کامل نشده. با چند قدم کوتاه امکانات اصلی فعال می‌شود.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild className="h-11 w-full gap-1.5 sm:w-auto">
          <Link
            href="/onboarding?from=dashboard"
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
