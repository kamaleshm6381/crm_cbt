import type { Quotation } from "@/types";

export const mockQuotations: readonly Quotation[] = [
  {
    id: "qt-1",
    quoteNumber: "CBQ-2026-104",
    title: "Apex Precision Annual Enterprise License",
    customerName: "Apex Precision Mfg",
    leadId: "lead-2",
    ownerId: "emp-4",
    status: "sent",
    items: [
      {
        id: "item-1",
        description: "Enterprise CRM Seats (40 users)",
        quantity: 40,
        unitPrice: 1800,
      },
      {
        id: "item-2",
        description: "Field Territory Mapping Add-on",
        quantity: 1,
        unitPrice: 20000,
      },
    ],
    totalAmount: 92000,
    validUntil: "2026-11-30T23:59:59Z",
    issuedAt: "2026-11-04T10:00:00Z",
  },
  {
    id: "qt-2",
    quoteNumber: "CBQ-2026-105",
    title: "Harborline Freight Multi-Hub Rollout",
    customerName: "Harborline Freight",
    leadId: "lead-4",
    ownerId: "emp-3",
    status: "approved",
    items: [
      {
        id: "item-3",
        description: "Core CRM Platform (25 users)",
        quantity: 25,
        unitPrice: 1600,
      },
      {
        id: "item-4",
        description: "Dedicated Onboarding & Migration",
        quantity: 1,
        unitPrice: 24000,
      },
    ],
    totalAmount: 64000,
    validUntil: "2026-12-15T23:59:59Z",
    issuedAt: "2026-11-07T09:20:00Z",
  },
] as const;

