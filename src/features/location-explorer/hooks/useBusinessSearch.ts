"use client";

import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@/lib/query-client";
import type { LocationSearchFormValues } from "../schemas/location-search.schema";
import {
  BusinessDiscoveryError,
  searchBusinessesViaApi,
} from "../services/business-discovery.service";

export const locationExplorerKeys = createQueryKeys("location-explorer");

export const DEFAULT_LOCATION_SEARCH_VALUES: LocationSearchFormValues = {
  district: "",
  pincode: "",
  particularLocation: "",
  category: "Hotels & Restaurants",
  keyword: "",
};

export function useBusinessSearch() {
  const [submittedQuery, setSubmittedQuery] =
    useState<LocationSearchFormValues | null>(null);

  const searchQuery = useQuery({
    queryKey: [
      ...locationExplorerKeys.all,
      "search",
      submittedQuery,
    ] as const,
    queryFn: () => {
      if (!submittedQuery) {
        throw new Error("Search query is required.");
      }
      return searchBusinessesViaApi(submittedQuery);
    },
    enabled: submittedQuery !== null,
    retry: false,
    staleTime: 1000 * 60 * 3,
  });

  const executeSearch = useCallback((values: LocationSearchFormValues) => {
    setSubmittedQuery({ ...values });
  }, []);

  const clearSearch = useCallback(() => {
    setSubmittedQuery(null);
  }, []);

  const discoveryError =
    searchQuery.error instanceof BusinessDiscoveryError
      ? searchQuery.error
      : searchQuery.error instanceof Error
        ? new BusinessDiscoveryError({
            error: "PROVIDER_UNAVAILABLE",
            message: searchQuery.error.message,
          })
        : null;

  return {
    submittedQuery,
    businesses: searchQuery.data?.businesses ?? [],
    geocodedLocation: searchQuery.data?.geocodedLocation ?? null,
    queryText: searchQuery.data?.queryText ?? "",
    providerLabel: searchQuery.data?.providerLabel ?? null,
    hasSearched: submittedQuery !== null,
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    error: discoveryError,
    executeSearch,
    refetch: searchQuery.refetch,
    clearSearch,
  };
}
