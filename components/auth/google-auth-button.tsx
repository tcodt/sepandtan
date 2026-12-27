"use client";

import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  getGoogleClientId,
  startGoogleRedirect,
  type GoogleAuthMode,
} from "@/lib/auth/google";

type Props = {
  mode: GoogleAuthMode;
  disabled?: boolean;
  className?: string;
};

function GoogleGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function GoogleAuthButton({ mode, disabled, className }: Props) {
  const [busy, setBusy] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const clientId = getGoogleClientId();
  const configured = Boolean(clientId);

  const label = mode === "login" ? "ورود با گوگل" : "ثبت‌نام با گوگل";

  const handleClick = () => {
    if (!configured) {
      toast.error(
        "گوگل فعال نیست: NEXT_PUBLIC_GOOGLE_CLIENT_ID را در .env.local بگذار و سرور را کامل متوقف و دوباره npm run dev کن.",
      );
      return;
    }

    const q = searchParams.toString();
    const returnTo = q ? `${pathname}?${q}` : pathname || `/${mode}`;

    setBusy(true);
    try {
      startGoogleRedirect({ mode, returnTo });
    } catch (e) {
      setBusy(false);
      const raw = e instanceof Error ? e.message : "";
      const safe =
        raw && !/https?:\/\/|localhost|client_id|\/auth\//i.test(raw)
          ? raw
          : "ورود با گوگل انجام نشد. لطفاً دوباره تلاش کنید.";
      toast.error(safe);
    }
  };

  if (!configured) {
    return (
      <div
        className={cn(
          "rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 px-3 py-3 text-center text-xs leading-relaxed text-muted-foreground",
          className,
        )}
      >
        <p className="font-medium text-foreground">ورود با گوگل فعال نیست</p>
        <p className="mt-1">
          در ریشهٔ پروژه فایل{" "}
          <code className="rounded bg-muted px-1">.env.local</code> بساز:
        </p>
        <pre
          className="mt-2 overflow-x-auto rounded-lg bg-muted p-2 text-start text-[11px]"
          dir="ltr"
        >
          {`NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com`}
        </pre>
        <p className="mt-2">
          بعد ترمینال را ببند و دوباره{" "}
          <code className="rounded bg-muted px-1">npm run dev</code> بزن.
        </p>
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      className={cn(
        "h-11 w-full gap-2 border-border bg-background text-sm font-medium",
        className,
      )}
      disabled={disabled || busy}
      onClick={handleClick}
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <GoogleGlyph className="size-4 shrink-0" />
      )}
      {busy ? "در حال انتقال به گوگل…" : label}
    </Button>
  );
}

export function AuthDivider({ label = "یا" }: { label?: string }) {
  return (
    <div className="relative my-1 flex items-center gap-3" role="separator">
      <div className="h-px flex-1 bg-border" />
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}
