"use client";

import { useMemo } from "react";
import {
  flexRender,
  RowData,
  useTable,
  type SortingState,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { dataTableFeatures } from "./features";
import type { DataTableProps } from "./types";
import { DataTableToolbar } from "./data-table-toolbar";
import { DataTablePagination } from "./data-table-pagination";

function LoadingRows({
  cols,
  rows,
  compact,
}: {
  cols: number;
  rows: number;
  compact?: boolean;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <TableRow key={r} className="hover:bg-transparent">
          {Array.from({ length: cols }).map((_, c) => (
            <TableCell key={c} className={cn(compact ? "py-2" : "py-3")}>
              <Skeleton className="h-4 w-full max-w-48" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  isLoading,
  isFetching,
  emptyTitle = "موردی یافت نشد",
  emptyDescription,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  searchDebounceMs,
  toolbarLeft,
  toolbarRight,
  server,
  pageSizeOptions = [10, 20, 50],
  initialPageSize = 20,
  enableRowSelection,
  rowSelection,
  onRowSelectionChange,
  columnVisibility,
  onColumnVisibilityChange,
  onRowClick,
  density = "comfortable",
  className,
  tableClassName,
  hideToolbar,
  hidePagination,
}: DataTableProps<TData>) {
  const isServer = Boolean(server);
  const compact = density === "compact";
  const sorting: SortingState = server?.sorting ?? [];

  const table = useTable(
    {
      features: dataTableFeatures,
      data,
      columns,
      getRowId,
      enableRowSelection,
      manualPagination: isServer,
      manualSorting: isServer && Boolean(server?.onSortingChange),
      rowCount: isServer ? (server?.total ?? 0) : undefined,
      state: {
        ...(isServer
          ? {
              pagination: {
                pageIndex: Math.max(0, (server?.page ?? 1) - 1),
                pageSize: server?.pageSize ?? initialPageSize,
              },
              sorting,
            }
          : {}),
        ...(rowSelection !== undefined ? { rowSelection } : {}),
        ...(columnVisibility !== undefined ? { columnVisibility } : {}),
      },
      onRowSelectionChange,
      onColumnVisibilityChange,
      onPaginationChange: isServer
        ? (updater) => {
            const prev = {
              pageIndex: Math.max(0, (server?.page ?? 1) - 1),
              pageSize: server?.pageSize ?? initialPageSize,
            };
            const next =
              typeof updater === "function" ? updater(prev) : updater;
            if (next.pageSize !== prev.pageSize) {
              server?.onPageSizeChange?.(next.pageSize);
            }
            if (next.pageIndex !== prev.pageIndex) {
              server?.onPageChange(next.pageIndex + 1);
            }
          }
        : undefined,
      onSortingChange: server?.onSortingChange,
      initialState: isServer
        ? undefined
        : {
            pagination: { pageIndex: 0, pageSize: initialPageSize },
          },
    },
    (state) => state,
  );

  const colCount = useMemo(() => {
    return table.getVisibleLeafColumns().length || columns.length || 1;
  }, [table, columns.length]);

  const rows = table.getRowModel().rows;
  const showToolbar =
    !hideToolbar && (onSearchChange || toolbarLeft || toolbarRight);

  return (
    <div dir="rtl" className={cn("space-y-3", className)}>
      {showToolbar ? (
        <DataTableToolbar
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          debounceMs={searchDebounceMs}
          left={toolbarLeft}
          right={toolbarRight}
        />
      ) : null}

      <div
        className={cn(
          "overflow-hidden rounded-xl border border-border/70 bg-card",
          isFetching && !isLoading && "opacity-90",
        )}
      >
        <Table className={tableClassName}>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="hover:bg-transparent">
                {hg.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      "bg-muted/30 text-start text-xs whitespace-nowrap",
                      compact ? "h-9 px-2" : "h-10 px-3",
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <LoadingRows cols={colCount} rows={6} compact={compact} />
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={colCount}
                  className="h-32 text-center align-middle"
                >
                  <div className="mx-auto max-w-sm space-y-1 py-4">
                    <p className="text-sm font-medium">{emptyTitle}</p>
                    {emptyDescription ? (
                      <p className="text-xs text-muted-foreground">
                        {emptyDescription}
                      </p>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  className={cn(
                    onRowClick && "cursor-pointer",
                    "border-border/50",
                  )}
                  onClick={() => onRowClick?.(row)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "text-start align-middle",
                        compact ? "px-2 py-2 text-xs" : "px-3 py-2.5 text-sm",
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {!hidePagination && !isLoading ? (
        <DataTablePagination
          table={table}
          total={server?.total}
          pageSizeOptions={pageSizeOptions}
          isFetching={isFetching}
        />
      ) : null}
    </div>
  );
}
