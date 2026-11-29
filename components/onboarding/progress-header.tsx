"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

type ProgressHeaderProps = {
  currentStep: number;
  totalSteps?: number;
  onBackToDashboard?: () => void;
};

export function ProgressHeader({
  currentStep,
  totalSteps = 3,
  onBackToDashboard,
}: ProgressHeaderProps) {
  const value = (currentStep / totalSteps) * 100;

  return (
    <header dir="rtl" className="border-b border-border px-4 py-4 sm:px-6">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {onBackToDashboard ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ms-2 shrink-0 gap-1 text-muted-foreground"
              onClick={onBackToDashboard}
            >
              <ArrowRight className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">بازگشت</span>
            </Button>
          ) : null}
          <span className="truncate text-sm font-medium text-muted-foreground">
            مرحله {currentStep} از {totalSteps}
          </span>
        </div>
        <div className="w-full max-w-36 sm:max-w-44">
          <Progress value={value} className="h-1.5" />
        </div>
      </div>
    </header>
  );
}
