"use client";

import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BusinessDiscoveryError,
  getBusinessDetailsViaApi,
} from "../services/business-discovery.service";
import type {
  DiscoveredBusinessDetails,
  DiscoveredBusinessSummary,
  EditableBusinessDetails,
} from "../types/location-explorer.types";
import { locationExplorerKeys } from "./useBusinessSearch";

export function useBusinessDetails(
  selectedBusiness: DiscoveredBusinessSummary | null,
) {
  const [editedMap, setEditedMap] = useState<
    Readonly<Record<string, EditableBusinessDetails>>
  >({});

  const selectedBusinessId = selectedBusiness?.businessId ?? null;

  const detailsQuery = useQuery({
    queryKey: [
      ...locationExplorerKeys.all,
      "details",
      selectedBusinessId,
    ] as const,
    queryFn: () => {
      if (!selectedBusinessId) {
        throw new Error("Business ID is required.");
      }
      return getBusinessDetailsViaApi(selectedBusinessId);
    },
    enabled: Boolean(selectedBusinessId),
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  const saveEditedDetails = useCallback(
    (businessId: string, edited: EditableBusinessDetails) => {
      setEditedMap((prev) => ({ ...prev, [businessId]: edited }));
    },
    [],
  );

  const rawDetails: DiscoveredBusinessDetails | null =
    detailsQuery.data?.business ?? null;

  const resolvedDetails: DiscoveredBusinessDetails | null = rawDetails
    ? {
        ...rawDetails,
        category: selectedBusiness?.category ?? rawDetails.category,
      }
    : null;

  const editedOverride = selectedBusinessId
    ? editedMap[selectedBusinessId]
    : undefined;

  const effectiveDetails: DiscoveredBusinessDetails | null = resolvedDetails
    ? editedOverride
      ? {
          ...resolvedDetails,
          businessName: editedOverride.businessName,
          phone: editedOverride.phone || undefined,
          email: editedOverride.email || undefined,
          category: editedOverride.category,
          formattedAddress: editedOverride.formattedAddress,
          websiteUri: editedOverride.websiteUri || undefined,
          city: editedOverride.city || undefined,
          district: editedOverride.district || undefined,
          area: editedOverride.area || undefined,
          pincode: editedOverride.pincode || undefined,
          state: editedOverride.state || undefined,
        }
      : resolvedDetails
    : null;

  const discoveryError =
    detailsQuery.error instanceof BusinessDiscoveryError
      ? detailsQuery.error
      : detailsQuery.error instanceof Error
        ? new BusinessDiscoveryError({
            error: "PROVIDER_UNAVAILABLE",
            message: detailsQuery.error.message,
          })
        : null;

  return {
    businessDetails: effectiveDetails,
    editedMap,
    hasLocalEdits: Boolean(editedOverride),
    isLoading: detailsQuery.isLoading,
    isFetching: detailsQuery.isFetching,
    error: discoveryError,
    refetch: detailsQuery.refetch,
    saveEditedDetails,
  };
}

