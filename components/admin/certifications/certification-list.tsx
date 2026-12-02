"use client";

import { ExternalLink, Loader2, ShieldCheck, ShieldOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AdminCertification } from "@/features/admin/certifications/types";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<string, string> = {
  ACADEMIC: "دانشگاهی",
  PROFESSIONAL: "حرفه‌ای",
  FEDERATION: "فدراسیون",
  WORKSHOP: "کارگاه",
  OTHER: "سایر",
};

type Props = {
  items: AdminCertification[];
  verifyingId: string | null;
  onVerify: (id: string, nextVerified: boolean) => void;
};

export function CertificationList({ items, verifyingId, onVerify }: Props) {
  return (
    <div className="space-y-2">
      {items.map((item) => {
        const busy = verifyingId === item.id;
        return (
          <Card key={item.id} className="border-border/60">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.title}
                  </p>
                  <Badge
                    variant="secondary"
                    className="text-[10px] font-normal"
                  >
                    {TYPE_LABEL[item.type] ?? item.type}
                  </Badge>
                  {item.isPrimary ? (
                    <Badge variant="outline" className="text-[10px]">
                      اصلی
                    </Badge>
                  ) : null}
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-medium",
                      item.isVerified
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
                    )}
                  >
                    {item.isVerified ? "تأیید شده" : "در انتظار"}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground">
                  {[item.issuer, item.field, item.level]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </p>

                <p className="text-[11px] text-muted-foreground">
                  مربی: {item.coachName ?? "—"}
                  {item.expiresAt
                    ? ` · انقضا: ${new Date(item.expiresAt).toLocaleDateString("fa-IR")}`
                    : ""}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-1.5">
                {item.documentUrl ? (
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={item.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink
                        className="me-1.5 h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      مشاهده مدرک
                    </a>
                  </Button>
                ) : null}

                <Button
                  size="sm"
                  variant={item.isVerified ? "outline" : "default"}
                  disabled={busy}
                  onClick={() => onVerify(item.id, !item.isVerified)}
                >
                  {busy ? (
                    <Loader2
                      className="me-1.5 h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : item.isVerified ? (
                    <ShieldOff
                      className="me-1.5 h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck
                      className="me-1.5 h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  )}
                  {item.isVerified ? "لغو تأیید" : "تأیید"}
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
