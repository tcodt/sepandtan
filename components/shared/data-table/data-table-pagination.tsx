"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import type { RowData, Table } from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { DataTableFeatures } from "./features";

type Props<TData extends RowData> = {
  table: Table<DataTableFeatures, TData>;
  total?: number;
  pageSizeOptions?: number[];
  isFetching?: boolean;
  className?: string;
};

export function DataTablePagination<TData extends RowData>({
  table,
  total,
  pageSizeOptions = [10, 20, 50],
  isFetching,
  className,
}: Props<TData>) {
  const { pageIndex, pageSize } = table.store.state.pagination;
  const pageCount = Math.max(1, table.getPageCount());
  const resolvedTotal =
    typeof total === "number" ? total : (table.getRowModel().rows.length ?? 0);

  return (
    <div
      dir="rtl"
      className={cn(
        "flex flex-col gap-3 border-t border-border/60 px-1 pt-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {resolvedTotal.toLocaleString("fa-IR")} مورد
        </span>
        {isFetching ? (
          <span className="text-[10px] text-muted-foreground/80">
            بروزرسانی…
          </span>
        ) : null}
        <div className="ms-auto flex items-center gap-1.5 sm:ms-2">
          <span className="hidden sm:inline">هر صفحه</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => table.setPageSize(Number(v))}
          >
            <SelectTrigger className="h-8 w-18 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent dir="rtl">
              {pageSizeOptions.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n.toLocaleString("fa-IR")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          onClick={() => table.firstPage()}
          disabled={!table.getCanPreviousPage()}
          aria-label="صفحه اول"
        >
          <ChevronsRight className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          aria-label="صفحه قبل"
        >
          <ChevronRight className="size-4" />
        </Button>
        <span className="min-w-20 text-center text-xs tabular-nums text-muted-foreground">
          {(pageIndex + 1).toLocaleString("fa-IR")} /{" "}
          {pageCount.toLocaleString("fa-IR")}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          aria-label="صفحه بعد"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          onClick={() => table.lastPage()}
          disabled={!table.getCanLastPage()}
          aria-label="صفحه آخر"
        >
          <ChevronsLeft className="size-4" />
        </Button>
      </div>
    </div>
  );
}
