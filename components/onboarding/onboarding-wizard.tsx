"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

import { GeneratingState } from "./generating-state";
import { BodyStep } from "./steps/body-step";
import { EquipmentStep } from "./steps/equipment-step";
import { GoalStep } from "./steps/goal-step";
import { ProgressHeader } from "./progress-header";
import {
  useUserStore,
  type BodyInfo,
  type Equipment,
  type Goal,
} from "@/lib/store/user-store";
import { addWeightLog } from "@/lib/api/logs";
import { useCompleteOnboarding } from "@/features/onboarding/hooks/use-onboarding";
import { clearRoleFlowIntent } from "@/lib/auth/resolve-post-auth-path";

export function OnboardingWizard() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const updateOnboardingStep = useUserStore((s) => s.updateOnboardingStep);
  const completeMutation = useCompleteOnboarding();

  const initialStep = Math.min(
    Math.max(user?.currentOnboardingStep ?? 1, 1),
    3,
  );

  const [step, setStep] = useState(initialStep);
  const [isGenerating, setIsGenerating] = useState(false);
  const [bodyInfo, setBodyInfo] = useState<BodyInfo | null>(
    user?.bodyInfo ?? null,
  );
  const [equipment, setEquipment] = useState<Equipment | null>(
    user?.equipment ?? null,
  );

  useEffect(() => {
    if (!user?.id) return;
    if (user.currentOnboardingStep !== step) {
      updateOnboardingStep(step);
    }
  }, [step, user?.id, user?.currentOnboardingStep, updateOnboardingStep]);

  /** قبل از finish — کارت/CTA آنبوردینگ روی dashboard می‌ماند */
  const handleBackToDashboard = useCallback(() => {
    clearRoleFlowIntent();
    router.push("/dashboard");
  }, [router]);

  const handleBodyNext = (data: BodyInfo) => {
    setBodyInfo(data);
    setStep(2);
  };

  const handleEquipmentNext = (data: Equipment) => {
    setEquipment(data);
    setStep(3);
  };

  const handleGoalNext = async (goal: Goal) => {
    if (!bodyInfo || !equipment || !user?.id) {
      toast.error("اطلاعات ناقص است. دوباره تلاش کنید.");
      return;
    }

    const targetWeight =
      goal === "lose_weight" && bodyInfo.weight > 0
        ? Math.round(bodyInfo.weight * 0.92)
        : undefined;

    setIsGenerating(true);

    try {
      // useCompleteOnboarding → PUT profile + PATCH steps + commitOnboardingPath
      await completeMutation.mutateAsync({
        bodyInfo,
        equipment,
        goal,
        targetWeight,
      });

      if (bodyInfo.weight) {
        try {
          await addWeightLog({
            userId: user.id,
            weight: bodyInfo.weight,
            date: new Date().toISOString().slice(0, 10),
            note: "وزن شروع",
          });
        } catch (e) {
          console.error("seed weight log failed", e);
        }
      }

      router.replace("/dashboard");
    } catch (err) {
      console.error(err);
      setIsGenerating(false);
      toast.error("ذخیره اطلاعات ناموفق بود");
    }
  };

  if (isGenerating || completeMutation.isPending) {
    return <GeneratingState />;
  }

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-background">
      <ProgressHeader
        currentStep={step}
        onBackToDashboard={handleBackToDashboard}
      />

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <BodyStep
                  defaultValues={bodyInfo ?? undefined}
                  onNext={handleBodyNext}
                />
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <EquipmentStep
                  defaultValue={equipment ?? undefined}
                  onNext={handleEquipmentNext}
                  onBack={() => setStep(1)}
                />
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <GoalStep onNext={handleGoalNext} onBack={() => setStep(2)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
