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
  DeletedLeadRecord,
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
  LEAD_MEETING_MODE_LABELS,
  matchesLeadDatePreset,
} from "../utils/lead-helpers";

import { getActiveSession } from "@/features/auth/services/auth.service";
import { SEED_APPROVAL_REQUESTS } from "@/data/seed-v3";
import {
  buildV3LeadsWorkspaceSeed,
  ensureCrmV3Bootstrapped,
} from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import type { ApprovalRequestRecord } from "@/types/v3";

export const leadsKeys = createQueryKeys("leads");
export const LEADS_LOCAL_STORAGE_KEY = CRM_V3_STORAGE_KEYS.leads;
export const DELETED_LEAD_RETENTION_DAYS = 7;
const DELETED_LEAD_RETENTION_MS =
  DELETED_LEAD_RETENTION_DAYS * 24 * 60 * 60 * 1000;

const notifiedFutureLeadKeys = new Set<string>();
const emptySubscribe = () => () => { };

function pruneExpiredDeletedLeads(
  records: readonly DeletedLeadRecord[] | undefined,
  nowMs: number,
): DeletedLeadRecord[] {
  if (!records || records.length === 0) {
    return [];
  }
  return records.filter((item) => {
    const expMs = Date.parse(item.expiresAt);
    return Number.isFinite(expMs) && expMs > nowMs;
  });
}

