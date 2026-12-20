"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatPriceInput, parsePrice, priceToWordsFa } from "@/lib/price";

export interface PriceInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type"
> {
  /** Numeric value (in Toman). Use with react-hook-form Controller. */
  value?: number | null;
  /** Called with the parsed numeric value (0 when empty). */
  onChange?: (value: number) => void;
  /** Show the "in words" helper text under the input. Default: true */
  showWords?: boolean;
  /** Optional suffix label. Default: "تومان" */
  suffix?: string;
}

/**
 * Global Persian-friendly price input.
 * - Accepts Persian or Latin digits
 * - Live thousand separators
 * - Shows the amount in Persian words so users grasp the magnitude
 * - Returns a clean number to the parent
 */
export const PriceInput = React.forwardRef<HTMLInputElement, PriceInputProps>(
  function PriceInput(
    { value, onChange, showWords = true, className, id, ...props },
    ref,
  ) {
    const [display, setDisplay] = React.useState(() =>
      value ? formatPriceInput(value) : "",
    );

    // Sync when parent value changes externally (e.g. form reset)
    React.useEffect(() => {
      const next = value ? formatPriceInput(value) : "";
      setDisplay((prev) => (parsePrice(prev) === (value ?? 0) ? prev : next));
    }, [value]);

    const numeric = parsePrice(display);
    const words = showWords && numeric > 0 ? priceToWordsFa(numeric) : "";

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      // Allow only digits (Persian or Latin) and separators
      const raw = e.target.value;
      const cleaned = raw.replace(/[^\d۰-۹٠-٩,٬\s]/g, "");
      const n = parsePrice(cleaned);
      setDisplay(n ? formatPriceInput(n) : "");
      onChange?.(n);
    };

    return (
      <div className="space-y-1.5">
        <div className="relative">
          <Input
            ref={ref}
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            dir="ltr"
            className={cn(
              "h-11 rounded-xl pe-16 text-left tabular-nums",
              className,
            )}
            value={display}
            onChange={handleChange}
            {...props}
          />
        </div>
        {words ? (
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {words}
          </p>
        ) : null}
      </div>
    );
  },
);
