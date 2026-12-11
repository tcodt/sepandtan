"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { motion, type Variants } from "framer-motion";

import { DashboardHeader } from "./dashboard-header";
import { StatsCards } from "./stats-cards";
import { QuickActions } from "./quick-actions";
import { TodayWorkoutCard } from "./today-workout-card";
import { GoalProgress } from "./goal-progress";
import { NutritionSummary } from "./nutrition-summary";
import { RecentActivity } from "./recent-activity";
import { WeightLogCard } from "./weight-log-card";
import { useDashboardLogs } from "@/hooks/use-dashboard-logs";
import { ActivePlanCard } from "./active-plan-card";
import { ActiveWorkoutPlanCard } from "./active-workout-plan-card";
import { DailyStatusBar } from "./daily-status-bar";
import { useSeedStartWeight } from "@/hooks/use-seed-start-weight";
import { useUserStore } from "@/lib/store/user-store";
import { needsOnboarding } from "@/features/onboarding/utils";
import { OnboardingCtaCard } from "./onboarding-cta-card";
import { DashboardWelcomeGuide } from "./dashboard-welcome-guide";

const WeightChart = dynamic(
  () => import("./weight-chart").then((m) => m.WeightChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 animate-pulse rounded-2xl border border-border/50 bg-linear-to-br from-card/50 to-card/30 shadow-sm" />
    ),
  },
);

const WorkoutChart = dynamic(
  () => import("./workout-chart").then((m) => m.WorkoutChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-2xl border border-border/50 bg-linear-to-br from-card/50 to-card/30 shadow-sm" />
    ),
  },
);

const CaloriesChart = dynamic(
  () => import("./calories-chart").then((m) => m.CaloriesChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-2xl border border-border/50 bg-linear-to-br from-card/50 to-card/30 shadow-sm" />
    ),
  },
);

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 320, damping: 28 },
  },
};

function DashboardSkeleton() {
  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="h-12 w-56 animate-pulse rounded-xl bg-muted/40" />
        <div className="h-28 animate-pulse rounded-2xl bg-muted/30" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl bg-muted/30"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function DashboardShell() {
  const user = useUserStore((s) => s.user);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const logs = useDashboardLogs(refreshKey);

  const showOnboardingCta =
    isMounted && !!user && user.role === "trainee" && needsOnboarding(user);

  useSeedStartWeight(() => setRefreshKey((k) => k + 1));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  const onDataChanged = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  if (!isMounted) {
    return <DashboardSkeleton />;
  }

  if (showOnboardingCta) {
    return (
      <div dir="rtl" className="min-h-screen bg-muted/30">
        <DashboardHeader />
        <main className="mx-auto max-w-lg space-y-4 px-4 py-8 sm:max-w-xl sm:px-6">
          <OnboardingCtaCard />
        </main>
      </div>
    );
  }

  if (!user) {
    return <DashboardSkeleton />;
  }

  return (
    <div dir="rtl" className="min-h-screen bg-muted/40">
      <DashboardHeader />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:space-y-7 sm:px-6 sm:py-8">
        {/* Welcome + next steps */}
        <DashboardWelcomeGuide user={user} />

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <DailyStatusBar
            workouts={logs.workouts}
            nutritions={logs.nutritions}
          />
        </motion.div>

        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
        >
          <QuickActions hasPlan={Boolean(user.currentPlanId)} />
        </motion.div>

        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
        >
          <StatsCards
            weights={logs.weights}
            workouts={logs.workouts}
            isLoading={logs.isLoading}
          />
        </motion.div>

        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
        >
          <ActiveWorkoutPlanCard />
        </motion.div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <motion.div
            className="lg:col-span-2"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
          >
            <TodayWorkoutCard />
          </motion.div>

          <motion.div
            className="space-y-4"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={itemVariants}>
              <GoalProgress weights={logs.weights} isLoading={logs.isLoading} />
            </motion.div>
            <motion.div variants={itemVariants}>
              <ActivePlanCard />
            </motion.div>
            <motion.div id="weight" variants={itemVariants}>
              <WeightLogCard onLogged={onDataChanged} />
            </motion.div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <motion.div
            className="lg:col-span-2"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
          >
            <WeightChart weights={logs.weights} isLoading={logs.isLoading} />
          </motion.div>
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="visible"
          >
            <CaloriesChart />
          </motion.div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="lg:sticky lg:top-20">
              <WorkoutChart
                workouts={logs.workouts}
                isLoading={logs.isLoading}
              />
            </div>
          </motion.div>
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="lg:sticky lg:top-20">
              <NutritionSummary />
            </div>
          </motion.div>
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="visible"
          >
            <RecentActivity
              weights={logs.weights}
              workouts={logs.workouts}
              nutritions={logs.nutritions}
              isLoading={logs.isLoading}
            />
          </motion.div>
        </div>
      </main>
    </div>
  );
}
