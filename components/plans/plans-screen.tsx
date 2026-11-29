"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useActivePlan } from "@/hooks/use-active-plan";
import { useUserPlanAccesses } from "@/hooks/use-user-plan-accesses";
import {
  activatePlanAccess,
  ensureAccessForCurrentPlan,
} from "@/lib/api/access";
import { useUserStore } from "@/lib/store/user-store";
import type { PlanAccess } from "@/lib/types/access";
import { cn } from "@/lib/utils";

import { ActivePlanCard } from "./active-plan-card";
import { PlanAccessCard } from "./plan-access-card";
import { PlansTabs, type PlansTab } from "./plans-tabs";
import { PlansEmptyState } from "./plans-empty-state";
import { ConfirmSwitchSheet } from "./confirm-switch-sheet";
import { PlanAccessCardSkeleton } from "./plan-access-card-skeleton";
import { getPlanById } from "@/lib/api/plans";

type Props = {
  className?: string;
  showRefresh?: boolean;
};

export function PlansScreen({ className, showRefresh = false }: Props) {
  const userId = useUserStore((s) => s.user?.id);
  const updateProfile = useUserStore((s) => s.updateProfile);
  const currentPlanId = useUserStore((s) => s.user?.currentPlanId);

  const {
    activeAccess,
    isLoading: activeLoading,
    refetch: refetchActive,
  } = useActivePlan();

  const {
    accesses,
    activeAccesses,
    expiredAccesses,
    pendingAccesses,
    isLoading,
    error,
    refetch,
    isEmpty,
  } = useUserPlanAccesses();

  const [tab, setTab] = useState<PlansTab>("active");
  const [switchTarget, setSwitchTarget] = useState<PlanAccess | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const list = useMemo(() => {
    if (tab === "active") return [...activeAccesses, ...pendingAccesses];
    if (tab === "expired") return expiredAccesses;
    return accesses;
  }, [tab, activeAccesses, pendingAccesses, expiredAccesses, accesses]);

  const counts = useMemo(
    () => ({
      active: activeAccesses.length + pendingAccesses.length,
      all: accesses.length,
      expired: expiredAccesses.length,
    }),
    [
      activeAccesses.length,
      pendingAccesses.length,
      accesses.length,
      expiredAccesses.length,
    ],
  );

  const loading = isLoading || activeLoading;

  useEffect(() => {
    if (!userId || !currentPlanId) return;
    if (isLoading) return;
    if (!isEmpty) return;

    let cancelled = false;

    (async () => {
      try {
        // ensureAccessForCurrentPlan(userId) — یک آرگومان
        await ensureAccessForCurrentPlan(userId);
        if (!cancelled) await refetch();
      } catch {
        try {
          await getPlanById(currentPlanId);
        } catch {
          /* ignore legacy */
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, currentPlanId, isLoading, isEmpty, refetch]);

  useEffect(() => {
    if (loading || error || isEmpty) return;
    if (list.length === 0 && tab !== "all") {
      const fallback: PlansTab | null =
        counts.active > 0 ? "active" : counts.all > 0 ? "all" : null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (fallback && fallback !== tab) setTab(fallback);
    }
  }, [loading, error, isEmpty, list.length, tab, counts]);

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      await Promise.all([refetch(), refetchActive()]);
    } finally {
      setIsRefreshing(false);
    }
  }

  async function activateAccess(access: PlanAccess) {
    if (!userId) return;
    setActivatingId(access.id);
    try {
      // activatePlanAccess فقط id می‌گیرد
      const updated = await activatePlanAccess(access.id);
      if (updated?.planId) {
        updateProfile({ currentPlanId: updated.planId });
      }
      toast.success("برنامه با موفقیت فعال شد");
      await Promise.all([refetch(), refetchActive()]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا در فعال‌سازی");
    } finally {
      setActivatingId(null);
    }
  }

  function handleActivate(access: PlanAccess) {
    if (activeAccess && activeAccess.id !== access.id) {
      setSwitchTarget(access);
      return;
    }
    void activateAccess(access);
  }

  function handleSwitch(access: PlanAccess) {
    setSwitchTarget(access);
  }

  async function confirmSwitch() {
    if (!userId || !switchTarget) return;
    setIsSwitching(true);
    try {
      const updated = await activatePlanAccess(switchTarget.id);
      if (updated?.planId) {
        updateProfile({ currentPlanId: updated.planId });
      }
      toast.success("برنامه فعال تغییر کرد");
      setSwitchTarget(null);
      await Promise.all([refetch(), refetchActive()]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا در تغییر برنامه");
    } finally {
      setIsSwitching(false);
    }
  }

  return (
    <div className={cn("space-y-5", className)}>
      {showRefresh ? (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 text-muted-foreground hover:text-foreground"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing || loading}
            aria-label="به‌روزرسانی"
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
            />
            به‌روزرسانی
          </Button>
        </div>
      ) : null}

      {activeAccess && !activeLoading ? (
        <section aria-label="برنامه فعال">
          <ActivePlanCard />
        </section>
      ) : null}

      <PlansTabs value={tab} onChange={setTab} counts={counts} />

      {!loading && error ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-center"
        >
          <AlertCircle className="size-5 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            تلاش مجدد
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <PlanAccessCardSkeleton key={i} />
          ))}
        </div>
      ) : null}

      {!loading && !error && isEmpty ? <PlansEmptyState /> : null}

      {!loading && !error && !isEmpty && list.length === 0 ? (
        <PlansEmptyState
          title={
            tab === "expired"
              ? "برنامه منقضی‌شده‌ای ندارید"
              : tab === "active"
                ? "برنامه فعالی ندارید"
                : "موردی یافت نشد"
          }
          description={
            tab === "active"
              ? "برای شروع، یک برنامه انتخاب کنید یا منتظر فعال‌سازی بمانید."
              : tab === "expired"
                ? "برنامه‌های منقضی‌شده اینجا نمایش داده می‌شوند."
                : "در این بخش چیزی برای نمایش نیست."
          }
          showCta={tab !== "expired"}
        />
      ) : null}

      {!loading && !error && list.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((access) => (
            <PlanAccessCard
              key={access.id}
              access={access}
              onActivate={handleActivate}
              onSwitch={handleSwitch}
              isActivating={activatingId === access.id}
            />
          ))}
        </div>
      ) : null}

      <ConfirmSwitchSheet
        open={!!switchTarget}
        onOpenChange={(open) => {
          if (!open) setSwitchTarget(null);
        }}
        currentAccess={activeAccess}
        nextAccess={switchTarget}
        onConfirm={() => void confirmSwitch()}
        isLoading={isSwitching}
      />
    </div>
  );
}
