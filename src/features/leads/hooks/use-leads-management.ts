"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { initialEmployeeRecords } from "@/data/employees";
import { triggerConvertedClientBillingSetup } from "@/features/clients/stores/client-conversion-store";
import {
  leadManagementCallActivities,
  leadManagementEmployees,
  leadManagementFollowUps,
  leadManagementLeads,
  leadManagementMeetings,
  leadManagementTimelineEvents,
} from "@/data/leads";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import { toLeadEmployee } from "@/features/employees/utils/employee.utils";
import { createQueryKeys } from "@/lib/query-client";
import {
  EMPLOYEES_WORKSPACE_KEY,
  LEADS_WORKSPACE_KEY as LEADS_STORE_KEY,
} from "@/lib/workspace-keys";
import { notifyCrm } from "@/stores/notification-store";
import type {
  CallActivityFormValues,
  ChangeStatusFormValues,
  FollowUpFormValues,
  LeadManagementFormValues,
  MeetingFormValues,
} from "../schemas/lead.schema";
import type {
  FollowUpPriority,
  LeadCallRecord,
  LeadFilterState,
  LeadFollowUpRecord,
  LeadManagementStoreData,
  LeadMeetingRecord,
  LeadRecord,
  LeadTimelineEvent,
} from "../types/lead.types";
import {
  formatLeadLocation,
  getEmployeeById,
  getNextLeadId,
  getNextRecordId,
  getUpcomingFollowUpIso,
  getUpcomingMeetingIso,
  matchesLeadDatePreset,
} from "../utils/lead-helpers";

export const leadsKeys = createQueryKeys("leads");
export const LEADS_LOCAL_STORAGE_KEY = "code_baza_crm_leads_workspace_v1";

const emptySubscribe = () => () => { };

function getInitialStoreData(): LeadManagementStoreData {
  return {
    leads: leadManagementLeads,
    employees: leadManagementEmployees,
    calls: leadManagementCallActivities,
    followUps: leadManagementFollowUps,
    meetings: leadManagementMeetings,
    timeline: leadManagementTimelineEvents,
  };
}

function isValidStoreData(value: unknown): value is LeadManagementStoreData {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Partial<LeadManagementStoreData>;
  return (
    Array.isArray(candidate.leads) &&
    Array.isArray(candidate.employees) &&
    Array.isArray(candidate.calls) &&
    Array.isArray(candidate.followUps) &&
    Array.isArray(candidate.meetings) &&
    Array.isArray(candidate.timeline)
  );
}

