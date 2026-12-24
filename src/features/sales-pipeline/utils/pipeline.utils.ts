import { initialEmployeeRecords } from "@/data/employees";
import { mockQuotations } from "@/data/quotations";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import {
  computeFollowUpStatus,
  getCurrentLocalDateTimeClock,
  type LocalDateTimeClock,
} from "@/features/follow-ups/utils/follow-up.utils";
import type {
  LeadCallRecord,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
} from "@/features/leads/types/lead.types";
import { formatLeadLocation } from "@/features/leads/utils/lead-helpers";
import { escapeCsvCell } from "@/lib/csv";
import { formatCurrency, formatDate } from "@/lib/formatters";
import {
  SALES_PIPELINE_STAGES,
  type EmployeePipelinePerformanceRow,
  type OpportunityProposalRecord,
  type PipelineAnalyticsDateFilter,
  type PipelineEnrichedOpportunity,
  type PipelineFilterState,
  type PipelineMonthlyConversionPoint,
  type PipelineOpportunityOverride,
  type PipelineOverviewStats,
  type PipelineRevenueTrendPoint,
  type PipelineStageConfig,
  type PipelineStageDistributionPoint,
  type PipelineStageTransitionEvent,
  type PipelineValueSummary,
  type PipelineWorkspaceStore,
  type SalesPipelineStage,
  type StageTransitionValidationResult,
} from "../types/pipeline.types";

export const PIPELINE_STAGE_CONFIG: Record<
  SalesPipelineStage,
  PipelineStageConfig
> = {
  NEW_LEAD: {
    id: "NEW_LEAD",
    label: "New Lead",
    columnTitle: "NEW LEAD",
    tone: "info",
    colorHex: "#0284C7",
    accentClass: "border-t-sky-500",
    description: "Unworked inbound or Location Explorer lead awaiting contact.",
    defaultProbability: 10,
    isTerminal: false,
    order: 1,
  },
  CONTACTED: {
    id: "CONTACTED",
    label: "Contacted",
    columnTitle: "CONTACTED",
    tone: "default",
    colorHex: "#2563EB",
    accentClass: "border-t-blue-600",
    description: "Initial call or outreach completed; qualifying requirements.",
    defaultProbability: 20,
    isTerminal: false,
    order: 2,
  },
  INTERESTED: {
    id: "INTERESTED",
    label: "Interested",
    columnTitle: "INTERESTED",
    tone: "default",
    colorHex: "#4F46E5",
    accentClass: "border-t-indigo-600",
    description: "Prospect expressed clear product fit and buying intent.",
    defaultProbability: 35,
    isTerminal: false,
    order: 3,
  },
  FOLLOW_UP: {
    id: "FOLLOW_UP",
    label: "Follow-up",
    columnTitle: "FOLLOW-UP",
    tone: "warning",
    colorHex: "#D97706",
    accentClass: "border-t-amber-500",
    description: "Scheduled callback or decision-maker check-in pending.",
    defaultProbability: 45,
    isTerminal: false,
    order: 4,
  },
  MEETING_SCHEDULED: {
    id: "MEETING_SCHEDULED",
    label: "Meeting Scheduled",
    columnTitle: "MEETING SCHEDULED",
    tone: "info",
    colorHex: "#0D9488",
    accentClass: "border-t-teal-600",
    description: "Live product demo or discovery meeting confirmed.",
    defaultProbability: 60,
    isTerminal: false,
    order: 5,
  },
  PROPOSAL_SENT: {
    id: "PROPOSAL_SENT",
    label: "Proposal Sent",
    columnTitle: "PROPOSAL SENT",
    tone: "warning",
    colorHex: "#7C3AED",
    accentClass: "border-t-violet-600",
    description: "Commercial quotation shared and under buyer evaluation.",
    defaultProbability: 75,
    isTerminal: false,
    order: 6,
  },
  NEGOTIATION: {
    id: "NEGOTIATION",
    label: "Negotiation",
    columnTitle: "NEGOTIATION",
    tone: "warning",
    colorHex: "#EA580C",
    accentClass: "border-t-orange-600",
    description: "Final pricing, rollout scope, or payment terms in review.",
    defaultProbability: 85,
    isTerminal: false,
    order: 7,
  },
  CONVERTED: {
    id: "CONVERTED",
    label: "Converted",
    columnTitle: "CONVERTED",
    tone: "success",
    colorHex: "#16A34A",
    accentClass: "border-t-emerald-600",
    description: "Closed-won customer agreement; terminal stage.",
    defaultProbability: 100,
    isTerminal: true,
    order: 8,
  },
  LOST: {
    id: "LOST",
    label: "Lost",
    columnTitle: "LOST",
    tone: "danger",
    colorHex: "#DC2626",
    accentClass: "border-t-red-600",
    description: "Disqualified or lost opportunity; terminal stage.",
    defaultProbability: 0,
    isTerminal: true,
    order: 9,
  },
};

