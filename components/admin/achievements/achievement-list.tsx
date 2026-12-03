"use client";

import {
  Award,
  Check,
  ExternalLink,
  Loader2,
  Medal,
  Trophy,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AdminAchievement } from "@/features/admin/achievements/types";
import { cn } from "@/lib/utils";

const TYPE_FA: Record<string, string> = {
  MEDAL: "مدال",
  TROPHY: "جام",
  TITLE: "عنوان",
  AWARD: "جایزه",
  RECORD: "رکورد",
  OTHER: "سایر",
};

const SCOPE_FA: Record<string, string> = {
  LOCAL: "محلی",
  NATIONAL: "ملی",
  INTERNATIONAL: "بین‌المللی",
  ACADEMIC: "آکادمیک",
  OTHER: "سایر",
};

function yearLabel(iso: string): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 4) || iso;
    return d.toLocaleDateString("fa-IR", { year: "numeric" });
  } catch {
    return iso.slice(0, 4) || "—";
  }
}

function TypeIcon({ type }: { type: string }) {
  if (type === "MEDAL") return <Medal className="size-4" />;
  if (type === "TROPHY") return <Trophy className="size-4" />;
  return <Award className="size-4" />;
}

export function AchievementList({
  items,
  verifyingId,
  onVerify,
}: {
  items: AdminAchievement[];
  verifyingId: string | null;
  onVerify: (id: string, next: boolean) => void;
}) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const busy = verifyingId === item.id;
        return (
          <li key={item.id}>
            <Card className="border-border/60 bg-card/50">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <TypeIcon type={String(item.type)} />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold leading-snug">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.coachName ?? item.coachId}
                        {item.issuer ? ` · ${item.issuer}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      {TYPE_FA[item.type] ?? item.type}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {SCOPE_FA[item.scope] ?? item.scope}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        item.isVerified
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                      )}
                    >
                      {item.isVerified ? "تأییدشده" : "در انتظار"}
                    </Badge>
                    {item.place != null ? (
                      <Badge variant="outline" className="text-[10px]">
                        رتبه {item.place.toLocaleString("fa-IR")}
                      </Badge>
                    ) : null}
                    <Badge variant="outline" className="text-[10px]">
                      {yearLabel(item.year)}
                    </Badge>
                  </div>

                  {item.eventName ? (
                    <p className="text-xs text-muted-foreground">
                      رویداد: {item.eventName}
                    </p>
                  ) : null}
                  {item.description ? (
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}

                  {item.documentUrl ? (
                    <a
                      href={item.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      مشاهده مدرک
                      <ExternalLink className="size-3" />
                    </a>
                  ) : null}
                </div>

                <div className="flex shrink-0 gap-2 sm:flex-col">
                  {item.isVerified ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9"
                      disabled={busy}
                      onClick={() => onVerify(item.id, false)}
                    >
                      {busy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <X className="size-3.5" />
                      )}
                      لغو تأیید
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="h-9"
                      disabled={busy}
                      onClick={() => onVerify(item.id, true)}
                    >
                      {busy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Check className="size-3.5" />
                      )}
                      تأیید
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
