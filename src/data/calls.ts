import type { CallLog } from "@/types";

export const mockCalls: readonly CallLog[] = [
  {
    id: "call-1",
    subject: "Discovery & Fleet Scope Review",
    contactName: "Elena Rostova",
    leadId: "lead-1",
    ownerId: "emp-2",
    outcome: "connected",
    durationSeconds: 1140,
    notes: "Confirmed 14 regional warehouses and Q1 rollout timeline.",
    calledAt: "2026-11-08T14:00:00Z",
  },
  {
    id: "call-2",
    subject: "Quotation Follow-up",
    contactName: "Marcus Vance",
    leadId: "lead-2",
    ownerId: "emp-4",
    outcome: "callback_requested",
    durationSeconds: 420,
    notes: "CFO reviewing revised volume pricing tiers.",
    calledAt: "2026-11-09T10:30:00Z",
  },
  {
    id: "call-3",
    subject: "Renewal Health Check",
    contactName: "Claire Bennett",
    customerId: "cust-3",
    ownerId: "emp-1",
    outcome: "voicemail",
    durationSeconds: 75,
    notes: "Left voicemail with updated onboarding support plan.",
    calledAt: "2026-11-09T16:15:00Z",
  },
] as const;

