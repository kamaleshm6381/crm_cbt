import type { Customer } from "@/types";

export const mockCustomers: readonly Customer[] = [
  {
    id: "cust-1",
    company: "Cascade Retail Group",
    primaryContact: "Rachel Torres",
    email: "rtorres@cascaderetail.com",
    phone: "+1-503-555-0149",
    status: "active",
    industry: "Retail & Distribution",
    annualContractValue: 118000,
    accountOwnerId: "emp-2",
    city: "Portland",
    onboardedAt: "2026-03-15T10:00:00Z",
  },
  {
    id: "cust-2",
    company: "BluePeak Energy",
    primaryContact: "Owen Brooks",
    email: "obrooks@bluepeakenergy.com",
    phone: "+1-713-555-0181",
    status: "onboarding",
    industry: "Clean Energy",
    annualContractValue: 86000,
    accountOwnerId: "emp-4",
    city: "Houston",
    onboardedAt: "2026-10-02T12:30:00Z",
  },
  {
    id: "cust-3",
    company: "MetroCore Financial",
    primaryContact: "Claire Bennett",
    email: "cbennett@metrocorefin.com",
    phone: "+1-646-555-0107",
    status: "at_risk",
    industry: "Financial Services",
    annualContractValue: 145000,
    accountOwnerId: "emp-1",
    city: "New York",
    onboardedAt: "2025-11-20T09:00:00Z",
  },
] as const;

