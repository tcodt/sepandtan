import type { ReactNode } from "react";

/**
 * Auth route group layout — minimal chrome.
 * Visual shell lives inside each page via AuthShell so login/register
 * can pass variant-specific branding copy.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
