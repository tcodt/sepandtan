"use client";

import { use } from "react";
import { SupportTicketDetail } from "@/components/support/support-ticket-detail";
import { useRequireAuth } from "@/hooks/use-require-auth";

type Props = {
  params: Promise<{ id: string }>;
};

export default function SupportTicketPage({ params }: Props) {
  const { id } = use(params);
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

  return <SupportTicketDetail ticketId={id} />;
}
