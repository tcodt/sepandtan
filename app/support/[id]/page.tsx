"use client";

import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { SupportTicketDetail } from "@/components/support/support-ticket-detail";

export default function SupportTicketDetailPage() {
  const params = useParams();
  const ticketId = String(params?.id ?? "");

  const { isLoading, isAuthenticated } = useRequireAuth({
    requireOnboarding: false,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!ticketId) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        شناسه تیکت نامعتبر است
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background pb-16">
      <SupportTicketDetail ticketId={ticketId} />
    </div>
  );
}