function readStoredLeadsData(): LeadManagementStoreData | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(LEADS_LOCAL_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return isValidStoreData(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredLeadsData(data: LeadManagementStoreData): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(LEADS_LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / private mode errors gracefully
  }
}

export const DEFAULT_LEAD_FILTERS: LeadFilterState = {
  search: "",
  statuses: [],
  sources: [],
  employeeIds: [],
  locations: [],
  datePreset: "all",
};

export interface UseLeadsManagementOptions {
  readonly initialFilters?: Partial<LeadFilterState>;
}

export function useLeadsManagement(options?: UseLeadsManagementOptions) {
  const queryClient = useQueryClient();
  const initialFilters = options?.initialFilters;
  const baseFilters = useMemo(
    () => ({
      ...DEFAULT_LEAD_FILTERS,
      ...initialFilters,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [filters, setFilters] = useState<LeadFilterState>(baseFilters);

  const referenceDate = useSyncExternalStore(
    emptySubscribe,
    () => new Date().toISOString().slice(0, 10),
    () => "2026-11-11",
  );

  const { data = getInitialStoreData() } = useQuery({
    queryKey: LEADS_STORE_KEY,
    queryFn: () => {
      const cached =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY);
      if (cached) {
        return cached;
      }
      const stored = readStoredLeadsData();
      if (stored) {
        return stored;
      }
      const initial = getInitialStoreData();
      writeStoredLeadsData(initial);
      return initial;
    },
    staleTime: Infinity,
  });

  useEffect(() => {
    const stored = readStoredLeadsData();
    if (stored) {
      const cached =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY);
      if (!cached) {
        queryClient.setQueryData<LeadManagementStoreData>(
          LEADS_STORE_KEY,
          stored,
        );
      }
    } else {
      const current =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      writeStoredLeadsData(current);
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== LEADS_LOCAL_STORAGE_KEY || !event.newValue) {
        return;
      }
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (isValidStoreData(parsed)) {
          queryClient.setQueryData<LeadManagementStoreData>(
            LEADS_STORE_KEY,
            parsed,
          );
        }
      } catch {
        // Ignore malformed external storage payloads
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [queryClient]);

  const { data: employeeRecords = initialEmployeeRecords } = useQuery({
    queryKey: EMPLOYEES_WORKSPACE_KEY,
    queryFn: () =>
      queryClient.getQueryData<readonly EmployeeRecord[]>(
        EMPLOYEES_WORKSPACE_KEY,
      ) ?? initialEmployeeRecords,
    staleTime: Infinity,
  });

  const liveEmployees = useMemo(
    () => employeeRecords.map(toLeadEmployee),
    [employeeRecords],
  );

  const getCurrentEmployees = useCallback(
    () =>
      (
        queryClient.getQueryData<readonly EmployeeRecord[]>(
          EMPLOYEES_WORKSPACE_KEY,
        ) ?? initialEmployeeRecords
      ).map(toLeadEmployee),
    [queryClient],
  );
  const isLoading = false;

  const updateStore = useCallback(
    (updater: (prev: LeadManagementStoreData) => LeadManagementStoreData) => {
      queryClient.setQueryData<LeadManagementStoreData>(
        LEADS_STORE_KEY,
        (current) => {
          const base = current ?? readStoredLeadsData() ?? getInitialStoreData();
          const next = updater(base);
          writeStoredLeadsData(next);
          return next;
        },
      );
    },
    [queryClient],
  );

  const filteredLeads = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const refDate = new Date(`${referenceDate}T12:00:00`);

    return data.leads.filter((lead) => {
      if (query) {
        const employee = getEmployeeById(liveEmployees, lead.assignedEmployeeId);
        const searchableText = [
          lead.id,
          lead.businessName,
          lead.contactPerson,
          lead.phone,
          lead.alternatePhone ?? "",
          lead.businessCategory,
          formatLeadLocation(lead),
          lead.source,
          lead.status,
          employee?.name ?? "",
        ]
          .join(" ")
          .toLowerCase();

        if (!searchableText.includes(query)) {
          return false;
        }
      }

      if (
        filters.statuses.length > 0 &&
        !filters.statuses.includes(lead.status)
      ) {
        return false;
      }

      if (
        filters.sources.length > 0 &&
        !filters.sources.includes(lead.source)
      ) {
        return false;
      }

      if (filters.employeeIds.length > 0) {
        const matchesUnassigned =
          filters.employeeIds.includes("__unassigned__") &&
          !lead.assignedEmployeeId;
        const matchesEmployee =
          Boolean(lead.assignedEmployeeId) &&
          filters.employeeIds.includes(lead.assignedEmployeeId ?? "");

        if (!matchesUnassigned && !matchesEmployee) {
          return false;
        }
      }

      if (
        filters.locations.length > 0 &&
        !filters.locations.includes(lead.district)
      ) {
        return false;
      }

      if (!matchesLeadDatePreset(lead.createdAt, filters.datePreset, refDate)) {
        return false;
      }

      return true;
    });
  }, [liveEmployees, data.leads, filters, referenceDate]);

  const locationOptions = useMemo(() => {
    const districts = Array.from(
      new Set(data.leads.map((lead) => lead.district)),
    ).sort();
    return districts.map((district) => ({
      label: district,
      value: district,
    }));
  }, [data.leads]);

  const kpis = useMemo(() => {
    const total = data.leads.length;
    const contactedLeadIds = new Set(data.calls.map((c) => c.leadId));
    const contactedLeads = data.leads.filter(
      (lead) => lead.status !== "NEW" || contactedLeadIds.has(lead.id),
    ).length;
    const followUpsDue = data.followUps.filter(
      (fu) => fu.status === "PENDING",
    ).length;
    const newLeads = data.leads.filter((lead) => lead.status === "NEW").length;
    const followUpLeads = data.leads.filter(
      (lead) => lead.status === "FOLLOW_UP",
    ).length;
    const meetingScheduledLeads = data.leads.filter(
      (lead) => lead.status === "MEETING_SCHEDULED",
    ).length;
    const pendingFollowUps = data.followUps.filter(
      (fu) => fu.status === "PENDING",
    ).length;
    const upcomingMeetings = data.meetings.filter(
      (mtg) => mtg.status === "SCHEDULED" || mtg.status === "RESCHEDULED",
    ).length;
    const converted = data.leads.filter(
      (lead) => lead.status === "CONVERTED",
    ).length;

    return {
      total,
      contactedLeads,
      followUpsDue,
      newLeads,
      followUpLeads,
      meetingScheduledLeads,
      pendingFollowUps,
      upcomingMeetings,
      converted,
    };
  }, [data.calls, data.followUps, data.leads, data.meetings]);

  const addLead = useCallback(
    (
      values: LeadManagementFormValues,
      metadata?: {
        readonly discoveredBusinessId?: string;
        readonly googlePlaceId?: string;
        readonly pincode?: string;
        readonly state?: string;
      },
    ) => {
      const nowIso = new Date().toISOString();
      let createdLeadId = "";

      updateStore((prev) => {
        const nextId = getNextLeadId(prev.leads);
        createdLeadId = nextId;

        const newLead: LeadRecord = {
          id: nextId,
          businessName: values.businessName,
          businessCategory: values.businessCategory,
          contactPerson: values.contactPerson?.trim() || "Owner / Manager",
          phone: values.phone,
          alternatePhone: values.alternatePhone || undefined,
          district: values.district,
          town: values.town,
          area: values.area,
          state: metadata?.state || undefined,
          pincode: metadata?.pincode || undefined,
          fullAddress: values.fullAddress || undefined,
          googleMapsUrl: values.googleMapsUrl || undefined,
          googlePlaceId: metadata?.googlePlaceId || undefined,
          websiteUrl: values.websiteUrl || undefined,
          instagramUrl: values.instagramUrl || undefined,
          source: values.source,
          discoveredBusinessId: metadata?.discoveredBusinessId || undefined,
          requiredService: values.requiredService,
          priority: values.priority,
          description: values.description || undefined,
          status: "NEW",
          assignedEmployeeId: values.assignedEmployeeId || undefined,
          lastActivityAt: nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const newTimeline: LeadTimelineEvent[] = [
          {
            id: `TL-${Date.now()}-1`,
            leadId: nextId,
            type: "lead_created",
            title: "Lead created (NEW)",
            description: `Added from ${values.source} (${values.area}, ${values.town}).`,
            actorName: "Aarav Mehta",
            timestamp: nowIso,
          },
          ...prev.timeline,
        ];

        if (values.assignedEmployeeId) {
          const assignee = getEmployeeById(
            getCurrentEmployees(),
            values.assignedEmployeeId,
          );
          newTimeline.unshift({
            id: `TL-${Date.now()}-2`,
            leadId: nextId,
            type: "assignment_changed",
            title: `Assigned to ${assignee?.name ?? "Employee"}`,
            description: "Assigned during lead creation.",
            actorName: "Aarav Mehta",
            timestamp: nowIso,
          });
        }

        return {
          ...prev,
          leads: [newLead, ...prev.leads],
          timeline: newTimeline,
        };
      });

      notifyCrm({
        title: "Lead Created",
        message: `${values.businessName} (${createdLeadId}) added with status NEW${values.source === "LOCATION_EXPLORER"
          ? " via Location Explorer"
          : ""
          }.`,
        tone: "success",
        category: "lead_crud",
        actionLabel:
          values.source === "LOCATION_EXPLORER" ? "Open Leads" : undefined,
        actionHref:
          values.source === "LOCATION_EXPLORER" ? "/admin/leads" : undefined,
      });

      return createdLeadId;
    },
    [getCurrentEmployees, updateStore],
  );

  const updateLead = useCallback(
    (leadId: string, values: LeadManagementFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const existing = snapshot.leads.find((item) => item.id === leadId);

      updateStore((prev) => {
        const existing = prev.leads.find((item) => item.id === leadId);
        if (!existing) {
          return prev;
        }

        const nextTimeline = [...prev.timeline];
        const nextEmployeeId = values.assignedEmployeeId || undefined;
        if (existing.assignedEmployeeId !== nextEmployeeId && nextEmployeeId) {
          const assignee = getEmployeeById(
            getCurrentEmployees(),
            nextEmployeeId,
          );
          nextTimeline.unshift({
            id: `TL-${Date.now()}-edit-assign`,
            leadId,
            type: "assignment_changed",
            title: `Assigned to ${assignee?.name ?? "Employee"}`,
            description: "Assignment updated from lead edit dialog.",
            actorName: "Aarav Mehta",
            timestamp: nowIso,
          });
        } else {
          nextTimeline.unshift({
            id: `TL-${Date.now()}-edit-profile`,
            leadId,
            type: "assignment_changed",
            title: "Lead profile details updated",
            description: `Updated details for ${values.businessName} (${values.priority} priority, ${values.requiredService}).`,
            actorName: "Aarav Mehta",
            timestamp: nowIso,
          });
        }

        const updatedLeads = prev.leads.map((lead) =>
          lead.id === leadId
            ? {
              ...lead,
              businessName: values.businessName,
              businessCategory: values.businessCategory,
              contactPerson:
                values.contactPerson?.trim() ||
                lead.contactPerson ||
                "Owner / Manager",
              phone: values.phone,
              alternatePhone: values.alternatePhone || undefined,
              district: values.district,
              town: values.town,
              area: values.area,
              fullAddress: values.fullAddress || undefined,
              googleMapsUrl: values.googleMapsUrl || undefined,
              websiteUrl: values.websiteUrl || undefined,
              instagramUrl: values.instagramUrl || undefined,
              source: values.source,
              requiredService: values.requiredService,
              priority: values.priority,
              description: values.description || undefined,
              assignedEmployeeId: nextEmployeeId,
              lastActivityAt: nowIso,
              updatedAt: nowIso,
            }
            : lead,
        );

        return {
          ...prev,
          leads: updatedLeads,
          timeline: nextTimeline,
        };
      });

      if (existing) {
        notifyCrm({
          title: "Lead Updated",
          message: `Saved changes for ${values.businessName} (${leadId}).`,
          tone: "info",
          category: "lead_crud",
        });
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const importLeads = useCallback(
    (
      rows: ReadonlyArray<
        Omit<
          LeadRecord,
          "id" | "createdAt" | "updatedAt" | "lastActivityAt" | "status"
        >
      >,
    ) => {
      if (rows.length === 0) {
        return;
      }
      const nowIso = new Date().toISOString();

      updateStore((prev) => {
        let rollingLeads = [...prev.leads];
        const addedTimeline: LeadTimelineEvent[] = [];

        const createdLeads = rows.map((row, index) => {
          const id = getNextLeadId(rollingLeads);
          const lead: LeadRecord = {
            ...row,
            id,
            status: "NEW",
            lastActivityAt: nowIso,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          rollingLeads = [lead, ...rollingLeads];
          addedTimeline.push({
            id: `TL-${Date.now()}-imp-${index}`,
            leadId: id,
            type: "lead_created",
            title: "Lead imported via CSV (NEW)",
            description: `Imported from CSV batch (${row.source}).`,
            actorName: "Aarav Mehta",
            timestamp: nowIso,
          });
          return lead;
        });

        return {
          ...prev,
          leads: [...createdLeads, ...prev.leads],
          timeline: [...addedTimeline, ...prev.timeline],
        };
      });

      notifyCrm({
        title: "CSV Leads Imported",
        message: `Imported ${rows.length} lead${rows.length === 1 ? "" : "s"} into Lead Management (NEW).`,
        tone: "success",
        category: "lead_crud",
      });
    },
    [updateStore],
  );

  const assignLeads = useCallback(
    (leadIds: readonly string[], employeeId: string, note?: string) => {
      if (leadIds.length === 0) {
        return;
      }
      const nowIso = new Date().toISOString();
      const targetSet = new Set(leadIds);
      const currentEmployees = getCurrentEmployees();
      const assigneeName =
        getEmployeeById(currentEmployees, employeeId)?.name ?? "Employee";

      updateStore((prev) => {
        const assignee = getEmployeeById(getCurrentEmployees(), employeeId);
        const events: LeadTimelineEvent[] = leadIds.map((leadId, index) => ({
          id: `TL-${Date.now()}-assign-${index}`,
          leadId,
          type: "assignment_changed",
          title: `Assigned to ${assignee?.name ?? "Employee"}`,
          description: note?.trim() || "Updated lead ownership.",
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        }));

        return {
          ...prev,
          leads: prev.leads.map((lead) =>
            targetSet.has(lead.id)
              ? {
                ...lead,
                assignedEmployeeId: employeeId,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: [...events, ...prev.timeline],
        };
      });

      notifyCrm({
        title: "Lead Ownership Assigned",
        message: `Assigned ${leadIds.length} lead${leadIds.length === 1 ? "" : "s"} to ${assigneeName}.`,
        tone: "info",
        category: "lead_crud",
      });
    },
    [getCurrentEmployees, updateStore],
  );

  const logCallActivity = useCallback(
    (values: CallActivityFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const targetLeadSnapshot = snapshot.leads.find(
        (item) => item.id === values.leadId,
      );
      const employeeSnapshot = getEmployeeById(
        getCurrentEmployees(),
        values.employeeId,
      );

      updateStore((prev) => {
        const targetLead = prev.leads.find((item) => item.id === values.leadId);
        if (!targetLead) {
          return prev;
        }

        const employee = getEmployeeById(
          getCurrentEmployees(),
          values.employeeId,
        );
        const duration = Math.max(
          0,
          Math.round(Number(values.durationMinutes) || 0),
        );
        const newCallId = getNextRecordId(prev.calls, "CALL-", 500);
        const previousStatus = targetLead.status;

        const actorName = employee?.name ?? "Representative";
        const hasNewFollowUpSchedule =
          values.outcome === "FOLLOW_UP" &&
          Boolean(values.followUpDate && values.followUpTime);
        const hasNewMeetingSchedule =
          values.outcome === "MEETING_SCHEDULED" &&
          Boolean(values.meetingDate && values.meetingTime);
        const isStatusChanged = previousStatus !== values.outcome;
        const isClosedNegative =
          isStatusChanged &&
          (values.outcome === "NOT_INTERESTED" ||
            values.outcome === "WRONG_NUMBER");

        const nextFollowUps =
          hasNewFollowUpSchedule || hasNewMeetingSchedule || isStatusChanged
            ? prev.followUps.map((fu): LeadFollowUpRecord => {
                if (fu.leadId !== values.leadId || fu.status !== "PENDING") {
                  return fu;
                }
                const nextStatus = isClosedNegative
                  ? ("CANCELLED" as const)
                  : ("COMPLETED" as const);
                const nextAction = isClosedNegative
                  ? ("CANCELLED" as const)
                  : ("COMPLETED" as const);
                const summary = hasNewFollowUpSchedule
                  ? `Follow-up call logged (${newCallId}); rescheduled to ${values.followUpDate} at ${values.followUpTime}.`
                  : isClosedNegative
                    ? `Closed via call ${newCallId} (${values.outcome}).`
                    : `Completed via call ${newCallId} (${values.outcome}).`;

                return {
                  ...fu,
                  status: nextStatus,
                  updatedAt: nowIso,
                  history: [
                    {
                      id: `FUH-${Date.now()}-call-${fu.id}`,
                      action: nextAction,
                      summary,
                      actorName,
                      timestamp: nowIso,
                    },
                    ...(fu.history ?? []),
                  ],
                };
              })
            : [...prev.followUps];

        const isMeetingClosedAsCompleted =
          hasNewMeetingSchedule ||
          (isStatusChanged && values.outcome === "CONVERTED");

        const nextMeetings =
          hasNewMeetingSchedule || hasNewFollowUpSchedule || isStatusChanged
            ? prev.meetings.map((mtg): LeadMeetingRecord => {
                if (
                  mtg.leadId !== values.leadId ||
                  (mtg.status !== "SCHEDULED" && mtg.status !== "RESCHEDULED")
                ) {
                  return mtg;
                }
                const nextMeetingStatus = isMeetingClosedAsCompleted
                  ? ("COMPLETED" as const)
                  : ("CANCELLED" as const);
                return {
                  ...mtg,
                  status: nextMeetingStatus,
                  updatedAt: nowIso,
                };
              })
            : [...prev.meetings];
        let createdFollowUpId: string | undefined;
        let createdMeetingId: string | undefined;
        let scheduledDate: string | undefined;
        let scheduledTime: string | undefined;

        const nextTimeline: LeadTimelineEvent[] = [
          {
            id: `TL-${Date.now()}-call`,
            leadId: values.leadId,
            type: "call_logged",
            title: `Call logged · ${values.outcome} (${previousStatus} → ${values.outcome})`,
            description: `${duration}m call — ${values.notes}`,
            actorName: employee?.name ?? "Representative",
            timestamp: nowIso,
          },
          ...prev.timeline,
        ];

        if (hasNewFollowUpSchedule) {
          createdFollowUpId = getNextRecordId(nextFollowUps, "FU-", 300);
          scheduledDate = values.followUpDate;
          scheduledTime = values.followUpTime;

          nextFollowUps.unshift({
            id: createdFollowUpId,
            leadId: values.leadId,
            employeeId: values.employeeId,
            sourceCallId: newCallId,
            title: `Follow-up call · ${targetLead.businessName}`,
            followUpDate: values.followUpDate,
            followUpTime: values.followUpTime,
            status: "PENDING",
            notes: values.notes,
            history: [
              {
                id: `FUH-${Date.now()}-create`,
                action: "CREATED",
                summary: `Created from call ${newCallId} for ${values.followUpDate} at ${values.followUpTime}.`,
                actorName: employee?.name ?? "Representative",
                timestamp: nowIso,
              },
            ],
            createdAt: nowIso,
            updatedAt: nowIso,
          });

          nextTimeline.unshift({
            id: `TL-${Date.now()}-call-fu`,
            leadId: values.leadId,
            type: "follow_up_scheduled",
            title: "Follow-up scheduled from call",
            description: `Scheduled for ${values.followUpDate} at ${values.followUpTime}.`,
            actorName: employee?.name ?? "Representative",
            timestamp: nowIso,
          });
        } else if (hasNewMeetingSchedule) {
          createdMeetingId = getNextRecordId(nextMeetings, "MTG-", 400);
          scheduledDate = values.meetingDate;
          scheduledTime = values.meetingTime;

          nextMeetings.unshift({
            id: createdMeetingId,
            leadId: values.leadId,
            employeeId: values.employeeId,
            sourceCallId: newCallId,
            title: `Client meeting · ${targetLead.businessName}`,
            meetingDate: values.meetingDate,
            meetingTime: values.meetingTime,
            location: values.meetingLocation || undefined,
            status: "SCHEDULED",
            notes: values.notes,
            createdAt: nowIso,
            updatedAt: nowIso,
          });

          nextTimeline.unshift({
            id: `TL-${Date.now()}-call-mtg`,
            leadId: values.leadId,
            type: "meeting_scheduled",
            title: "Meeting scheduled from call",
            description: `Meeting booked for ${values.meetingDate} at ${values.meetingTime}${values.meetingLocation ? ` (${values.meetingLocation})` : ""
              }.`,
            actorName: employee?.name ?? "Representative",
            timestamp: nowIso,
          });
        }

        const newCall: LeadCallRecord = {
          id: newCallId,
          leadId: values.leadId,
          calledAt: values.calledAt,
          employeeId: values.employeeId,
          outcome: values.outcome,
          previousStatus,
          durationMinutes: duration,
          notes: values.notes,
          followUpId: createdFollowUpId,
          meetingId: createdMeetingId,
          scheduledDate,
          scheduledTime,
          createdAt: nowIso,
        };

        const nextFollowUpAt = getUpcomingFollowUpIso(
          nextFollowUps,
          values.leadId,
        );
        const nextMeetingAt = getUpcomingMeetingIso(
          nextMeetings,
          values.leadId,
        );

        return {
          ...prev,
          calls: [newCall, ...prev.calls],
          followUps: nextFollowUps,
          meetings: nextMeetings,
          leads: prev.leads.map((lead) =>
            lead.id === values.leadId
              ? {
                ...lead,
                status: values.outcome,
                latestCallId: newCallId,
                latestCallAt: values.calledAt,
                nextFollowUpAt,
                nextMeetingAt,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: nextTimeline,
        };
      });

      if (targetLeadSnapshot) {
        const previousStatus = targetLeadSnapshot.status;
        const scheduleSuffix =
          values.outcome === "FOLLOW_UP"
            ? ` · Moved to Follow-up Management (${values.followUpDate} at ${values.followUpTime})`
            : values.outcome === "MEETING_SCHEDULED"
              ? ` · Moved to Meeting Scheduled (${values.meetingDate} at ${values.meetingTime})`
              : "";
        const tone =
          values.outcome === "CONVERTED" ||
            values.outcome === "FOLLOW_UP" ||
            values.outcome === "MEETING_SCHEDULED"
            ? "success"
            : "warning";

        notifyCrm({
          title: `Call Logged · ${targetLeadSnapshot.businessName}`,
          message: `${employeeSnapshot?.name ?? "Rep"} marked ${previousStatus} → ${values.outcome}${scheduleSuffix}.`,
          tone,
          category: "call_action",
        });

        if (values.outcome === "CONVERTED") {
          triggerConvertedClientBillingSetup({
            ...targetLeadSnapshot,
            status: "CONVERTED",
          });
        }
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const scheduleFollowUp = useCallback(
    (leadId: string, values: FollowUpFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const targetLead = snapshot.leads.find((item) => item.id === leadId);

      updateStore((prev) => {
        const employee = getEmployeeById(
          getCurrentEmployees(),
          values.employeeId,
        );
        const newFollowUp: LeadFollowUpRecord = {
          id: getNextRecordId(prev.followUps, "FU-", 300),
          leadId,
          employeeId: values.employeeId,
          title: values.title,
          followUpDate: values.followUpDate,
          followUpTime: values.followUpTime,
          status: "PENDING",
          priority: values.priority,
          notes: values.notes || undefined,
          history: [
            {
              id: `FUH-${Date.now()}-create`,
              action: "CREATED",
              summary: `Scheduled for ${values.followUpDate} at ${values.followUpTime}.`,
              actorName: employee?.name ?? "Aarav Mehta",
              timestamp: nowIso,
            },
          ],
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const nextFollowUps = [newFollowUp, ...prev.followUps];
        const nextFollowUpAt = getUpcomingFollowUpIso(nextFollowUps, leadId);

        return {
          ...prev,
          followUps: nextFollowUps,
          leads: prev.leads.map((lead) =>
            lead.id === leadId
              ? {
                ...lead,
                nextFollowUpAt,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: [
            {
              id: `TL-${Date.now()}-fu-new`,
              leadId,
              type: "follow_up_scheduled",
              title: "Follow-up scheduled",
              description: `${values.title} (${values.followUpDate} at ${values.followUpTime}).`,
              actorName: employee?.name ?? "Aarav Mehta",
              timestamp: nowIso,
            },
            ...prev.timeline,
          ],
        };
      });

      notifyCrm({
        title: "Follow-up Scheduled",
        message: `${values.title}${targetLead ? ` · ${targetLead.businessName}` : ""} (${values.followUpDate} at ${values.followUpTime}).`,
        tone: "success",
        category: "follow_up",
      });
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const updateFollowUp = useCallback(
    (followUpId: string, values: FollowUpFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const existingSnapshot = snapshot.followUps.find(
        (item) => item.id === followUpId,
      );
      const targetLead = existingSnapshot
        ? snapshot.leads.find((item) => item.id === existingSnapshot.leadId)
        : undefined;

      const dateOrTimeChanged = Boolean(
        existingSnapshot &&
        (existingSnapshot.followUpDate !== values.followUpDate ||
          existingSnapshot.followUpTime !== values.followUpTime),
      );

      updateStore((prev) => {
        const existing = prev.followUps.find((item) => item.id === followUpId);
        if (!existing) {
          return prev;
        }
        const employee = getEmployeeById(
          getCurrentEmployees(),
          values.employeeId,
        );
        const scheduleChanged =
          existing.followUpDate !== values.followUpDate ||
          existing.followUpTime !== values.followUpTime;
        const historyEntry = {
          id: `FUH-${Date.now()}-edit`,
          action: scheduleChanged
            ? ("RESCHEDULED" as const)
            : ("UPDATED" as const),
          summary: scheduleChanged
            ? `Rescheduled from ${existing.followUpDate} ${existing.followUpTime} to ${values.followUpDate} ${values.followUpTime}.`
            : `Updated details for "${values.title}".`,
          actorName: employee?.name ?? "Aarav Mehta",
          timestamp: nowIso,
        };
        const nextFollowUps = prev.followUps.map((item) =>
          item.id === followUpId
            ? {
              ...item,
              title: values.title,
              employeeId: values.employeeId,
              followUpDate: values.followUpDate,
              followUpTime: values.followUpTime,
              priority: values.priority ?? item.priority,
              notes: values.notes || undefined,
              history: [...(item.history ?? []), historyEntry],
              updatedAt: nowIso,
            }
            : item,
        );
        const nextFollowUpAt = getUpcomingFollowUpIso(
          nextFollowUps,
          existing.leadId,
        );

        return {
          ...prev,
          followUps: nextFollowUps,
          leads: prev.leads.map((lead) =>
            lead.id === existing.leadId
              ? {
                ...lead,
                nextFollowUpAt,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: [
            {
              id: `TL-${Date.now()}-fu-edit`,
              leadId: existing.leadId,
              type: "follow_up_updated",
              title: scheduleChanged
                ? "Follow-up rescheduled"
                : "Follow-up updated",
              description: `${scheduleChanged ? "Rescheduled" : "Updated"} "${values.title}" to ${values.followUpDate} at ${values.followUpTime}.`,
              actorName: employee?.name ?? "Aarav Mehta",
              timestamp: nowIso,
            },
            ...prev.timeline,
          ],
        };
      });

      if (existingSnapshot) {
        notifyCrm({
          title: dateOrTimeChanged
            ? "Follow-up Rescheduled"
            : "Follow-up Updated",
          message: `${dateOrTimeChanged ? "Rescheduled" : "Updated"} "${values.title}"${targetLead ? ` · ${targetLead.businessName}` : ""} (${values.followUpDate} at ${values.followUpTime}).`,
          tone: "info",
          category: "follow_up",
        });
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const setFollowUpStatus = useCallback(
    (followUpId: string, status: "COMPLETED" | "CANCELLED") => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const existingSnapshot = snapshot.followUps.find(
        (item) => item.id === followUpId,
      );
      const targetLead = existingSnapshot
        ? snapshot.leads.find((item) => item.id === existingSnapshot.leadId)
        : undefined;

      updateStore((prev) => {
        const existing = prev.followUps.find((item) => item.id === followUpId);
        if (!existing) {
          return prev;
        }
        const employee = getEmployeeById(
          getCurrentEmployees(),
          existing.employeeId,
        );
        const nextFollowUps = prev.followUps.map((item) =>
          item.id === followUpId
            ? {
              ...item,
              status,
              history: [
                ...(item.history ?? []),
                {
                  id: `FUH-${Date.now()}-status`,
                  action: status,
                  summary: `Marked ${status.toLowerCase()}.`,
                  actorName: employee?.name ?? "Aarav Mehta",
                  timestamp: nowIso,
                },
              ],
              updatedAt: nowIso,
            }
            : item,
        );
        const nextFollowUpAt = getUpcomingFollowUpIso(
          nextFollowUps,
          existing.leadId,
        );

        return {
          ...prev,
          followUps: nextFollowUps,
          leads: prev.leads.map((lead) =>
            lead.id === existing.leadId
              ? {
                ...lead,
                nextFollowUpAt,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: [
            {
              id: `TL-${Date.now()}-fu-status`,
              leadId: existing.leadId,
              type:
                status === "COMPLETED"
                  ? "follow_up_completed"
                  : "follow_up_cancelled",
              title: `Follow-up ${status.toLowerCase()}`,
              description: `${existing.title} marked ${status}.`,
              actorName: employee?.name ?? "Aarav Mehta",
              timestamp: nowIso,
            },
            ...prev.timeline,
          ],
        };
      });

      if (existingSnapshot) {
        notifyCrm({
          title:
            status === "COMPLETED"
              ? "Follow-up Completed"
              : "Follow-up Cancelled",
          message: `${existingSnapshot.title}${targetLead ? ` · ${targetLead.businessName}` : ""} marked ${status.toLowerCase()}.`,
          tone: status === "COMPLETED" ? "success" : "warning",
          category: "follow_up",
        });
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const updateFollowUpPriority = useCallback(
    (followUpId: string, priority: FollowUpPriority) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const existingSnapshot = snapshot.followUps.find(
        (item) => item.id === followUpId,
      );
      const targetLead = existingSnapshot
        ? snapshot.leads.find((item) => item.id === existingSnapshot.leadId)
        : undefined;

      updateStore((prev) => {
        const existing = prev.followUps.find((item) => item.id === followUpId);
        if (!existing) {
          return prev;
        }
        const employee = getEmployeeById(
          getCurrentEmployees(),
          existing.employeeId,
        );
        return {
          ...prev,
          followUps: prev.followUps.map((item) =>
            item.id === followUpId
              ? {
                ...item,
                priority,
                history: [
                  ...(item.history ?? []),
                  {
                    id: `FUH-${Date.now()}-priority`,
                    action: "PRIORITY_CHANGED" as const,
                    summary: `Priority updated to ${priority}.`,
                    actorName: employee?.name ?? "Aarav Mehta",
                    timestamp: nowIso,
                  },
                ],
                updatedAt: nowIso,
              }
              : item,
          ),
        };
      });

      if (existingSnapshot) {
        notifyCrm({
          title: "Follow-up Priority Updated",
          message: `${existingSnapshot.title}${targetLead ? ` · ${targetLead.businessName}` : ""} priority set to ${priority}.`,
          tone: "info",
          category: "follow_up",
        });
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const scheduleMeeting = useCallback(
    (leadId: string, values: MeetingFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const targetLead = snapshot.leads.find((item) => item.id === leadId);

      updateStore((prev) => {
        const employee = getEmployeeById(
          getCurrentEmployees(),
          values.employeeId,
        );
        const newMeeting: LeadMeetingRecord = {
          id: getNextRecordId(prev.meetings, "MTG-", 400),
          leadId,
          employeeId: values.employeeId,
          title: values.title,
          meetingDate: values.meetingDate,
          meetingTime: values.meetingTime,
          location: values.location || undefined,
          status: "SCHEDULED",
          notes: values.notes || undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const nextMeetings = [newMeeting, ...prev.meetings];
        const nextMeetingAt = getUpcomingMeetingIso(nextMeetings, leadId);

        return {
          ...prev,
          meetings: nextMeetings,
          leads: prev.leads.map((lead) =>
            lead.id === leadId
              ? {
                ...lead,
                nextMeetingAt,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: [
            {
              id: `TL-${Date.now()}-mtg-new`,
              leadId,
              type: "meeting_scheduled",
              title: "Meeting scheduled",
              description: `${values.title} (${values.meetingDate} at ${values.meetingTime}).`,
              actorName: employee?.name ?? "Aarav Mehta",
              timestamp: nowIso,
            },
            ...prev.timeline,
          ],
        };
      });

      notifyCrm({
        title: "Meeting Scheduled",
        message: `${values.title}${targetLead ? ` · ${targetLead.businessName}` : ""} (${values.meetingDate} at ${values.meetingTime}).`,
        tone: "success",
        category: "meeting",
      });
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const updateMeeting = useCallback(
    (meetingId: string, values: MeetingFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const existingSnapshot = snapshot.meetings.find(
        (item) => item.id === meetingId,
      );
      const targetLead = existingSnapshot
        ? snapshot.leads.find((item) => item.id === existingSnapshot.leadId)
        : undefined;

      updateStore((prev) => {
        const existing = prev.meetings.find((item) => item.id === meetingId);
        if (!existing) {
          return prev;
        }
        const employee = getEmployeeById(
          getCurrentEmployees(),
          values.employeeId,
        );
        const timeChanged =
          existing.meetingDate !== values.meetingDate ||
          existing.meetingTime !== values.meetingTime;
        const nextMeetings = prev.meetings.map((item) =>
          item.id === meetingId
            ? {
              ...item,
              title: values.title,
              employeeId: values.employeeId,
              meetingDate: values.meetingDate,
              meetingTime: values.meetingTime,
              location: values.location || undefined,
              status: timeChanged ? ("RESCHEDULED" as const) : item.status,
              notes: values.notes || undefined,
              updatedAt: nowIso,
            }
            : item,
        );
        const nextMeetingAt = getUpcomingMeetingIso(
          nextMeetings,
          existing.leadId,
        );

        return {
          ...prev,
          meetings: nextMeetings,
          leads: prev.leads.map((lead) =>
            lead.id === existing.leadId
              ? {
                ...lead,
                nextMeetingAt,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: [
            {
              id: `TL-${Date.now()}-mtg-edit`,
              leadId: existing.leadId,
              type: "meeting_updated",
              title: timeChanged ? "Meeting rescheduled" : "Meeting updated",
              description: `"${values.title}" set for ${values.meetingDate} at ${values.meetingTime}.`,
              actorName: employee?.name ?? "Aarav Mehta",
              timestamp: nowIso,
            },
            ...prev.timeline,
          ],
        };
      });

      if (existingSnapshot) {
        notifyCrm({
          title: "Meeting Updated",
          message: `Updated "${values.title}"${targetLead ? ` · ${targetLead.businessName}` : ""} (${values.meetingDate} at ${values.meetingTime}).`,
          tone: "info",
          category: "meeting",
        });
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const setMeetingStatus = useCallback(
    (meetingId: string, status: "COMPLETED" | "CANCELLED") => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        getInitialStoreData();
      const existingSnapshot = snapshot.meetings.find(
        (item) => item.id === meetingId,
      );
      const targetLead = existingSnapshot
        ? snapshot.leads.find((item) => item.id === existingSnapshot.leadId)
        : undefined;

      updateStore((prev) => {
        const existing = prev.meetings.find((item) => item.id === meetingId);
        if (!existing) {
          return prev;
        }
        const employee = getEmployeeById(
          getCurrentEmployees(),
          existing.employeeId,
        );
        const nextMeetings = prev.meetings.map((item) =>
          item.id === meetingId
            ? { ...item, status, updatedAt: nowIso }
            : item,
        );
        const nextMeetingAt = getUpcomingMeetingIso(
          nextMeetings,
          existing.leadId,
        );

        return {
          ...prev,
          meetings: nextMeetings,
          leads: prev.leads.map((lead) =>
            lead.id === existing.leadId
              ? {
                ...lead,
                nextMeetingAt,
                lastActivityAt: nowIso,
                updatedAt: nowIso,
              }
              : lead,
          ),
          timeline: [
            {
              id: `TL-${Date.now()}-mtg-status`,
              leadId: existing.leadId,
              type:
                status === "COMPLETED"
                  ? "meeting_completed"
                  : "meeting_cancelled",
              title: `Meeting ${status.toLowerCase()}`,
              description: `${existing.title} marked ${status}.`,
              actorName: employee?.name ?? "Aarav Mehta",
              timestamp: nowIso,
            },
            ...prev.timeline,
          ],
        };
      });

      if (existingSnapshot) {
        notifyCrm({
          title:
            status === "COMPLETED"
              ? "Meeting Completed"
              : "Meeting Cancelled",
          message: `${existingSnapshot.title}${targetLead ? ` · ${targetLead.businessName}` : ""} marked ${status.toLowerCase()}.`,
          tone: status === "COMPLETED" ? "success" : "warning",
          category: "meeting",
        });
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const changeLeadStatus = useCallback(
    (values: ChangeStatusFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<LeadManagementStoreData>(LEADS_STORE_KEY) ??
        readStoredLeadsData() ??
        getInitialStoreData();
      const targetLeadSnapshot = snapshot.leads.find(
        (item) => item.id === values.leadId,
      );

      updateStore((prev) => {
        const targetLead = prev.leads.find((item) => item.id === values.leadId);
        if (!targetLead) {
          return prev;
        }

        const currentEmployees = getCurrentEmployees();
        const actorEmployee = getEmployeeById(
          currentEmployees,
          targetLead.assignedEmployeeId ?? currentEmployees[0]?.id,
        );
        const actorName = actorEmployee?.name ?? "Aarav Mehta";
        const previousStatus = targetLead.status;
        const isRescheduleFollowUp = values.status === "FOLLOW_UP";
        const isClosedNegative =
          values.status === "NOT_INTERESTED" ||
          values.status === "WRONG_NUMBER";

        const nextFollowUps = prev.followUps.map((fu): LeadFollowUpRecord => {
          if (fu.leadId !== values.leadId || fu.status !== "PENDING") {
            return fu;
          }
          const nextStatus = isClosedNegative
            ? ("CANCELLED" as const)
            : ("COMPLETED" as const);
          const nextAction = isClosedNegative
            ? ("CANCELLED" as const)
            : ("COMPLETED" as const);
          const summary = isRescheduleFollowUp
            ? `Status changed; rescheduled follow-up to ${values.followUpDate} at ${values.followUpTime}.`
            : `Status changed (${previousStatus} → ${values.status}).`;

          return {
            ...fu,
            status: nextStatus,
            updatedAt: nowIso,
            history: [
              {
                id: `FUH-${Date.now()}-status-${fu.id}`,
                action: nextAction,
                summary,
                actorName,
                timestamp: nowIso,
              },
              ...(fu.history ?? []),
            ],
          };
        });

        const isMeetingCompleted =
          values.status === "MEETING_SCHEDULED" ||
          values.status === "CONVERTED";

        const nextMeetings = prev.meetings.map((mtg): LeadMeetingRecord => {
          if (
            mtg.leadId !== values.leadId ||
            (mtg.status !== "SCHEDULED" && mtg.status !== "RESCHEDULED")
          ) {
            return mtg;
          }
          return {
            ...mtg,
            status: isMeetingCompleted
              ? ("COMPLETED" as const)
              : ("CANCELLED" as const),
            updatedAt: nowIso,
          };
        });

        const nextTimeline: LeadTimelineEvent[] = [
          {
            id: `TL-${Date.now()}-status`,
            leadId: values.leadId,
            type: "call_logged",
            title: `Status changed · ${previousStatus} → ${values.status}`,
            description:
              values.notes?.trim() ||
              (values.status === "FOLLOW_UP"
                ? `Follow-up scheduled for ${values.followUpDate} at ${values.followUpTime}.`
                : values.status === "MEETING_SCHEDULED"
                  ? `Meeting scheduled for ${values.meetingDate} at ${values.meetingTime}${
                      values.meetingLocation
                        ? ` (${values.meetingLocation})`
                        : ""
                    }.`
                  : `Moved lead from ${previousStatus} to ${values.status}.`),
            actorName,
            timestamp: nowIso,
          },
          ...prev.timeline,
        ];

        if (values.status === "FOLLOW_UP") {
          const newFollowUpId = getNextRecordId(nextFollowUps, "FU-", 300);
          nextFollowUps.unshift({
            id: newFollowUpId,
            leadId: values.leadId,
            employeeId:
              targetLead.assignedEmployeeId ??
              currentEmployees[0]?.id ??
              "emp-1",
            title: `Follow-up call · ${targetLead.businessName}`,
            followUpDate: values.followUpDate,
            followUpTime: values.followUpTime,
            status: "PENDING",
            notes: values.notes || "Scheduled via status change.",
            history: [
              {
                id: `FUH-${Date.now()}-create`,
                action: "CREATED",
                summary: `Scheduled via status change for ${values.followUpDate} at ${values.followUpTime}.`,
                actorName,
                timestamp: nowIso,
              },
            ],
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        } else if (values.status === "MEETING_SCHEDULED") {
          const newMeetingId = getNextRecordId(nextMeetings, "MTG-", 400);
          nextMeetings.unshift({
            id: newMeetingId,
            leadId: values.leadId,
            employeeId:
              targetLead.assignedEmployeeId ??
              currentEmployees[0]?.id ??
              "emp-1",
            title: `Client meeting · ${targetLead.businessName}`,
            meetingDate: values.meetingDate,
            meetingTime: values.meetingTime,
            location: values.meetingLocation || undefined,
            status: "SCHEDULED",
            notes: values.notes || undefined,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }

        const nextFollowUpAt = getUpcomingFollowUpIso(
          nextFollowUps,
          values.leadId,
        );
        const nextMeetingAt = getUpcomingMeetingIso(
          nextMeetings,
          values.leadId,
        );

        return {
          ...prev,
          followUps: nextFollowUps,
          meetings: nextMeetings,
          leads: prev.leads.map((lead) =>
            lead.id === values.leadId
              ? {
                  ...lead,
                  status: values.status,
                  nextFollowUpAt,
                  nextMeetingAt,
                  lastActivityAt: nowIso,
                  updatedAt: nowIso,
                }
              : lead,
          ),
          timeline: nextTimeline,
        };
      });

      if (targetLeadSnapshot) {
        const previousStatus = targetLeadSnapshot.status;
        const suffix =
          values.status === "FOLLOW_UP"
            ? ` · Follow-up for ${values.followUpDate} at ${values.followUpTime}`
            : values.status === "MEETING_SCHEDULED"
              ? ` · Meeting for ${values.meetingDate} at ${values.meetingTime}`
              : "";
        notifyCrm({
          title: `Status Updated · ${targetLeadSnapshot.businessName}`,
          message: `${previousStatus} → ${values.status}${suffix}.`,
          tone:
            values.status === "FOLLOW_UP" ||
            values.status === "MEETING_SCHEDULED" ||
            values.status === "CONVERTED"
              ? "success"
              : values.status === "NOT_INTERESTED" ||
                  values.status === "WRONG_NUMBER"
                ? "warning"
                : "info",
          category: "lead_crud",
        });

        if (values.status === "CONVERTED") {
          triggerConvertedClientBillingSetup({
            ...targetLeadSnapshot,
            status: "CONVERTED",
          });
        }
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  return {
    leads: data.leads,
    filteredLeads,
    employees: liveEmployees,
    calls: data.calls,
    followUps: data.followUps,
    meetings: data.meetings,
    timeline: data.timeline,
    locationOptions,
    kpis,
    filters,
    setFilters,
    resetFilters: () => setFilters(baseFilters),
    isLoading,
    addLead,
    updateLead,
    importLeads,
    assignLeads,
    logCallActivity,
    changeLeadStatus,
    scheduleFollowUp,
    updateFollowUp,
    updateFollowUpPriority,
    completeFollowUp: (followUpId: string) =>
      setFollowUpStatus(followUpId, "COMPLETED"),
    cancelFollowUp: (followUpId: string) =>
      setFollowUpStatus(followUpId, "CANCELLED"),
    scheduleMeeting,
    updateMeeting,
    completeMeeting: (meetingId: string) =>
      setMeetingStatus(meetingId, "COMPLETED"),
    cancelMeeting: (meetingId: string) =>
      setMeetingStatus(meetingId, "CANCELLED"),
  };
}
