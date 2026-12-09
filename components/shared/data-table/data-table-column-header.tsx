"use client";

import type { Column, RowData } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DataTableFeatures } from "./features";

type Props<TData extends RowData> = {
  column: Column<DataTableFeatures, TData, unknown>;
  title: string;
  className?: string;
};

export function DataTableColumnHeader<TData extends RowData>({
  column,
  title,
  className,
}: Props<TData>) {
  if (!column.getCanSort()) {
    return (
      <span className={cn("text-xs font-medium", className)}>{title}</span>
    );
  }

  const sorted = column.getIsSorted();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn(
        "-ms-2 h-8 gap-1 px-2 text-xs font-medium data-[state=open]:bg-accent",
        className,
      )}
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      <span>{title}</span>
      {sorted === "asc" ? (
        <ArrowUp className="size-3.5 opacity-70" aria-hidden />
      ) : sorted === "desc" ? (
        <ArrowDown className="size-3.5 opacity-70" aria-hidden />
      ) : (
        <ChevronsUpDown className="size-3.5 opacity-40" aria-hidden />
      )}
    </Button>
  );
}
