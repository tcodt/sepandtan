"use client";

/**
 * Weight log card — POST/PUT /log (real), not lib/api/logs
 */

import { useState } from "react";
import { Loader2, Scale } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCreateUserLog,
  useLogByDate,
  useUpdateUserLog,
} from "@/features/logs/hooks";
import { useCurrentUserPlan } from "@/features/user-plan/hooks";
import { getErrorMessage } from "@/lib/api/client";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function WeightLogCard() {
  const date = todayIso();
  const logQ = useLogByDate(date);
  const currentQ = useCurrentUserPlan(true);
  const createLog = useCreateUserLog();
  const updateLog = useUpdateUserLog();

  const [weight, setWeight] = useState("");
  const existing = logQ.data;

  const saving = createLog.isPending || updateLog.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(weight.replace(",", "."));
    if (!Number.isFinite(n) || n < 30 || n > 300) {
      toast.error("وزن را بین ۳۰ تا ۳۰۰ وارد کنید");
      return;
    }

    try {
      if (existing?.id) {
        await updateLog.mutateAsync({
          id: existing.id,
          input: { weightKg: n },
        });
      } else {
        await createLog.mutateAsync({
          date,
          weightKg: n,
          userPlanId: currentQ.data?.id,
        });
      }
      setWeight("");
    } catch (err) {
      toast.error(getErrorMessage(err, "ثبت وزن ناموفق بود"));
    }
  };

  return (
    <Card className="border-border bg-card/80 backdrop-blur-sm dark:bg-card/60">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10">
            <Scale className="size-4 text-primary" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base">ثبت وزن امروز</CardTitle>
            {existing?.weightKg != null ? (
              <p className="text-xs text-muted-foreground">
                آخرین ثبت: {Number(existing.weightKg).toLocaleString("fa-IR")}{" "}
                کیلو
              </p>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            type="number"
            step="0.1"
            min={30}
            max={300}
            inputMode="decimal"
            placeholder="مثلاً ۷۸.۵"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="h-11 flex-1 rounded-xl"
            disabled={saving}
          />
          <Button
            type="submit"
            disabled={saving || !weight.trim()}
            className="h-11 shrink-0 rounded-xl"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : "ثبت"}
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          بعد از ثبت، آمار و نمودار پیشرفت به‌روز می‌شود.
        </p>
      </CardContent>
    </Card>
  );
}