export const ALLOWED_STAGE_TRANSITIONS: Record<
  SalesPipelineStage,
  readonly SalesPipelineStage[]
> = {
  NEW_LEAD: ["CONTACTED", "INTERESTED", "FOLLOW_UP", "LOST"],
  CONTACTED: ["INTERESTED", "FOLLOW_UP", "MEETING_SCHEDULED", "LOST"],
  INTERESTED: [
    "FOLLOW_UP",
    "MEETING_SCHEDULED",
    "PROPOSAL_SENT",
    "LOST",
  ],
  FOLLOW_UP: [
    "CONTACTED",
    "INTERESTED",
    "MEETING_SCHEDULED",
    "PROPOSAL_SENT",
    "NEGOTIATION",
    "LOST",
  ],
  MEETING_SCHEDULED: [
    "FOLLOW_UP",
    "PROPOSAL_SENT",
    "NEGOTIATION",
    "CONVERTED",
    "LOST",
  ],
  PROPOSAL_SENT: [
    "FOLLOW_UP",
    "MEETING_SCHEDULED",
    "NEGOTIATION",
    "CONVERTED",
    "LOST",
  ],
  NEGOTIATION: ["PROPOSAL_SENT", "FOLLOW_UP", "CONVERTED", "LOST"],
  CONVERTED: [],
  LOST: [],
};

export const REOPEN_STAGE_TRANSITIONS: Record<
  "CONVERTED" | "LOST",
  readonly SalesPipelineStage[]
> = {
  CONVERTED: ["NEGOTIATION", "PROPOSAL_SENT", "FOLLOW_UP"],
  LOST: ["NEW_LEAD", "CONTACTED", "INTERESTED", "FOLLOW_UP"],
};

export function isTerminalStage(stage: SalesPipelineStage): boolean {
  return stage === "CONVERTED" || stage === "LOST";
}

export function getAllowedNextStages(
  stage: SalesPipelineStage,
  allowAdminReopen = false,
): readonly SalesPipelineStage[] {
  if (stage === "CONVERTED" || stage === "LOST") {
    return allowAdminReopen ? REOPEN_STAGE_TRANSITIONS[stage] : [];
  }
  return ALLOWED_STAGE_TRANSITIONS[stage];
}

export function validateStageTransition(
  fromStage: SalesPipelineStage,
  toStage: SalesPipelineStage,
  options?: {
    readonly allowAdminReopen?: boolean;
    readonly reasonNote?: string;
  },
): StageTransitionValidationResult {
  if (fromStage === toStage) {
    return {
      valid: false,
      requiresConfirmation: false,
      isReopen: false,
      canReopen: false,
      reason: `Opportunity is already in ${PIPELINE_STAGE_CONFIG[fromStage].label}.`,
    };
  }

  if (fromStage === "CONVERTED" || fromStage === "LOST") {
    const reopenTargets = REOPEN_STAGE_TRANSITIONS[fromStage];
    const canReopen = reopenTargets.includes(toStage);

    if (!canReopen) {
      const targetNames = reopenTargets
        .map((s) => PIPELINE_STAGE_CONFIG[s].label)
        .join(", ");
      return {
        valid: false,
        requiresConfirmation: false,
        isReopen: true,
        canReopen: false,
        reason: `Reopening from ${PIPELINE_STAGE_CONFIG[fromStage].label} can only return to: ${targetNames}.`,
      };
    }

    if (!options?.allowAdminReopen) {
      return {
        valid: false,
        requiresConfirmation: true,
        isReopen: true,
        canReopen: true,
        reason: `${PIPELINE_STAGE_CONFIG[fromStage].label} is a terminal stage. Authorized admin reopen confirmation is required.`,
      };
    }

    if (options.reasonNote !== undefined && options.reasonNote.trim().length < 5) {
      return {
        valid: false,
        requiresConfirmation: true,
        isReopen: true,
        canReopen: true,
        reason:
          "Please provide a brief reason (at least 5 characters) when reopening a terminal opportunity.",
      };
    }

    return {
      valid: true,
      requiresConfirmation: true,
      isReopen: true,
      canReopen: true,
      reason: null,
    };
  }

  const allowedTargets = ALLOWED_STAGE_TRANSITIONS[fromStage];
  if (!allowedTargets.includes(toStage)) {
    const validLabels = allowedTargets
      .map((s) => PIPELINE_STAGE_CONFIG[s].label)
      .join(", ");
    return {
      valid: false,
      requiresConfirmation: false,
      isReopen: false,
      canReopen: false,
      reason: `Cannot move directly from ${PIPELINE_STAGE_CONFIG[fromStage].label} to ${PIPELINE_STAGE_CONFIG[toStage].label}. Valid next stages: ${validLabels}.`,
    };
  }

  const requiresConfirmation =
    toStage === "CONVERTED" ||
    toStage === "LOST" ||
    toStage === "NEGOTIATION";

  return {
    valid: true,
    requiresConfirmation,
    isReopen: false,
    canReopen: false,
    reason: null,
  };
}

