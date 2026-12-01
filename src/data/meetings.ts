import type { Meeting } from "@/types";

export const mockMeetings: readonly Meeting[] = [
  {
    id: "meet-1",
    title: "Technical Architecture Walkthrough",
    contactName: "Elena Rostova",
    company: "Northstar Logistics",
    organizerId: "emp-2",
    status: "scheduled",
    location: "Zoom Video Room",
    startsAt: "2026-11-12T17:00:00Z",
    endsAt: "2026-11-12T17:45:00Z",
  },
  {
    id: "meet-2",
    title: "On-site Plant Assessment",
    contactName: "Marcus Vance",
    company: "Apex Precision Mfg",
    organizerId: "emp-4",
    status: "scheduled",
    location: "Austin Tech Park, Bldg 4",
    startsAt: "2026-11-13T15:30:00Z",
    endsAt: "2026-11-13T17:00:00Z",
  },
  {
    id: "meet-3",
    title: "Quarterly Business Review",
    contactName: "Rachel Torres",
    company: "Cascade Retail Group",
    organizerId: "emp-2",
    status: "completed",
    location: "Google Meet",
    startsAt: "2026-11-05T18:00:00Z",
    endsAt: "2026-11-05T18:50:00Z",
  },
] as const;

