export type AdminCountry = {
  id: string;
  name: string;
  slug: string;
  flag: string | null;
  productCount: number;
};

export type AdminCountriesFilters = {
  page?: number;
  limit?: number;
  order?: "asc" | "desc";
  search?: string;
};

export type AdminCountriesResponse = {
  data: AdminCountry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    nextPage: number | null;
    prevPage: number | null;
  };
};

export type UpsertCountryInput = {
  name: string;
  slug: string;
  flag?: string | null;
};
