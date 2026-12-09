"use client";

import { useEffect, useId, useState } from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "./use-debounced-value";

type Props = {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  debounceMs?: number;
  left?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
};

export function DataTableToolbar({
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "جستجو…",
  debounceMs = 350,
  left,
  right,
  className,
}: Props) {
  const id = useId();
  const [local, setLocal] = useState(searchValue);
  const debounced = useDebouncedValue(local, debounceMs);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocal(searchValue);
  }, [searchValue]);

  useEffect(() => {
    if (!onSearchChange) return;
    if (debounced === searchValue) return;
    onSearchChange(debounced);
  }, [debounced, onSearchChange, searchValue]);

  return (
    <div
      dir="rtl"
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
        {onSearchChange ? (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor={id} className="sr-only">
              جستجو
            </label>
            <Input
              id={id}
              value={local}
              onChange={(e) => setLocal(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 ps-9 pe-9"
            />
            {local ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute inset-e-1 top-1/2 size-7 -translate-y-1/2"
                onClick={() => {
                  setLocal("");
                  onSearchChange("");
                }}
                aria-label="پاک کردن جستجو"
              >
                <X className="size-3.5" />
              </Button>
            ) : null}
          </div>
        ) : null}
        {left ? (
          <div className="flex flex-wrap items-center gap-1.5">{left}</div>
        ) : null}
      </div>
      {right ? (
        <div className="flex flex-wrap items-center gap-2">{right}</div>
      ) : null}
    </div>
  );
}
