export type MediaUseCase =
  | "ALL"
  | "AVATAR"
  | "PRODUCT"
  | "POST"
  | "ATTACHMENT"
  | "THUMBNAIL"
  | "WATERMARK"
  | "REPORTS"
  | "MAINS"
  | "REVIEW";

export type MediaType = "VIDEO" | "IMAGE" | "VOICE" | "FILE" | "OTHER" | string;

export type AdminMediaItem = {
  id: string;
  url: string;
  /** Absolute URL for preview */
  previewUrl: string;
  alt: string | null;
  useCase: string;
  type: MediaType;
  isMain: boolean;
  sortOrder: number;
  productId: string | null;
  createdAt: string;
};

export type AdminMediaFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  useCase?: MediaUseCase;
  isMain?: boolean;
  productId?: string;
  url?: string;
};

export type AdminMediaResponse = {
  data: AdminMediaItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};
