import type { LeadRecord } from "@/features/leads/types/lead.types";

export const BUSINESS_CATEGORIES = [
  "Hotels & Restaurants",
  "Supermarkets",
  "Textile Shops",
  "Medical Shops",
  "Hospitals",
  "Schools & Colleges",
  "Automobile Shops",
  "Beauty Parlours",
  "Electronics Shops",
  "Other Businesses",
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export const SAVE_AS_LEAD_SERVICES = [
  "Billing Software",
  "CRM Software",
  "Website Development",
  "Custom Software",
  "Mobile Application",
  "Digital Marketing",
  "Other",
] as const;

export type SaveAsLeadService = (typeof SAVE_AS_LEAD_SERVICES)[number];

export type BusinessDiscoveryProvider =
  | "openstreetmap_overpass"
  | "geoapify_places";

export interface BusinessCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export interface GeocodedLocationCenter {
  readonly displayName: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly city?: string;
  readonly district?: string;
  readonly area?: string;
  readonly pincode?: string;
  readonly state?: string;
}

export interface DiscoveredBusinessSummary {
  readonly businessId: string;
  readonly provider: BusinessDiscoveryProvider;
  readonly providerLabel: string;
  readonly businessName: string;
  readonly category: string;
  readonly formattedAddress: string;
  readonly location: BusinessCoordinates;
  readonly phone?: string;
  readonly secondaryPhone?: string;
  readonly email?: string;
  readonly websiteUri?: string;
  readonly rating?: number;
  readonly userRatingCount?: number;
  readonly openingHoursText?: string;
  readonly osmUrl?: string;
  readonly city?: string;
  readonly district?: string;
  readonly area?: string;
  readonly pincode?: string;
  readonly state?: string;
}

export interface DiscoveredBusinessDetails extends DiscoveredBusinessSummary {
  readonly rawCategoryTag?: string;
  readonly openingHoursLines?: readonly string[];
  readonly operator?: string;
}

export interface EditableBusinessDetails {
  readonly businessId: string;
  readonly businessName: string;
  readonly phone: string;
  readonly email: string;
  readonly category: BusinessCategory;
  readonly formattedAddress: string;
  readonly websiteUri: string;
  readonly city: string;
  readonly district: string;
  readonly area: string;
  readonly pincode: string;
  readonly state: string;
}

export interface BusinessSearchResponse {
  readonly businesses: readonly DiscoveredBusinessSummary[];
  readonly geocodedLocation: GeocodedLocationCenter;
  readonly queryText: string;
  readonly provider: BusinessDiscoveryProvider;
  readonly providerLabel: string;
}

export interface BusinessDetailsResponse {
  readonly business: DiscoveredBusinessDetails;
  readonly provider: BusinessDiscoveryProvider;
  readonly providerLabel: string;
}

export type DiscoveryApiErrorCode =
  | "INVALID_REQUEST"
  | "LOCATION_NOT_FOUND"
  | "PROVIDER_RATE_LIMITED"
  | "PROVIDER_UNAVAILABLE"
  | "NOT_FOUND";

export interface DiscoveryApiErrorResponse {
  readonly error: DiscoveryApiErrorCode;
  readonly message: string;
}

export interface DuplicateLeadMatch {
  readonly lead: LeadRecord;
  readonly matchedBy: readonly ("PROVIDER_BUSINESS_ID" | "NORMALIZED_PHONE")[];
}

export interface BusinessDuplicateCheckResult {
  readonly hasDuplicates: boolean;
  readonly matches: readonly DuplicateLeadMatch[];
}
