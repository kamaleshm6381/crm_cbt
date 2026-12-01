import type { FollowUp } from "@/types";

export const mockFollowUps: readonly FollowUp[] = [
  {
    id: "fu-1",
    title: "Send updated SLA addendum",
    contactName: "David Patel",
    leadId: "lead-4",
    assignedToId: "emp-3",
    status: "pending",
    priority: "high",
    dueAt: "2026-11-11T15:00:00Z",
    notes: "Include 99.95% uptime guarantee clause.",
  },
  {
    id: "fu-2",
    title: "Confirm pilot kickoff attendees",
    contactName: "Owen Brooks",
    customerId: "cust-2",
    assignedToId: "emp-4",
    status: "overdue",
    priority: "urgent",
    dueAt: "2026-11-09T17:00:00Z",
  },
  {
    id: "fu-3",
    title: "Share case study deck",
    contactName: "Hannah Kim",
    leadId: "lead-3",
    assignedToId: "emp-1",
    status: "completed",
    priority: "medium",
    dueAt: "2026-11-08T12:00:00Z",
  },
] as const;

