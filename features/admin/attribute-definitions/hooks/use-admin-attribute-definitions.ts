"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createAttributeDefinition,
  deleteAttributeDefinition,
  fetchAttributeDefinitions,
  updateAttributeDefinition,
} from "../api";
import type {
  AttributeDefinitionFilters,
  AttributeDefinitionInput,
} from "../types";
import { getErrorMessage } from "@/lib/api/client";

export const attributeDefinitionKeys = {
  all: ["admin", "attribute-definitions"] as const,
  list: (filters: AttributeDefinitionFilters) =>
    [...attributeDefinitionKeys.all, "list", filters] as const,
};

export function useAttributeDefinitions(
  filters: AttributeDefinitionFilters = {},
) {
  return useQuery({
    queryKey: attributeDefinitionKeys.list(filters),
    queryFn: () => fetchAttributeDefinitions(filters),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
}

export function useCreateAttributeDefinition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AttributeDefinitionInput) =>
      createAttributeDefinition(input),
    onSuccess: async () => {
      toast.success("تعریف ویژگی ایجاد شد");
      await qc.invalidateQueries({ queryKey: attributeDefinitionKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "ایجاد تعریف ویژگی ناموفق بود"));
    },
  });
}

export function useUpdateAttributeDefinition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: AttributeDefinitionInput;
    }) => updateAttributeDefinition(id, input),
    onSuccess: async () => {
      toast.success("تعریف ویژگی به‌روزرسانی شد");
      await qc.invalidateQueries({ queryKey: attributeDefinitionKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "به‌روزرسانی ناموفق بود"));
    },
  });
}

export function useDeleteAttributeDefinition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAttributeDefinition(id),
    onSuccess: async () => {
      toast.success("تعریف ویژگی حذف شد");
      await qc.invalidateQueries({ queryKey: attributeDefinitionKeys.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "حذف ناموفق بود"));
    },
  });
}
