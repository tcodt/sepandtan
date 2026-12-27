"use client";

import type { ReactNode } from "react";

import { useMediaQuery } from "@/hooks/use-media-query";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * Transparent / near-invisible scrollbar for sheet body.
 * Firefox: scrollbar-width + color. WebKit: thin transparent track.
 */
export const adminSheetScrollClassName = cn(
  "min-h-0 flex-1 overflow-y-auto overscroll-contain",
  "scrollbar-thin scrollbar-transparent",
  "[scrollbar-width:thin]",
  "[scrollbar-color:transparent_transparent]",
  "[&::-webkit-scrollbar]:w-1.5",
  "[&::-webkit-scrollbar]:h-1.5",
  "[&::-webkit-scrollbar-track]:bg-transparent",
  "[&::-webkit-scrollbar-thumb]:rounded-full",
  "[&::-webkit-scrollbar-thumb]:bg-transparent",
  "hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/25",
  "active:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/35",
);

/**
 * Admin form / detail panel (SepandTan rule).
 * - Desktop: opens from the **right**
 * - Mobile: opens from the **bottom**
 * - RTL by default
 * - Body scroll with transparent scrollbar
 * - Confirm actions still use AlertDialog (not this sheet)
 */
export function AdminResponsiveSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  contentClassName,
  bodyClassName,
  desktopWidthClassName = "sm:max-w-lg",
  showCloseButton = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  contentClassName?: string;
  bodyClassName?: string;
  /** Desktop max-width classes, default sm:max-w-lg */
  desktopWidthClassName?: string;
  showCloseButton?: boolean;
}) {
  const isMobile = useMediaQuery("(max-width: 767px)");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        dir="rtl"
        showCloseButton={showCloseButton}
        className={cn(
          "flex flex-col gap-0 overflow-hidden p-4",
          isMobile
            ? "max-h-[92dvh] rounded-t-2xl"
            : cn("h-full w-full", desktopWidthClassName),
          contentClassName,
          className,
        )}
      >
        {isMobile ? (
          <div
            className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/25"
            aria-hidden
          />
        ) : null}

        <SheetHeader
          className={cn(
            "shrink-0 space-y-1 border-b border-border/60 text-right",
            isMobile ? "px-4 pb-3 pt-2" : "px-5 py-4",
          )}
        >
          <SheetTitle className="text-start text-base sm:text-lg">
            {title}
          </SheetTitle>
          {description ? (
            <SheetDescription className="text-start text-xs leading-relaxed">
              {description}
            </SheetDescription>
          ) : null}
        </SheetHeader>

        <div
          className={cn(
            adminSheetScrollClassName,
            isMobile ? "px-4 py-3" : "px-5 py-4",
            bodyClassName,
          )}
        >
          {children}
        </div>

        {footer ? (
          <SheetFooter
            className={cn(
              "shrink-0 gap-2 border-t border-border/60 sm:flex-row sm:justify-start",
              isMobile
                ? "px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
                : "px-5 py-4",
            )}
          >
            {footer}
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

export function useAdminSheetIsMobile() {
  return useMediaQuery("(max-width: 767px)");
}