export function formatInrCurrency(amount: number): string {
  return formatCurrency(Math.round(amount), "INR", "en-IN");
}

export function computeWeightedPipelineValue(
  dealValueInr: number,
  probabilityPct: number,
): number {
  const safeValue = Math.max(0, Number.isFinite(dealValueInr) ? dealValueInr : 0);
  const safeProb = Math.min(
    100,
    Math.max(0, Number.isFinite(probabilityPct) ? probabilityPct : 0),
  );
  return Math.round((safeValue * safeProb) / 100);
}

export function formatOpportunityId(leadId: string): string {
  const digits = leadId.replace(/\D+/g, "");
  return digits ? `OPP-${digits}` : `OPP-${leadId}`;
}

interface SeedOpportunityPreset {
  readonly stageOverride?: SalesPipelineStage;
  readonly dealValueInr: number;
  readonly probabilityPct?: number;
  readonly expectedClosingDate: string;
  readonly contactEmail?: string;
}

const SEED_OPPORTUNITY_PRESETS: Readonly<Record<string, SeedOpportunityPreset>> = {
  "LD-1001": {
    stageOverride: "PROPOSAL_SENT",
    dealValueInr: 240000,
    probabilityPct: 75,
    expectedClosingDate: "2026-11-24",
    contactEmail: "raghavendra@srilakshmitextiles.in",
  },
  "LD-1002": {
    stageOverride: "NEGOTIATION",
    dealValueInr: 360000,
    probabilityPct: 85,
    expectedClosingDate: "2026-11-19",
    contactEmail: "vikram.k@kaveriprecision.in",
  },
  "LD-1003": {
    stageOverride: "INTERESTED",
    dealValueInr: 145000,
    probabilityPct: 35,
    expectedClosingDate: "2026-11-28",
    contactEmail: "ananya@malabarspices.in",
  },
  "LD-1004": {
    stageOverride: "FOLLOW_UP",
    dealValueInr: 190000,
    probabilityPct: 45,
    expectedClosingDate: "2026-11-25",
    contactEmail: "suresh@deccanagro.in",
  },
  "LD-1005": {
    stageOverride: "CONTACTED",
    dealValueInr: 115000,
    probabilityPct: 25,
    expectedClosingDate: "2026-12-03",
    contactEmail: "ops@lotusclinics.example.in",
  },
  "LD-1006": {
    stageOverride: "MEETING_SCHEDULED",
    dealValueInr: 285000,
    probabilityPct: 60,
    expectedClosingDate: "2026-11-22",
    contactEmail: "procurement@sahyadrilogistics.in",
  },
  "LD-1007": {
    dealValueInr: 175000,
    expectedClosingDate: "2026-11-18",
    contactEmail: "finance@annapurnafoods.in",
  },
  "LD-1008": {
    dealValueInr: 220000,
    expectedClosingDate: "2026-11-15",
    contactEmail: "director@apexedutech.in",
  },
  "LD-1009": {
    dealValueInr: 85000,
    expectedClosingDate: "2026-11-10",
  },
  "LD-1010": {
    dealValueInr: 410000,
    expectedClosingDate: "2026-11-06",
    contactEmail: "kavita.iyer@indusmedtech.example.in",
  },
  "LD-1011": {
    dealValueInr: 130000,
    expectedClosingDate: "2026-11-12",
    contactEmail: "milind.joshi@puneauto.example.in",
  },
  "LD-1012": {
    stageOverride: "FOLLOW_UP",
    dealValueInr: 165000,
    probabilityPct: 50,
    expectedClosingDate: "2026-11-27",
    contactEmail: "joseph@kochimarine.example.in",
  },
  "LD-1013": {
    dealValueInr: 155000,
    expectedClosingDate: "2026-12-06",
    contactEmail: "senthil@kovaicotton.example.in",
  },
  "LD-1014": {
    dealValueInr: 95000,
    expectedClosingDate: "2026-12-08",
  },
};

