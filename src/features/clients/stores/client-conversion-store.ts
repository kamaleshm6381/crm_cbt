"use client";

import { create } from "zustand";
import type { LeadRecord } from "@/features/leads/types/lead.types";

interface ClientConversionState {
  readonly pendingConvertedLead: LeadRecord | null;
  readonly openBillingSetup: (lead: LeadRecord) => void;
  readonly closeBillingSetup: () => void;
}

export const useClientConversionStore = create<ClientConversionState>()(
  (set) => ({
    pendingConvertedLead: null,
    openBillingSetup: (lead) => set({ pendingConvertedLead: lead }),
    closeBillingSetup: () => set({ pendingConvertedLead: null }),
  }),
);

export function triggerConvertedClientBillingSetup(lead: LeadRecord): void {
  useClientConversionStore.getState().openBillingSetup(lead);
}
