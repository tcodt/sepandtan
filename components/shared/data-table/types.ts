import type {
  ColumnDef,
  ColumnVisibilityState,
  OnChangeFn,
  PaginationState,
  Row,
  RowData,
  RowSelectionState,
  SortingState,
  Table,
} from "@tanstack/react-table";

import type { DataTableFeatures } from "./features";

export type AppColumnDef<TData extends RowData> = ColumnDef<
  DataTableFeatures,
  TData,
  unknown
>;

export type DataTableProps<TData extends RowData> = {
  columns: AppColumnDef<TData>[];
  data: TData[];

  getRowId?: (row: TData, index: number) => string;

  isLoading?: boolean;
  isFetching?: boolean;

  emptyTitle?: string;
  emptyDescription?: string;

  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchDebounceMs?: number;

  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;

  /**
   * Server mode — you own page/pageSize/total (+ optional sorting).
   * Uses manualPagination / manualSorting.
   */
  server?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    sorting?: SortingState;
    onSortingChange?: OnChangeFn<SortingState>;
  };

  pageSizeOptions?: number[];
  initialPageSize?: number;

  enableRowSelection?: boolean;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;

  columnVisibility?: ColumnVisibilityState;
  onColumnVisibilityChange?: OnChangeFn<ColumnVisibilityState>;

  onRowClick?: (row: Row<DataTableFeatures, TData>) => void;

  density?: "comfortable" | "compact";
  className?: string;
  tableClassName?: string;
  hideToolbar?: boolean;
  hidePagination?: boolean;
};

export type {
  ColumnDef,
  ColumnVisibilityState,
  SortingState,
  RowSelectionState,
  PaginationState,
  OnChangeFn,
  Table,
  Row,
};
