"use client";

import { create } from "zustand";
import type { LeadRecord } from "@/features/leads/types/lead.types";

interface ClientConversionState {
  readonly pendingConvertedLead: LeadRecord | null;
  readonly existingClientIdForContract: string | null;
  readonly openBillingSetup: (lead: LeadRecord) => void;
  readonly openNewContractSetup: (clientId: string) => void;
  readonly closeBillingSetup: () => void;
}

export const useClientConversionStore = create<ClientConversionState>()(
  (set) => ({
    pendingConvertedLead: null,
    existingClientIdForContract: null,
    openBillingSetup: (lead) =>
      set({ pendingConvertedLead: lead, existingClientIdForContract: null }),
    openNewContractSetup: (clientId) =>
      set({ existingClientIdForContract: clientId, pendingConvertedLead: null }),
    closeBillingSetup: () =>
      set({ pendingConvertedLead: null, existingClientIdForContract: null }),
  }),
);

export function triggerConvertedClientBillingSetup(lead: LeadRecord): void {
  useClientConversionStore.getState().openBillingSetup(lead);
}
