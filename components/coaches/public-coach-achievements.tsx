"use client";

/**
 * Public catalog achievements — GET /catalog/achievement/{coachId}
 */

import { Trophy, CheckCircle2, Link2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCatalogAchievements } from "@/features/coaches/public-achievement-hooks";
import type {
  AchievementItem,
  AchievementScope,
  AchievementType,
} from "@/features/coaches/achievement-api";

const TYPE_FA: Record<AchievementType, string> = {
  MEDAL: "مدال",
  TROPHY: "جام / مقام",
  TITLE: "عنوان رسمی",
  AWARD: "جایزه",
  RECORD: "رکورد",
  OTHER: "سایر",
};

const SCOPE_FA: Record<AchievementScope, string> = {
  LOCAL: "محلی",
  NATIONAL: "ملی",
  INTERNATIONAL: "بین‌المللی",
  ACADEMIC: "آکادمیک",
  OTHER: "سایر",
};

type Props = {
  coachId: string;
};

function AchievementRow({ item }: { item: AchievementItem }) {
  return (
    <li className="rounded-xl border border-border/60 bg-card/70 px-3 py-2.5">
      <p className="text-sm font-medium leading-snug text-foreground">
        {item.title}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <Badge variant="secondary" className="h-5 text-[10px]">
          {TYPE_FA[item.type]}
        </Badge>
        <Badge variant="outline" className="h-5 text-[10px]">
          {SCOPE_FA[item.scope]}
        </Badge>
        <Badge variant="outline" className="h-5 text-[10px]">
          {item.year.toLocaleString("fa-IR")}
        </Badge>
        {item.isVerified ? (
          <Badge
            variant="outline"
            className="h-5 gap-0.5 border-emerald-500/30 text-[10px] text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="size-3" />
            تأییدشده
          </Badge>
        ) : null}
      </div>
      {(item.eventName || item.place || item.issuer) && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          {[item.eventName, item.place, item.issuer]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {item.documentUrl ? (
        <a
          href={item.documentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
        >
          <Link2 className="size-3" />
          مشاهده مدرک
        </a>
      ) : null}
    </li>
  );
}

export function PublicCoachAchievements({ coachId }: Props) {
  const q = useCatalogAchievements(coachId);

  if (q.isLoading) {
    return <Skeleton className="h-24 w-full rounded-2xl" />;
  }

  // Silent empty / error — public page should not show hard failure for optional block
  if (q.isError || !q.data?.length) {
    return null;
  }

  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
        <Trophy className="size-4 text-amber-600 dark:text-amber-400" />
        دستاوردها و افتخارات
      </h2>
      <ul className="space-y-2">
        {q.data.map((item) => (
          <AchievementRow key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
