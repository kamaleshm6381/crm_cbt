import type { LeadRecord } from "@/features/leads/types/lead.types";
import type {
  BusinessDuplicateCheckResult,
  DuplicateLeadMatch,
} from "../types/location-explorer.types";

/**
 * Strips non-digits and reduces to trailing 10 digits for canonical
 * phone comparison across formatting differences (+91, spaces, hyphens).
 */
export function normalizePhone(phone?: string | null): string {
  if (!phone) {
    return "";
  }
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 0) {
    return "";
  }
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function checkLeadDuplicatesForBusiness(
  leads: readonly LeadRecord[],
  input: {
    readonly businessId?: string;
    readonly phone?: string;
  },
): BusinessDuplicateCheckResult {
  const normalizedInputPhone = normalizePhone(input.phone);
  const matches: DuplicateLeadMatch[] = [];

  for (const lead of leads) {
    const matchedBy: ("PROVIDER_BUSINESS_ID" | "NORMALIZED_PHONE")[] = [];

    if (
      input.businessId &&
      (lead.discoveredBusinessId === input.businessId ||
        lead.googlePlaceId === input.businessId)
    ) {
      matchedBy.push("PROVIDER_BUSINESS_ID");
    }

    const leadNorm = normalizePhone(lead.phone);
    const leadAltNorm = normalizePhone(lead.alternatePhone);

    const phoneMatched =
      normalizedInputPhone.length >= 10 &&
      (leadNorm === normalizedInputPhone ||
        leadAltNorm === normalizedInputPhone);

    if (phoneMatched) {
      matchedBy.push("NORMALIZED_PHONE");
    }

    if (matchedBy.length > 0) {
      matches.push({ lead, matchedBy });
    }
  }

  return {
    hasDuplicates: matches.length > 0,
    matches,
  };
}
