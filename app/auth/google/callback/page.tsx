"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  clearGoogleOAuthSession,
  consumeGoogleCallbackFromHash,
} from "@/lib/auth/google";
import {
  useLoginMutation,
  useRegisterMutation,
} from "@/features/auth/hooks/use-auth-mutations";

/**
 * Path: app/auth/google/callback/page.tsx
 * URL:  /auth/google/callback
 */
export default function GoogleAuthCallbackPage() {
  const router = useRouter();
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();
  const [message, setMessage] = useState("در حال تکمیل ورود با گوگل…");
  const started = useRef(false);

  useEffect(() => {
    // Guard against React Strict Mode double invocation
    if (started.current) return;
    started.current = true;

    let cancelled = false;

    const run = async () => {
      // Read hash IMMEDIATELY before any async gap
      const hash = window.location.hash || "";
      const result = consumeGoogleCallbackFromHash(hash);

      // Strip token from URL (after read)
      window.history.replaceState(null, "", window.location.pathname);

      if (!result.ok) {
        if (!cancelled) {
          toast.error(result.error);
          setMessage(result.error);
          clearGoogleOAuthSession();
          router.replace("/login");
        }
        return;
      }

      const { idToken, mode, returnTo } = result;
      const payload = { googleIdToken: idToken };

      try {
        if (mode === "register") {
          setMessage("در حال ثبت‌نام با گوگل…");
          await registerMutation.mutateAsync(payload);
        } else {
          setMessage("در حال ورود با گوگل…");
          await loginMutation.mutateAsync(payload);
        }
        clearGoogleOAuthSession();
      } catch (e) {
        if (cancelled) return;
        clearGoogleOAuthSession();
        const msg =
          e instanceof Error
            ? e.message
            : "سرور توکن گوگل را نپذیرفت (401). GOOGLE_CLIENT_ID بک‌اند را با فرانت یکسان کنید.";
        toast.error(msg);
        setMessage(msg);
        const fallback =
          mode === "register"
            ? returnTo.includes("register")
              ? returnTo
              : "/register"
            : returnTo.includes("login")
              ? returnTo
              : "/login";
        window.setTimeout(() => {
          if (!cancelled) router.replace(fallback);
        }, 1600);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      dir="rtl"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-center"
    >
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