export function deriveStageFromLeadStatus(
  lead: LeadRecord,
  callsForLead: readonly LeadCallRecord[],
): SalesPipelineStage {
  switch (lead.status) {
    case "CONVERTED":
      return "CONVERTED";
    case "CONVERSION_REQUESTED":
    case "NEGOTIATION_IN_PROGRESS":
      return "NEGOTIATION";
    case "PROPOSAL_REQUIRED":
      return "PROPOSAL_SENT";
    case "LOST":
    case "LOST_REQUESTED":
    case "NOT_INTERESTED":
    case "IN_FUTURE":
    case "WRONG_NUMBER":
      return "LOST";
    case "MEETING_SCHEDULED":
    case "MEETING_REQUESTED":
      return "MEETING_SCHEDULED";
    case "FOLLOW_UP":
    case "FOLLOW_UP_REQUIRED":
      return "FOLLOW_UP";
    case "INTERESTED":
      return "INTERESTED";
    case "CONTACTED":
    case "IN_PROGRESS":
      return "CONTACTED";
    case "ASSIGNED":
    case "NEW":
      return callsForLead.length > 0 ? "CONTACTED" : "NEW_LEAD";
  }
}

export function buildDefaultDealValueForLead(lead: LeadRecord): number {
  switch (lead.priority) {
    case "Urgent":
      return 275000;
    case "High":
      return 185000;
    case "Medium":
      return 120000;
    case "Low":
      return 75000;
  }
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const base = isoDate.slice(0, 10);
  const parsed = new Date(`${base}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return "2026-11-26";
  }
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function createDefaultOpportunityOverride(
  lead: LeadRecord,
  callsForLead: readonly LeadCallRecord[],
): PipelineOpportunityOverride {
  const preset = SEED_OPPORTUNITY_PRESETS[lead.id];
  const derivedStage = deriveStageFromLeadStatus(lead, callsForLead);
  const stage =
    lead.status === "CONVERTED" ||
    lead.status === "NOT_INTERESTED" ||
    lead.status === "WRONG_NUMBER"
      ? derivedStage
      : (preset?.stageOverride ?? derivedStage);

  const probabilityPct =
    stage === "CONVERTED"
      ? 100
      : stage === "LOST"
        ? 0
        : (preset?.probabilityPct ??
          PIPELINE_STAGE_CONFIG[stage].defaultProbability);

  return {
    leadId: lead.id,
    opportunityId: formatOpportunityId(lead.id),
    stage,
    dealValueInr: preset?.dealValueInr ?? buildDefaultDealValueForLead(lead),
    currency: "INR",
    probabilityPct,
    expectedClosingDate:
      preset?.expectedClosingDate ??
      addDaysToIsoDate(lead.createdAt, 21),
    contactEmail: preset?.contactEmail,
    lastStageUpdatedAt: lead.updatedAt,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
}

export function getInitialPipelineWorkspaceData(): PipelineWorkspaceStore {
  const bridgedProposals: OpportunityProposalRecord[] = mockQuotations.map(
    (quote, index) => {
      const targetLeadId = index === 0 ? "LD-1002" : "LD-1001";
      return {
        id: `PROP-Q-${index + 1}`,
        quoteNumber: quote.quoteNumber,
        leadId: targetLeadId,
        title: quote.title,
        amountInr: index === 0 ? 360000 : 240000,
        status: quote.status === "approved" ? "Approved" : "Sent",
        validUntil: quote.validUntil.slice(0, 10),
        createdAt: quote.issuedAt,
        sentByName:
          initialEmployeeRecords.find((e) => e.id === quote.ownerId)?.name ??
          "Aarav Mehta",
      };
    },
  );

  const initialProposals: readonly OpportunityProposalRecord[] = [
    ...bridgedProposals,
    {
      id: "PROP-103",
      quoteNumber: "CBQ-2026-109",
      leadId: "LD-1010",
      title: "Indus MedTech 12-Clinic CRM Enterprise Agreement",
      amountInr: 410000,
      status: "Approved",
      validUntil: "2026-11-30",
      createdAt: "2026-11-04T15:30:00Z",
      sentByName: "Meera Nair",
    },
    {
      id: "PROP-104",
      quoteNumber: "CBQ-2026-112",
      leadId: "LD-1006",
      title: "Multi-Depot Fleet Dispatch & Quotation Module",
      amountInr: 285000,
      status: "Draft",
      validUntil: "2026-12-05",
      createdAt: "2026-11-10T11:15:00Z",
      sentByName: "Rohan Verma",
    },
  ];

  const initialHistory: readonly PipelineStageTransitionEvent[] = [
    {
      id: "PST-101",
      leadId: "LD-1001",
      fromStage: "FOLLOW_UP",
      toStage: "PROPOSAL_SENT",
      changedAt: "2026-11-10T14:25:00Z",
      changedBy: "Meera Nair",
      note: "Shared multi-branch quotation CBQ-2026-105 after call review.",
    },
    {
      id: "PST-102",
      leadId: "LD-1002",
      fromStage: "PROPOSAL_SENT",
      toStage: "NEGOTIATION",
      changedAt: "2026-11-10T18:10:00Z",
      changedBy: "Karthik Subramanian",
      note: "Field demo approved; finalizing 18-seat annual volume pricing.",
    },
    {
      id: "PST-103",
      leadId: "LD-1010",
      fromStage: "NEGOTIATION",
      toStage: "CONVERTED",
      changedAt: "2026-11-06T13:50:00Z",
      changedBy: "Meera Nair",
      note: "Signed annual contract for 12 clinics.",
    },
  ];

  return {
    overrides: {},
    stageHistory: initialHistory,
    proposals: initialProposals,
  };
}

export function enrichPipelineOpportunities(input: {
  readonly leads: readonly LeadRecord[];
  readonly employees: readonly EmployeeRecord[];
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly workspace: PipelineWorkspaceStore;
  readonly clock?: LocalDateTimeClock;
}): readonly PipelineEnrichedOpportunity[] {
  const clock = input.clock ?? getCurrentLocalDateTimeClock();
  const employeeMap = new Map(input.employees.map((e) => [e.id, e]));

  const callsByLead = new Map<string, LeadCallRecord[]>();
  for (const call of input.calls) {
    const existing = callsByLead.get(call.leadId);
    if (existing) {
      existing.push(call);
    } else {
      callsByLead.set(call.leadId, [call]);
    }
  }

  const followUpsByLead = new Map<string, LeadFollowUpRecord[]>();
  for (const fu of input.followUps) {
    const existing = followUpsByLead.get(fu.leadId);
    if (existing) {
      existing.push(fu);
    } else {
      followUpsByLead.set(fu.leadId, [fu]);
    }
  }

  const meetingsByLead = new Map<string, LeadMeetingRecord[]>();
  for (const mtg of input.meetings) {
    const existing = meetingsByLead.get(mtg.leadId);
    if (existing) {
      existing.push(mtg);
    } else {
      meetingsByLead.set(mtg.leadId, [mtg]);
    }
  }

  const proposalsByLead = new Map<string, OpportunityProposalRecord[]>();
  for (const proposal of input.workspace.proposals) {
    const existing = proposalsByLead.get(proposal.leadId);
    if (existing) {
      existing.push(proposal);
    } else {
      proposalsByLead.set(proposal.leadId, [proposal]);
    }
  }

  const historyByLead = new Map<string, PipelineStageTransitionEvent[]>();
  for (const evt of input.workspace.stageHistory) {
    const existing = historyByLead.get(evt.leadId);
    if (existing) {
      existing.push(evt);
    } else {
      historyByLead.set(evt.leadId, [evt]);
    }
  }

  return input.leads
    .map((lead) => {
      const leadCalls = [...(callsByLead.get(lead.id) ?? [])].sort((a, b) =>
        b.calledAt.localeCompare(a.calledAt),
      );
      const leadFollowUps = [...(followUpsByLead.get(lead.id) ?? [])].sort(
        (a, b) =>
          `${b.followUpDate}T${b.followUpTime}`.localeCompare(
            `${a.followUpDate}T${a.followUpTime}`,
          ),
      );
      const leadMeetings = [...(meetingsByLead.get(lead.id) ?? [])].sort(
        (a, b) =>
          `${b.meetingDate}T${b.meetingTime}`.localeCompare(
            `${a.meetingDate}T${a.meetingTime}`,
          ),
      );

      const override =
        input.workspace.overrides[lead.id] ??
        createDefaultOpportunityOverride(lead, leadCalls);

      const pendingFollowUps = leadFollowUps
        .filter((fu) => fu.status === "PENDING")
        .sort((a, b) =>
          `${a.followUpDate}T${a.followUpTime}`.localeCompare(
            `${b.followUpDate}T${b.followUpTime}`,
          ),
      );
      const nextFollowUp = pendingFollowUps[0] ?? null;

      const scheduledMeetings = leadMeetings
        .filter((m) => m.status === "SCHEDULED")
        .sort((a, b) =>
          `${a.meetingDate}T${a.meetingTime}`.localeCompare(
            `${b.meetingDate}T${b.meetingTime}`,
          ),
      );
      const nextMeeting = scheduledMeetings[0] ?? null;

      const assignedEmployee = lead.assignedEmployeeId
        ? (employeeMap.get(lead.assignedEmployeeId) ?? null)
        : null;

      const weightedValueInr = computeWeightedPipelineValue(
        override.dealValueInr,
        override.probabilityPct,
      );

      const stageHistory = [...(historyByLead.get(lead.id) ?? [])].sort(
        (a, b) => b.changedAt.localeCompare(a.changedAt),
      );
      const proposals = [...(proposalsByLead.get(lead.id) ?? [])].sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt),
      );

      return {
        opportunityId: override.opportunityId,
        leadId: lead.id,
        lead,
        customerName: lead.contactPerson,
        companyName: lead.businessName,
        phoneNumber: lead.phone,
        email: override.contactEmail ?? null,
        locationLabel: formatLeadLocation(lead),
        assignedEmployee,
        assignedEmployeeName: assignedEmployee?.name ?? "Unassigned",
        leadSource: lead.source,
        priority: lead.priority,
        salesStage: override.stage,
        callOutcomeStatus: lead.status,
        dealValueInr: override.dealValueInr,
        currency: "INR" as const,
        probabilityPct: override.probabilityPct,
        weightedValueInr,
        expectedClosingDate: override.expectedClosingDate,
        closingNote: override.closingNote,
        lastContactAt: leadCalls[0]?.calledAt ?? lead.latestCallAt ?? null,
        nextFollowUpAt: nextFollowUp
          ? `${nextFollowUp.followUpDate}T${nextFollowUp.followUpTime}:00`
          : (lead.nextFollowUpAt ?? null),
        nextFollowUpStatus: nextFollowUp
          ? computeFollowUpStatus(nextFollowUp, clock)
          : null,
        nextFollowUpId: nextFollowUp?.id ?? null,
        nextMeetingAt: nextMeeting
          ? `${nextMeeting.meetingDate}T${nextMeeting.meetingTime}:00`
          : (lead.nextMeetingAt ?? null),
        calls: leadCalls,
        followUps: leadFollowUps,
        meetings: leadMeetings,
        proposals,
        stageHistory,
        lastStageUpdatedAt: override.lastStageUpdatedAt,
        createdAt: override.createdAt,
        updatedAt:
          override.updatedAt > lead.updatedAt
            ? override.updatedAt
            : lead.updatedAt,
      };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function filterPipelineOpportunities(
  opportunities: readonly PipelineEnrichedOpportunity[],
  filters: PipelineFilterState,
): readonly PipelineEnrichedOpportunity[] {
  const query = filters.search.trim().toLowerCase();

  return opportunities.filter((item) => {
    if (query) {
      const searchable = [
        item.leadId,
        item.opportunityId,
        item.customerName,
        item.companyName,
        item.phoneNumber,
        item.assignedEmployeeName,
        item.locationLabel,
      ]
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(query)) {
        return false;
      }
    }

    if (
      filters.employeeId &&
      item.lead.assignedEmployeeId !== filters.employeeId
    ) {
      return false;
    }

    if (
      filters.sources.length > 0 &&
      !filters.sources.includes(item.leadSource)
    ) {
      return false;
    }

    if (
      filters.priorities.length > 0 &&
      !filters.priorities.includes(item.priority)
    ) {
      return false;
    }

    if (
      filters.stages.length > 0 &&
      !filters.stages.includes(item.salesStage)
    ) {
      return false;
    }

    const activityDate = (
      item.lastContactAt ?? item.createdAt
    ).slice(0, 10);

    if (filters.dateFrom && activityDate < filters.dateFrom) {
      return false;
    }

    if (filters.dateTo && activityDate > filters.dateTo) {
      return false;
    }

    return true;
  });
}

export function computePipelineOverviewStats(
  opportunities: readonly PipelineEnrichedOpportunity[],
): PipelineOverviewStats {
  let activeOpportunities = 0;
  let meetingsScheduled = 0;
  let upcomingMeetingsCount = 0;
  let convertedLeads = 0;
  let lostOpportunities = 0;
  let potentialRevenueInr = 0;
  let weightedPotentialRevenueInr = 0;

  for (const item of opportunities) {
    if (item.meetings.some((m) => m.status === "SCHEDULED")) {
      upcomingMeetingsCount += 1;
    }

    if (item.salesStage === "CONVERTED") {
      convertedLeads += 1;
      continue;
    }

    if (item.salesStage === "LOST") {
      lostOpportunities += 1;
      continue;
    }

    activeOpportunities += 1;
    potentialRevenueInr += item.dealValueInr;
    weightedPotentialRevenueInr += item.weightedValueInr;

    if (item.salesStage === "MEETING_SCHEDULED") {
      meetingsScheduled += 1;
    }
  }

  return {
    totalPipelineLeads: opportunities.length,
    activeOpportunities,
    meetingsScheduled,
    upcomingMeetingsCount,
    convertedLeads,
    lostOpportunities,
    potentialRevenueInr,
    weightedPotentialRevenueInr,
  };
}

export function computePipelineValueSummary(
  opportunities: readonly PipelineEnrichedOpportunity[],
): PipelineValueSummary {
  let totalPipelineValueInr = 0;
  let weightedPipelineValueInr = 0;
  let convertedRevenueInr = 0;
  let lostOpportunityValueInr = 0;
  let convertedCount = 0;
  let lostCount = 0;
  let openAndWonCount = 0;

  for (const item of opportunities) {
    if (item.salesStage === "CONVERTED") {
      convertedRevenueInr += item.dealValueInr;
      convertedCount += 1;
      openAndWonCount += 1;
    } else if (item.salesStage === "LOST") {
      lostOpportunityValueInr += item.dealValueInr;
      lostCount += 1;
    } else {
      totalPipelineValueInr += item.dealValueInr;
      weightedPipelineValueInr += item.weightedValueInr;
      openAndWonCount += 1;
    }
  }

  const closedTotal = convertedCount + lostCount;
  const winRatePct =
    closedTotal > 0 ? Math.round((convertedCount / closedTotal) * 100) : 0;

  const averageDealSizeInr =
    openAndWonCount > 0
      ? Math.round((totalPipelineValueInr + convertedRevenueInr) / openAndWonCount)
      : 0;

  return {
    totalPipelineValueInr,
    weightedPipelineValueInr,
    convertedRevenueInr,
    lostOpportunityValueInr,
    averageDealSizeInr,
    winRatePct,
  };
}

export function resolvePipelineAnalyticsRange(
  dateFilter: PipelineAnalyticsDateFilter,
  referenceDateStr: string,
): { readonly fromDate: string; readonly toDate: string } {
  if (dateFilter.preset === "custom") {
    return {
      fromDate: dateFilter.customFrom || referenceDateStr,
      toDate: dateFilter.customTo || referenceDateStr,
    };
  }

  const ref = new Date(`${referenceDateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(ref.getTime())) {
    return { fromDate: "2026-10-01", toDate: "2026-11-30" };
  }

  if (dateFilter.preset === "this_week") {
    const day = ref.getUTCDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const start = new Date(ref);
    start.setUTCDate(start.getUTCDate() + diffToMon);
    return {
      fromDate: start.toISOString().slice(0, 10),
      toDate: referenceDateStr.slice(0, 10),
    };
  }

  if (dateFilter.preset === "this_month") {
    const start = `${referenceDateStr.slice(0, 7)}-01`;
    return { fromDate: start, toDate: referenceDateStr.slice(0, 10) };
  }

  if (dateFilter.preset === "last_month") {
    const startLast = new Date(
      Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() - 1, 1),
    );
    const endLast = new Date(
      Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 0),
    );
    return {
      fromDate: startLast.toISOString().slice(0, 10),
      toDate: endLast.toISOString().slice(0, 10),
    };
  }

  const quarterMonth = Math.floor(ref.getUTCMonth() / 3) * 3;
  const quarterStart = new Date(
    Date.UTC(ref.getUTCFullYear(), quarterMonth, 1),
  );
  return {
    fromDate: quarterStart.toISOString().slice(0, 10),
    toDate: referenceDateStr.slice(0, 10),
  };
}

