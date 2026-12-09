import { createColumnHelper, RowData } from "@tanstack/react-table";

import { dataTableFeatures, type DataTableFeatures } from "./features";

/** Typed column helper bound to shared DataTable features (v9). */
export function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>();
}

void dataTableFeatures;