function mergeUniqueById<T extends { readonly id: string }>(
  existing: readonly T[],
  incoming: readonly T[],
): T[] {
  if (incoming.length === 0) {
    return [...existing];
  }
  const seen = new Set(existing.map((item) => item.id));
  const merged = [...existing];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

function getInitialStoreData(): LeadManagementStoreData {
  ensureCrmV3Bootstrapped();
  return buildV3LeadsWorkspaceSeed();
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
  priorities: [],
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
  const scopedStatuses = useMemo(
    () =>
      initialFilters?.statuses && initialFilters.statuses.length > 0
        ? initialFilters.statuses
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const baseFilters = useMemo(
    () => ({
      ...DEFAULT_LEAD_FILTERS,
      ...initialFilters,
      statuses: [],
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

  useEffect(() => {
    for (const lead of data.leads) {
      if (
        lead.status === "IN_FUTURE" &&
        lead.futureContactDate &&
        lead.futureContactDate <= referenceDate
      ) {
        const key = `${lead.id}|${lead.futureContactDate}`;
        if (!notifiedFutureLeadKeys.has(key)) {
          notifiedFutureLeadKeys.add(key);
          notifyCrm({
            title: `Future Lead Available to Talk Now · ${lead.businessName}`,
            message: `${lead.contactPerson} (${lead.phone})${lead.futurePeriodLabel ? ` · ${lead.futurePeriodLabel}` : ""} scheduled for ${lead.futureContactDate}.`,
            tone: "info",
            category: "follow_up",
            actionLabel: "Open Future Leads",
            actionHref: `/admin/leads/future?leadId=${lead.id}`,
          });
        }
      }
    }
  }, [data.leads, referenceDate]);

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
          const nextRaw = updater(base);
          const nowMs = Date.now();
          const next: LeadManagementStoreData = nextRaw.deletedLeads
            ? {
                ...nextRaw,
                deletedLeads: pruneExpiredDeletedLeads(
                  nextRaw.deletedLeads,
                  nowMs,
                ),
              }
            : nextRaw;
          writeStoredLeadsData(next);
          return next;
        },
      );
    },
    [queryClient],
  );

  const scopedLeads = useMemo(() => {
    if (!scopedStatuses || scopedStatuses.length === 0) {
      return data.leads;
    }
    return data.leads.filter((lead) => scopedStatuses.includes(lead.status));
  }, [data.leads, scopedStatuses]);

  const filteredLeads = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const refDate = new Date(`${referenceDate}T12:00:00`);

    return scopedLeads.filter((lead) => {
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
        filters.priorities.length > 0 &&
        !filters.priorities.includes(lead.priority)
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

      if (
        !matchesLeadDatePreset(
          lead.createdAt,
          filters.datePreset,
          refDate,
          filters.customFrom,
          filters.customTo,
        )
      ) {
        return false;
      }

      return true;
    });
  }, [liveEmployees, scopedLeads, filters, referenceDate]);

  const locationOptions = useMemo(() => {
    const districts = Array.from(
      new Set(scopedLeads.map((lead) => lead.district)),
    ).sort();
    return districts.map((district) => ({
      label: district,
      value: district,
    }));
  }, [scopedLeads]);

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
          state: values.state || metadata?.state || undefined,
          pincode: values.pincode || metadata?.pincode || undefined,
          fullAddress: values.fullAddress || undefined,
          googleMapsUrl: values.googleMapsUrl || undefined,
          googlePlaceId: metadata?.googlePlaceId || undefined,
          websiteUrl: values.websiteUrl || undefined,
          instagramUrl: values.instagramUrl || undefined,
          source: values.source,
          discoveredBusinessId: metadata?.discoveredBusinessId || undefined,
          requiredService: values.requiredService?.trim() || "General Inquiry",
          priority: values.priority,
          description: values.description || undefined,
          status: values.assignedEmployeeId ? "ASSIGNED" : "NEW",
          assignedEmployeeId: values.assignedEmployeeId || undefined,
          createdBy: getActiveSession()?.employeeId ?? "emp-4",
          assignedTo: values.assignedEmployeeId || undefined,
          followUpOwnerId: values.assignedEmployeeId || undefined,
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
              state: values.state || lead.state,
              pincode: values.pincode || lead.pincode,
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
    (
      leadIds: readonly string[],
      employeeId: string,
      note?: string,
      supportingEmployeeIds?: readonly string[],
    ) => {
      if (leadIds.length === 0) {
        return;
      }
      const nowIso = new Date().toISOString();
      const targetSet = new Set(leadIds);
      const currentEmployees = getCurrentEmployees();
      const activeSess = getActiveSession();
      const assigneeName =
        getEmployeeById(currentEmployees, employeeId)?.name ?? "Employee";
      const allSelectedIds =
        supportingEmployeeIds && supportingEmployeeIds.length > 0
          ? Array.from(new Set([employeeId, ...supportingEmployeeIds]))
          : [employeeId];

      updateStore((prev) => {
        const assignee = getEmployeeById(getCurrentEmployees(), employeeId);
        const events: LeadTimelineEvent[] = leadIds.map((leadId, index) => ({
          id: `TL-${Date.now()}-assign-${index}`,
          leadId,
          type: "assignment_changed",
          title:
            allSelectedIds.length > 1
              ? `Assigned to ${assignee?.name ?? "Employee"} (+${allSelectedIds.length - 1} staff)`
              : `Assigned to ${assignee?.name ?? "Employee"}`,
          description: note?.trim() || "Updated lead staff assignment.",
          actorName: activeSess?.fullName ?? "Sales Manager",
          timestamp: nowIso,
        }));

        return {
          ...prev,
          leads: prev.leads.map((lead) =>
            targetSet.has(lead.id)
              ? {
                  ...lead,
                  assignedEmployeeId: employeeId,
                  assignedTo: employeeId,
                  followUpOwnerId: employeeId,
                  assignedBy: activeSess?.employeeId ?? lead.assignedBy,
                  supportingEmployeeIds: allSelectedIds,
                  status: lead.status === "NEW" ? ("ASSIGNED" as const) : lead.status,
                  assignmentHistory: [
                    ...(lead.assignmentHistory ?? []),
                    {
                      id: `ASG-${Date.now()}-${lead.id}`,
                      leadId: lead.id,
                      previousAssigneeId: lead.assignedEmployeeId,
                      newAssigneeId: employeeId,
                      assignedById: activeSess?.employeeId ?? "emp-2",
                      assignedByName: activeSess?.fullName ?? "Sales Manager",
                      roleType: "PRIMARY" as const,
                      reason: note?.trim() || "Staff assignment updated",
                      timestamp: nowIso,
                    },
                  ],
                  lastActivityAt: nowIso,
                  updatedAt: nowIso,
                }
              : lead,
          ),
          timeline: [...events, ...prev.timeline],
        };
      });

      notifyCrm({
        title: "Staff Assigned",
        message: `Assigned ${leadIds.length} lead${leadIds.length === 1 ? "" : "s"} to ${assigneeName}${allSelectedIds.length > 1 ? ` (+${allSelectedIds.length - 1} supporting staff)` : ""}.`,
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
            meetingMode: values.meetingMode,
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
            title: `Meeting scheduled · ${LEAD_MEETING_MODE_LABELS[values.meetingMode]}`,
            description: `${LEAD_MEETING_MODE_LABELS[values.meetingMode]} booked for ${values.meetingDate} at ${values.meetingTime}${values.meetingLocation ? ` (${values.meetingLocation})` : ""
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
          futureContactDate:
            values.outcome === "IN_FUTURE"
              ? values.futureContactDate || undefined
              : undefined,
          futurePeriodLabel:
            values.outcome === "IN_FUTURE"
              ? values.futurePeriodLabel || undefined
              : undefined,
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
                futureContactDate:
                  values.outcome === "IN_FUTURE"
                    ? values.futureContactDate || undefined
                    : undefined,
                futurePeriodLabel:
                  values.outcome === "IN_FUTURE"
                    ? values.futurePeriodLabel || undefined
                    : undefined,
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
              : values.outcome === "IN_FUTURE" && values.futureContactDate
                ? ` · Future contact scheduled for ${values.futureContactDate}${values.futurePeriodLabel ? ` (${values.futurePeriodLabel})` : ""}`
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
          actionHref:
            values.outcome === "CONVERTED"
              ? "/admin/leads/converted"
              : undefined,
        });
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
          meetingMode: values.meetingMode,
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
              title: `Meeting scheduled · ${LEAD_MEETING_MODE_LABELS[values.meetingMode]}`,
              description: `${values.title} · ${LEAD_MEETING_MODE_LABELS[values.meetingMode]} (${values.meetingDate} at ${values.meetingTime}${values.location ? ` · ${values.location}` : ""}).`,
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
              meetingMode: values.meetingMode,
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
    (
      values: ChangeStatusFormValues,
      options?: { readonly cancelExistingMeetings?: boolean },
    ) => {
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

        const activeMeetingsForLead = prev.meetings.filter(
          (mtg) =>
            mtg.leadId === values.leadId &&
            (mtg.status === "SCHEDULED" || mtg.status === "RESCHEDULED"),
        );

        const isMeetingCompleted =
          !options?.cancelExistingMeetings &&
          (values.status === "MEETING_SCHEDULED" ||
            values.status === "CONVERTED");

        const nextMeetings = prev.meetings.map((mtg): LeadMeetingRecord => {
          if (
            mtg.leadId !== values.leadId ||
            (mtg.status !== "SCHEDULED" && mtg.status !== "RESCHEDULED")
          ) {
            return mtg;
          }
          return {
            ...mtg,
            meetingMode:
              isMeetingCompleted && values.meetingMode
                ? values.meetingMode
                : mtg.meetingMode,
            notes:
              isMeetingCompleted && values.notes?.trim()
                ? values.notes.trim()
                : mtg.notes,
            status: isMeetingCompleted
              ? ("COMPLETED" as const)
              : ("CANCELLED" as const),
            updatedAt: nowIso,
          };
        });

        const baseMs = Date.now();
        const afterIso = new Date(baseMs + 1).toISOString();
        const furtherStepDescription =
          values.notes?.trim() ||
          (values.status === "FOLLOW_UP"
            ? `Follow-up scheduled for ${values.followUpDate} at ${values.followUpTime}.`
            : values.status === "MEETING_SCHEDULED"
              ? `Meeting rescheduled for ${values.meetingDate} at ${values.meetingTime}${
                  values.meetingLocation ? ` (${values.meetingLocation})` : ""
                }.`
              : values.status === "IN_FUTURE"
                ? values.futureContactDate
                  ? `Moved to Future Leads · Contact scheduled for ${values.futureContactDate}${values.futurePeriodLabel ? ` (${values.futurePeriodLabel})` : ""}.`
                  : `Moved to Future Leads (no fixed date set).`
                : `Moved lead from ${previousStatus} to ${values.status}.`);

        const meetingEventEntries: LeadTimelineEvent[] = [];
        if (options?.cancelExistingMeetings || (!isMeetingCompleted && activeMeetingsForLead.length > 0)) {
          const cancelledSummary =
            activeMeetingsForLead.length > 0
              ? activeMeetingsForLead
                  .map(
                    (m) =>
                      `${m.title} (${m.meetingDate} at ${m.meetingTime})`,
                  )
                  .join(", ")
              : `${targetLead.businessName} scheduled meeting`;
          meetingEventEntries.push({
            id: `TL-${baseMs}-mtg-cancelled`,
            leadId: values.leadId,
            type: "meeting_cancelled",
            title: "Meeting Cancelled",
            description: `${cancelledSummary} cancelled.${values.notes?.trim() ? ` Reason: ${values.notes.trim()}` : ""}`,
            actorName,
            timestamp: nowIso,
          });
        } else if (isMeetingCompleted && activeMeetingsForLead.length > 0 && values.status === "CONVERTED") {
          const completedSummary = activeMeetingsForLead
            .map((m) => `${m.title} (${m.meetingDate} at ${m.meetingTime})`)
            .join(", ");
          meetingEventEntries.push({
            id: `TL-${baseMs}-mtg-completed`,
            leadId: values.leadId,
            type: "meeting_completed",
            title: "Meeting Completed",
            description: `${completedSummary} marked completed.${values.notes?.trim() ? ` Summary: ${values.notes.trim()}` : ""}`,
            actorName,
            timestamp: nowIso,
          });
        }

        const nextTimeline: LeadTimelineEvent[] = [
          {
            id: `TL-${baseMs}-status`,
            leadId: values.leadId,
            type: "call_logged",
            title: options?.cancelExistingMeetings
              ? `Further Movement · MEETING_CANCELLED → ${values.status}`
              : `Status changed · ${previousStatus} → ${values.status}`,
            description: furtherStepDescription,
            actorName,
            timestamp: meetingEventEntries.length > 0 ? afterIso : nowIso,
          },
          ...meetingEventEntries,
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
            meetingMode: values.meetingMode,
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
                  futureContactDate:
                    values.status === "IN_FUTURE"
                      ? values.futureContactDate || undefined
                      : undefined,
                  futurePeriodLabel:
                    values.status === "IN_FUTURE"
                      ? values.futurePeriodLabel || undefined
                      : undefined,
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
              : values.status === "IN_FUTURE" && values.futureContactDate
                ? ` · Re-contact ${values.futureContactDate}${values.futurePeriodLabel ? ` (${values.futurePeriodLabel})` : ""}`
                : "";
        if (
          values.status === "CONVERSION_REQUESTED" ||
          values.status === "LOST_REQUESTED"
        ) {
          const activeSess = getActiveSession();
          const existingApprovals = readStorageJson<
            readonly ApprovalRequestRecord[]
          >(CRM_V3_STORAGE_KEYS.approvals, SEED_APPROVAL_REQUESTS).data;
          const reqType =
            values.status === "CONVERSION_REQUESTED"
              ? ("CONVERSION_REQUEST" as const)
              : ("LOST_REQUEST" as const);
          const approvalRec: ApprovalRequestRecord = {
            id: `APR-${Date.now()}`,
            type: reqType,
            leadId: targetLeadSnapshot.id,
            customerName: targetLeadSnapshot.businessName,
            requestedById: activeSess?.employeeId ?? "emp-9",
            requestedByName: activeSess?.fullName ?? "Telecaller",
            assignedEmployeeId: targetLeadSnapshot.assignedEmployeeId,
            title:
              reqType === "CONVERSION_REQUEST"
                ? `Conversion Request — ${targetLeadSnapshot.businessName}`
                : `Lost Lead Request — ${targetLeadSnapshot.businessName}`,
            details:
              values.notes?.trim() ||
              `Submitted by ${activeSess?.fullName ?? "Telecaller"} for Sales Manager review.`,
            status: "PENDING",
            submittedAt: nowIso,
            updatedAt: nowIso,
          };
          writeStorageJson(CRM_V3_STORAGE_KEYS.approvals, [
            approvalRec,
            ...existingApprovals,
          ]);
        }

        notifyCrm({
          title: options?.cancelExistingMeetings
            ? `Meeting Cancelled · ${targetLeadSnapshot.businessName}`
            : values.status === "CONVERTED"
              ? `Moved to Converted · ${targetLeadSnapshot.businessName}`
              : `Status Updated · ${targetLeadSnapshot.businessName}`,
          message: options?.cancelExistingMeetings
            ? `Meeting cancelled → further movement: ${values.status}${suffix}.`
            : values.status === "CONVERTED"
              ? "Moved to Converted. Add quotation details on the Converted page to create the client account."
              : `${previousStatus} → ${values.status}${suffix}.`,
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
          actionHref:
            values.status === "CONVERTED"
              ? "/admin/leads/converted"
              : undefined,
        });
      }
    },
    [getCurrentEmployees, queryClient, updateStore],
  );

  const deleteLeads = useCallback(
    (leadIds: readonly string[]) => {
      const targetIdSet = new Set(leadIds);
      if (targetIdSet.size === 0) {
        return;
      }

      const deletedNames: string[] = [];
      updateStore((prev) => {
        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const expiresAt = new Date(
          nowMs + DELETED_LEAD_RETENTION_MS,
        ).toISOString();

        const targetLeads = prev.leads.filter((lead) =>
          targetIdSet.has(lead.id),
        );
        if (targetLeads.length === 0) {
          return prev;
        }

        const newDeletedRecords: DeletedLeadRecord[] = targetLeads.map(
          (lead) => {
            deletedNames.push(lead.businessName);
            return {
              id: lead.id,
              lead,
              calls: prev.calls.filter((c) => c.leadId === lead.id),
              followUps: prev.followUps.filter((f) => f.leadId === lead.id),
              meetings: prev.meetings.filter((m) => m.leadId === lead.id),
              timeline: prev.timeline.filter((t) => t.leadId === lead.id),
              deletedAt: nowIso,
              expiresAt,
              deletedByName: "Aarav Mehta",
              previousStatus: lead.status,
            };
          },
        );

        const existingDeleted = pruneExpiredDeletedLeads(
          prev.deletedLeads,
          nowMs,
        ).filter((item) => !targetIdSet.has(item.id));

        return {
          ...prev,
          leads: prev.leads.filter((lead) => !targetIdSet.has(lead.id)),
          calls: prev.calls.filter((call) => !targetIdSet.has(call.leadId)),
          followUps: prev.followUps.filter(
            (fu) => !targetIdSet.has(fu.leadId),
          ),
          meetings: prev.meetings.filter(
            (mtg) => !targetIdSet.has(mtg.leadId),
          ),
          timeline: prev.timeline.filter(
            (event) => !targetIdSet.has(event.leadId),
          ),
          deletedLeads: [...newDeletedRecords, ...existingDeleted],
        };
      });

      if (deletedNames.length > 0) {
        notifyCrm({
          title:
            deletedNames.length === 1
              ? `Lead Deleted · ${deletedNames[0]}`
              : `${deletedNames.length} Leads Deleted`,
          message:
            "Moved to 7-day Deleted History. Restore any time within 7 days.",
          tone: "warning",
          category: "lead_crud",
          actionLabel: "Open Restore Page",
          actionHref: "/admin/leads/deleted",
        });
      }
    },
    [updateStore],
  );

  const restoreDeletedLeads = useCallback(
    (leadIds: readonly string[]) => {
      const targetIdSet = new Set(leadIds);
      if (targetIdSet.size === 0) {
        return;
      }

      const restoredNames: string[] = [];
      updateStore((prev) => {
        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const activeTrash = pruneExpiredDeletedLeads(prev.deletedLeads, nowMs);
        const toRestore = activeTrash.filter((item) =>
          targetIdSet.has(item.id),
        );
        if (toRestore.length === 0) {
          return prev;
        }

        const restoredLeadItems: LeadRecord[] = [];
        let nextCalls = [...prev.calls];
        let nextFollowUps = [...prev.followUps];
        let nextMeetings = [...prev.meetings];
        let nextTimeline = [...prev.timeline];

        for (const item of toRestore) {
          restoredNames.push(item.lead.businessName);
          restoredLeadItems.push({
            ...item.lead,
            updatedAt: nowIso,
            lastActivityAt: nowIso,
          });
          nextCalls = mergeUniqueById(nextCalls, item.calls);
          nextFollowUps = mergeUniqueById(nextFollowUps, item.followUps);
          nextMeetings = mergeUniqueById(nextMeetings, item.meetings);
          const restoredEvent: LeadTimelineEvent = {
            id: `EVT-RESTORE-${item.id}-${nowMs}`,
            leadId: item.id,
            type: "lead_restored",
            title: "Lead Restored from Deleted History",
            description: `Restored ${item.lead.businessName} (${item.previousStatus}) within 7-day retention window.`,
            actorName: "Aarav Mehta",
            timestamp: nowIso,
          };
          nextTimeline = mergeUniqueById(nextTimeline, [
            restoredEvent,
            ...item.timeline,
          ]);
        }

        return {
          ...prev,
          leads: mergeUniqueById(restoredLeadItems, prev.leads),
          calls: nextCalls,
          followUps: nextFollowUps,
          meetings: nextMeetings,
          timeline: nextTimeline,
          deletedLeads: activeTrash.filter(
            (item) => !targetIdSet.has(item.id),
          ),
        };
      });

      if (restoredNames.length > 0) {
        notifyCrm({
          title:
            restoredNames.length === 1
              ? `Lead Restored · ${restoredNames[0]}`
              : `${restoredNames.length} Leads Restored`,
          message: "Restored to All Leads with full call, follow-up, and meeting history.",
          tone: "success",
          category: "lead_crud",
          actionLabel: "View All Leads",
          actionHref: "/admin/leads",
        });
      }
    },
    [updateStore],
  );

  const permanentlyDeleteLeads = useCallback(
    (leadIds: readonly string[]) => {
      const targetIdSet = new Set(leadIds);
      if (targetIdSet.size === 0) {
        return;
      }

      updateStore((prev) => {
        const nowMs = Date.now();
        const activeTrash = pruneExpiredDeletedLeads(prev.deletedLeads, nowMs);
        return {
          ...prev,
          deletedLeads: activeTrash.filter(
            (item) => !targetIdSet.has(item.id),
          ),
        };
      });

      notifyCrm({
        title: "Deleted Permanently",
        message: `${leadIds.length} lead${leadIds.length === 1 ? "" : "s"} permanently removed from Deleted History.`,
        tone: "info",
        category: "lead_crud",
      });
    },
    [updateStore],
  );

  const activeDeletedLeads = useMemo(() => {
    const cutoffMs = Date.parse(`${referenceDate}T00:00:00.000Z`);
    return pruneExpiredDeletedLeads(
      data.deletedLeads,
      Number.isFinite(cutoffMs) ? cutoffMs : 0,
    ).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  }, [data.deletedLeads, referenceDate]);

  return {
    leads: data.leads,
    deletedLeads: activeDeletedLeads,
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
    deleteLeads,
    restoreDeletedLeads,
    permanentlyDeleteLeads,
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