export function filterOpportunitiesByAnalyticsRange(
  opportunities: readonly PipelineEnrichedOpportunity[],
  range: { readonly fromDate: string; readonly toDate: string },
): readonly PipelineEnrichedOpportunity[] {
  return opportunities.filter((item) => {
    const dateKey = item.updatedAt.slice(0, 10);
    return dateKey >= range.fromDate && dateKey <= range.toDate;
  });
}

export function computeStageDistribution(
  opportunities: readonly PipelineEnrichedOpportunity[],
): readonly PipelineStageDistributionPoint[] {
  return SALES_PIPELINE_STAGES.map((stage) => {
    const cfg = PIPELINE_STAGE_CONFIG[stage];
    const items = opportunities.filter((item) => item.salesStage === stage);
    const dealValueInr = items.reduce((sum, i) => sum + i.dealValueInr, 0);
    const weightedValueInr = items.reduce(
      (sum, i) => sum + i.weightedValueInr,
      0,
    );

    return {
      stage,
      label: cfg.label,
      count: items.length,
      dealValueInr,
      weightedValueInr,
      colorHex: cfg.colorHex,
    };
  });
}

export function computeMonthlyConversionTrend(
  opportunities: readonly PipelineEnrichedOpportunity[],
): readonly PipelineMonthlyConversionPoint[] {
  const buckets = new Map<
    string,
    { total: number; converted: number; lost: number }
  >();

  for (const item of opportunities) {
    const monthKey = item.createdAt.slice(0, 7);
    const current = buckets.get(monthKey) ?? {
      total: 0,
      converted: 0,
      lost: 0,
    };
    current.total += 1;
    if (item.salesStage === "CONVERTED") {
      current.converted += 1;
    } else if (item.salesStage === "LOST") {
      current.lost += 1;
    }
    buckets.set(monthKey, current);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, stats]) => ({
      monthKey,
      monthLabel: formatDate(`${monthKey}-01`, "MMM yyyy"),
      totalCreated: stats.total,
      convertedCount: stats.converted,
      lostCount: stats.lost,
      conversionRatePct:
        stats.total > 0
          ? Math.round((stats.converted / stats.total) * 100)
          : 0,
    }));
}

