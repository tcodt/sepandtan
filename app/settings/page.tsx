"use client";

import { SettingsScreen } from "@/components/settings/settings-screen";
import { useRequireAuth } from "@/hooks/use-require-auth";

export default function SettingsPage() {
  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: false,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div
        dir="rtl"
        className="flex min-h-dvh items-center justify-center bg-background"
      >
        <div
          className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
          role="status"
          aria-label="در حال بارگذاری"
        />
      </div>
    );
  }

  return <SettingsScreen />;
}
