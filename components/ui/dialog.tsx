"use client";

import * as React from "react";
import { XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className,
      )}
      {...props}
    />
  );
}

/**
 * DialogContent
 * ------------
 * Default behavior:
 *   - Mobile (< sm): bottom sheet, rounded top corners, slide-up animation,
 *     safe-area padding, optional drag handle.
 *   - Desktop (>= sm): centered modal, all corners rounded, zoom-in animation.
 *
 * Override per-dialog with `variant`:
 *   - "auto"  (default): the responsive behavior above
 *   - "modal": always centered modal, no sheet styling
 *   - "sheet": always bottom sheet, no centered layout
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  variant = "auto",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  variant?: "auto" | "modal" | "sheet";
}) {
  const isSheet = variant === "sheet";
  const isModal = variant === "modal";
  const isAuto = variant === "auto";

  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        dir="rtl"
        data-slot="dialog-content"
        data-variant={variant}
        className={cn(
          // base
          "bg-background fixed z-50 grid w-full gap-4 border p-6 shadow-lg outline-none duration-200",

          // ---- animation base (state-driven) ----
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",

          // ---- mobile: bottom sheet ----
          "inset-x-0 bottom-0 top-auto max-h-[90dvh] overflow-y-auto",
          "translate-x-0 translate-y-0",
          "rounded-t-2xl rounded-b-none border-x-0 border-b-0",
          "pb-[calc(1.5rem+env(safe-area-inset-bottom))]",
          "data-[state=open]:slide-in-from-bottom-full data-[state=closed]:slide-out-to-bottom-full",
          // hide the sheet styling on desktop
          "sm:inset-auto sm:top-[50%] sm:left-[50%] sm:bottom-auto",
          "sm:max-h-[calc(100dvh-2rem)] sm:max-w-lg sm:translate-x-[-50%] sm:translate-y-[-50%]",
          "sm:rounded-lg sm:border sm:p-6 sm:pb-6",

          // ---- desktop: centered modal animations ----
          // note: zoom classes only apply at sm+ via a wrapper trick below.
          // (Tailwind can't prefix arbitrary data-[] states cleanly, so we
          //  use a nested element to scope the desktop-only zoom.)
          isSheet && [
            // force sheet even on desktop
            "sm:inset-x-0 sm:bottom-0 sm:top-auto sm:left-0",
            "sm:max-w-none sm:translate-x-0 sm:translate-y-0",
            "sm:rounded-t-2xl sm:rounded-b-none sm:border-x-0 sm:border-b-0",
          ],
          isModal && [
            // force modal even on mobile
            "inset-auto top-[50%] left-[50%]",
            "max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)]",
            "translate-x-[-50%] translate-y-[-50%]",
            "rounded-lg border p-6 pb-6",
            "sm:max-w-lg",
          ],
          isAuto && "sm:max-w-lg",
          className,
        )}
        {...props}
      >
        {/* Drag handle — visual affordance on mobile only */}
        {!isModal ? (
          <div
            aria-hidden
            className="mx-auto -mt-1 mb-1 h-1.5 w-10 rounded-full bg-border sm:hidden"
          />
        ) : null}

        {children}

        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-start", className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        // keep buttons reachable above iOS home indicator inside sheets
        "pb-0",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