export function computeEmployeePipelinePerformance(
  opportunities: readonly PipelineEnrichedOpportunity[],
  employees: readonly EmployeeRecord[],
): readonly EmployeePipelinePerformanceRow[] {
  return employees
    .map((employee) => {
      const assigned = opportunities.filter(
        (item) => item.lead.assignedEmployeeId === employee.id,
      );
      let activeOpportunities = 0;
      let convertedLeads = 0;
      let lostLeads = 0;
      let totalPipelineValueInr = 0;
      let weightedValueInr = 0;
      let convertedRevenueInr = 0;

      for (const item of assigned) {
        if (item.salesStage === "CONVERTED") {
          convertedLeads += 1;
          convertedRevenueInr += item.dealValueInr;
        } else if (item.salesStage === "LOST") {
          lostLeads += 1;
        } else {
          activeOpportunities += 1;
          totalPipelineValueInr += item.dealValueInr;
          weightedValueInr += item.weightedValueInr;
        }
      }

      const totalLeads = assigned.length;
      return {
        employeeId: employee.id,
        employeeName: employee.name,
        designation: employee.designation,
        totalLeads,
        activeOpportunities,
        convertedLeads,
        lostLeads,
        conversionRatePct:
          totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0,
        totalPipelineValueInr,
        weightedValueInr,
        convertedRevenueInr,
      };
    })
    .filter((row) => row.totalLeads > 0)
    .sort((a, b) => b.totalPipelineValueInr - a.totalPipelineValueInr);
}

