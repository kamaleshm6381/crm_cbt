import type { LocationSearchFormValues } from "../schemas/location-search.schema";
import type {
  BusinessDetailsResponse,
  BusinessSearchResponse,
  DiscoveryApiErrorCode,
  DiscoveryApiErrorResponse,
} from "../types/location-explorer.types";

export class BusinessDiscoveryError extends Error {
  readonly code: DiscoveryApiErrorCode;

  constructor(payload: DiscoveryApiErrorResponse) {
    super(payload.message);
    this.name = "BusinessDiscoveryError";
    this.code = payload.error;
  }
}

export async function searchBusinessesViaApi(
  values: LocationSearchFormValues,
): Promise<BusinessSearchResponse> {
  const response = await fetch("/api/location-explorer/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(values),
  });

  if (!response.ok) {
    const errorPayload = (await response
      .json()
      .catch(() => null)) as DiscoveryApiErrorResponse | null;

    throw new BusinessDiscoveryError(
      errorPayload ?? {
        error: "PROVIDER_UNAVAILABLE",
        message: `Business search request failed with status ${response.status}.`,
      },
    );
  }

  return (await response.json()) as BusinessSearchResponse;
}

export async function getBusinessDetailsViaApi(
  businessId: string,
): Promise<BusinessDetailsResponse> {
  const params = new URLSearchParams({ businessId });
  const response = await fetch(
    `/api/location-explorer/details?${params.toString()}`,
    { method: "GET" },
  );

  if (!response.ok) {
    const errorPayload = (await response
      .json()
      .catch(() => null)) as DiscoveryApiErrorResponse | null;

    throw new BusinessDiscoveryError(
      errorPayload ?? {
        error: "PROVIDER_UNAVAILABLE",
        message: `Business details request failed with status ${response.status}.`,
      },
    );
  }

  return (await response.json()) as BusinessDetailsResponse;
}
