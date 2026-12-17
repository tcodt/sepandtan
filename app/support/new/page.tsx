"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CreateTicketForm } from "@/components/support/create-ticket-form";
import { useRequireAuth } from "@/hooks/use-require-auth";

export default function SupportNewTicketPage() {
  const { isLoading } = useRequireAuth({ requireOnboarding: false });

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border/70 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-2 px-3 py-2.5 sm:px-4">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="size-9 rounded-full"
          >
            <Link href="/support" replace aria-label="تیکت‌ها">
              <ArrowRight className="size-5" />
            </Link>
          </Button>
          <h1 className="flex-1 text-base font-bold sm:text-lg">گفتگوی جدید</h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 sm:px-4 sm:py-8">
        <CreateTicketForm />
      </main>
    </div>
  );
}