export function computeRevenueTrend(
  opportunities: readonly PipelineEnrichedOpportunity[],
): readonly PipelineRevenueTrendPoint[] {
  const buckets = new Map<
    string,
    { potential: number; weighted: number; converted: number }
  >();

  for (const item of opportunities) {
    const periodKey = item.expectedClosingDate.slice(0, 7);
    const current = buckets.get(periodKey) ?? {
      potential: 0,
      weighted: 0,
      converted: 0,
    };

    if (item.salesStage === "CONVERTED") {
      current.converted += item.dealValueInr;
    } else if (item.salesStage !== "LOST") {
      current.potential += item.dealValueInr;
      current.weighted += item.weightedValueInr;
    }

    buckets.set(periodKey, current);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periodKey, vals]) => ({
      periodKey,
      label: formatDate(`${periodKey}-01`, "MMM yyyy"),
      potentialValueInr: vals.potential,
      weightedValueInr: vals.weighted,
      convertedRevenueInr: vals.converted,
    }));
}

export function buildPipelineCsvContent(
  rows: readonly PipelineEnrichedOpportunity[],
): string {
  const headers = [
    "Lead ID",
    "Opportunity ID",
    "Customer Name",
    "Company Name",
    "Phone Number",
    "Employee",
    "Sales Stage",
    "Call Outcome Status",
    "Estimated Deal Value (INR)",
    "Probability (%)",
    "Weighted Value (INR)",
    "Expected Closing Date",
    "Lead Source",
    "Priority",
    "Last Contact",
    "Next Follow-up",
  ];

  const lines = rows.map((row) =>
    [
      row.leadId,
      row.opportunityId,
      row.customerName,
      row.companyName,
      row.phoneNumber,
      row.assignedEmployeeName,
      PIPELINE_STAGE_CONFIG[row.salesStage].label,
      row.callOutcomeStatus,
      String(row.dealValueInr),
      String(row.probabilityPct),
      String(row.weightedValueInr),
      row.expectedClosingDate,
      row.leadSource,
      row.priority,
      row.lastContactAt ? formatDate(row.lastContactAt, "yyyy-MM-dd HH:mm") : "None",
      row.nextFollowUpAt
        ? formatDate(row.nextFollowUpAt, "yyyy-MM-dd HH:mm")
        : "None",
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return [headers.map(escapeCsvCell).join(","), ...lines].join("\n");
}