export type AttributeCategory = {
  id: string;
  name: string;
};

export type AttributeDefinition = {
  id: string;
  key: string;
  label: string;
  category: AttributeCategory[];
};

/** AttributeDefinitionDto */
export type AttributeDefinitionInput = {
  key: string;
  label: string;
  categoryIds?: string[];
};

export type AttributeDefinitionFilters = {
  /** query: categoryId (array) */
  categoryIds?: string[];
  search?: string;
  /** noDetail=true → بدون جزئیات category */
  noDetail?: boolean;
};
