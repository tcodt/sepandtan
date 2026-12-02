export type ReportStatus = "PENDING" | "RESOLVED" | "CLOSED";

export type ReportStatusFilter = "ALL" | ReportStatus;

export type AdminReport = {
  id: string;
  title: string;
  content: string;
  orderCode: string;
  nameSeller: string | null;
  status: ReportStatus;
  images: string[];
  userId: string | null;
  userName: string | null;
  createdAt: string;
  updatedAt: string | null;
};

export type AdminReportsFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  /** swagger: required — همیشه بفرست؛ پیش‌فرض ALL */
  status: ReportStatusFilter;
  search?: string;
};

export type AdminReportsPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  nextPage: number | null;
  prevPage: number | null;
};

export type AdminReportsResponse = {
  data: AdminReport[];
  pagination: AdminReportsPagination;
};

export type ReportStats = {
  total: number;
  pending: number;
  resolved: number;
  closed: number;
};

export type UpdateReportStatusInput = {
  status: ReportStatus;
};
