"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { initialEmployeeRecords } from "@/data/employees";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import {
  getCurrentLocalDateTimeClock,
  SSR_DEFAULT_LOCAL_CLOCK,
  type LocalDateTimeClock,
} from "@/features/follow-ups/utils/follow-up.utils";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import type {
  LeadManagementPriority,
  LeadManagementStoreData,
} from "@/features/leads/types/lead.types";
import { SEED_EMPLOYEES, SEED_PIPELINE_STORE } from "@/data/seed-v3";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import {
  EMPLOYEES_WORKSPACE_KEY,
  LEADS_WORKSPACE_KEY,
  PIPELINE_WORKSPACE_KEY,
} from "@/lib/workspace-keys";

function getStoredPipelineWorkspace(): PipelineWorkspaceStore {
  ensureCrmV3Bootstrapped();
  return readStorageJson<PipelineWorkspaceStore>(
    CRM_V3_STORAGE_KEYS.pipeline,
    SEED_PIPELINE_STORE,
  ).data;
}

function getStoredPipelineEmployees(): readonly EmployeeRecord[] {
  ensureCrmV3Bootstrapped();
  return readStorageJson<readonly EmployeeRecord[]>(
    CRM_V3_STORAGE_KEYS.employees,
    SEED_EMPLOYEES,
  ).data;
}
import { notifyCrm } from "@/stores/notification-store";
import type { OpportunityValueFormValues } from "../schemas/opportunity.schema";
import type {
  PipelineEnrichedOpportunity,
  PipelineStageTransitionEvent,
  PipelineWorkspaceStore,
  SalesPipelineStage,
  StageTransitionValidationResult,
} from "../types/pipeline.types";
import {
  computePipelineOverviewStats,
  computePipelineValueSummary,
  createDefaultOpportunityOverride,
  enrichPipelineOpportunities,
  formatInrCurrency,
  getInitialPipelineWorkspaceData,
  PIPELINE_STAGE_CONFIG,
  validateStageTransition,
} from "../utils/pipeline.utils";

const emptySubscribe = () => () => {};

export interface MoveOpportunityStageInput {
  readonly leadId: string;
  readonly toStage: SalesPipelineStage;
  readonly allowAdminReopen?: boolean;
  readonly note?: string;
  readonly actorName?: string;
}

export interface MoveOpportunityStageResult {
  readonly ok: boolean;
  readonly error: string | null;
  readonly validation: StageTransitionValidationResult;
}

export function usePipeline() {
  const queryClient = useQueryClient();
  const leadsMgmt = useLeadsManagement();

  const clientClockKey = useSyncExternalStore(
    emptySubscribe,
    () => {
      const c = getCurrentLocalDateTimeClock();
      return `${c.dateStr}|${c.timeStr}`;
    },
    () =>
      `${SSR_DEFAULT_LOCAL_CLOCK.dateStr}|${SSR_DEFAULT_LOCAL_CLOCK.timeStr}`,
  );

  const clock = useMemo<LocalDateTimeClock>(() => {
    const [dateStr, timeStr] = clientClockKey.split("|");
    return {
      dateStr: dateStr || SSR_DEFAULT_LOCAL_CLOCK.dateStr,
      timeStr: timeStr || SSR_DEFAULT_LOCAL_CLOCK.timeStr,
    };
  }, [clientClockKey]);

  const { data: employeeRecords = SEED_EMPLOYEES } = useQuery<
    readonly EmployeeRecord[]
  >({
    queryKey: EMPLOYEES_WORKSPACE_KEY,
    queryFn: async () => getStoredPipelineEmployees(),
    initialData: getStoredPipelineEmployees,
    staleTime: Infinity,
  });

  const { data: pipelineStore = SEED_PIPELINE_STORE } =
    useQuery<PipelineWorkspaceStore>({
      queryKey: PIPELINE_WORKSPACE_KEY,
      queryFn: async () => getStoredPipelineWorkspace(),
      initialData: getStoredPipelineWorkspace,
      staleTime: Infinity,
    });

  const opportunities = useMemo<readonly PipelineEnrichedOpportunity[]>(
    () =>
      enrichPipelineOpportunities({
        leads: leadsMgmt.leads,
        employees: employeeRecords,
        calls: leadsMgmt.calls,
        followUps: leadsMgmt.followUps,
        meetings: leadsMgmt.meetings,
        workspace: pipelineStore,
        clock,
      }),
    [
      clock,
      employeeRecords,
      leadsMgmt.calls,
      leadsMgmt.followUps,
      leadsMgmt.leads,
      leadsMgmt.meetings,
      pipelineStore,
    ],
  );

  const overviewStats = useMemo(
    () => computePipelineOverviewStats(opportunities),
    [opportunities],
  );

  const valueSummary = useMemo(
    () => computePipelineValueSummary(opportunities),
    [opportunities],
  );

  const moveOpportunityStage = useCallback(
    (input: MoveOpportunityStageInput): MoveOpportunityStageResult => {
      const target = opportunities.find((item) => item.leadId === input.leadId);
      if (!target) {
        return {
          ok: false,
          error: "Opportunity record was not found.",
          validation: {
            valid: false,
            requiresConfirmation: false,
            isReopen: false,
            canReopen: false,
            reason: "Opportunity record was not found.",
          },
        };
      }

      const validation = validateStageTransition(
        target.salesStage,
        input.toStage,
        {
          allowAdminReopen: input.allowAdminReopen,
          reasonNote: input.note,
        },
      );

      if (!validation.valid) {
        return {
          ok: false,
          error: validation.reason ?? "Invalid stage transition.",
          validation,
        };
      }

      const nowIso = new Date().toISOString();
      const nextStageConfig = PIPELINE_STAGE_CONFIG[input.toStage];
      const nextProbability =
        input.toStage === "CONVERTED"
          ? 100
          : input.toStage === "LOST"
            ? 0
            : nextStageConfig.defaultProbability;

      const historyEvent: PipelineStageTransitionEvent = {
        id: `PST-${Date.now()}`,
        leadId: target.leadId,
        fromStage: target.salesStage,
        toStage: input.toStage,
        changedAt: nowIso,
        changedBy: input.actorName ?? target.assignedEmployeeName ?? "Admin",
        note: input.note?.trim() || undefined,
        isReopen: validation.isReopen || undefined,
      };

      queryClient.setQueryData<PipelineWorkspaceStore>(
        PIPELINE_WORKSPACE_KEY,
        (prev) => {
          const base = prev ?? getInitialPipelineWorkspaceData();
          const currentOverride =
            base.overrides[target.leadId] ??
            createDefaultOpportunityOverride(target.lead, target.calls);

          const next: PipelineWorkspaceStore = {
            ...base,
            overrides: {
              ...base.overrides,
              [target.leadId]: {
                ...currentOverride,
                stage: input.toStage,
                probabilityPct: nextProbability,
                closingNote: input.note?.trim() || currentOverride.closingNote,
                lastStageUpdatedAt: nowIso,
                updatedAt: nowIso,
              },
            },
            stageHistory: [historyEvent, ...base.stageHistory],
          };
          writeStorageJson(CRM_V3_STORAGE_KEYS.pipeline, next);
          return next;
        },
      );

      const fromLabel = PIPELINE_STAGE_CONFIG[target.salesStage].label;
      const toLabel = nextStageConfig.label;

      if (input.toStage === "CONVERTED") {
        notifyCrm({
          title: "Deal Converted",
          message: `${target.companyName} (${target.opportunityId}) moved to Converted (${formatInrCurrency(target.dealValueInr)}).`,
          tone: "success",
          category: "sales_pipeline",
          actionHref: "/admin/leads/converted",
        });
      } else if (input.toStage === "LOST") {
        notifyCrm({
          title: "Opportunity Marked Lost",
          message: `${target.companyName} (${target.opportunityId}) marked Lost from ${fromLabel}.`,
          tone: "warning",
          category: "sales_pipeline",
        });
      } else if (validation.isReopen) {
        notifyCrm({
          title: "Opportunity Reopened",
          message: `${target.companyName} reopened from ${fromLabel} to ${toLabel}.`,
          tone: "info",
          category: "sales_pipeline",
        });
      } else {
        notifyCrm({
          title: "Pipeline Stage Updated",
          message: `${target.companyName} moved from ${fromLabel} to ${toLabel}.`,
          tone: "info",
          category: "sales_pipeline",
        });
      }

      return { ok: true, error: null, validation };
    },
    [opportunities, queryClient],
  );

  const updateOpportunityDetails = useCallback(
    (leadId: string, values: OpportunityValueFormValues) => {
      const target = opportunities.find((item) => item.leadId === leadId);
      if (!target) {
        return;
      }

      const nextValue = Math.round(Number(values.dealValueInr));
      const nextProbability = Math.round(Number(values.probabilityPct));
      const nextClosingDate = values.expectedClosingDate.trim();
      const closingDateChanged =
        nextClosingDate !== target.expectedClosingDate;
      const dealValueChanged = nextValue !== target.dealValueInr;
      const nowIso = new Date().toISOString();

      queryClient.setQueryData<PipelineWorkspaceStore>(
        PIPELINE_WORKSPACE_KEY,
        (prev) => {
          const base = prev ?? getInitialPipelineWorkspaceData();
          const currentOverride =
            base.overrides[leadId] ??
            createDefaultOpportunityOverride(target.lead, target.calls);

          const next: PipelineWorkspaceStore = {
            ...base,
            overrides: {
              ...base.overrides,
              [leadId]: {
                ...currentOverride,
                dealValueInr: nextValue,
                probabilityPct: nextProbability,
                expectedClosingDate: nextClosingDate,
                contactEmail: values.contactEmail.trim() || undefined,
                closingNote: values.closingNote.trim() || undefined,
                updatedAt: nowIso,
              },
            },
          };
          writeStorageJson(CRM_V3_STORAGE_KEYS.pipeline, next);
          return next;
        },
      );

      if (values.priority !== target.priority) {
        queryClient.setQueryData<LeadManagementStoreData>(
          LEADS_WORKSPACE_KEY,
          (prev) => {
            if (!prev) {
              return prev;
            }
            return {
              ...prev,
              leads: prev.leads.map((lead) =>
                lead.id === leadId
                  ? { ...lead, priority: values.priority, updatedAt: nowIso }
                  : lead,
              ),
            };
          },
        );
      }

      if (dealValueChanged && closingDateChanged) {
        notifyCrm({
          title: "Opportunity Value & Closing Date Updated",
          message: `${target.companyName} updated to ${formatInrCurrency(nextValue)} (${nextProbability}%) · target close ${nextClosingDate}.`,
          tone: "success",
          category: "sales_pipeline",
        });
      } else if (closingDateChanged && !dealValueChanged) {
        notifyCrm({
          title: "Expected Closing Date Updated",
          message: `${target.companyName} closing target set to ${nextClosingDate}.`,
          tone: "info",
          category: "sales_pipeline",
        });
      } else {
        notifyCrm({
          title: "Deal Value Updated",
          message: `${target.companyName} deal value updated to ${formatInrCurrency(nextValue)} (${nextProbability}% probability).`,
          tone: "success",
          category: "sales_pipeline",
        });
      }
    },
    [opportunities, queryClient],
  );

  const updateOpportunityPriority = useCallback(
    (leadId: string, priority: LeadManagementPriority) => {
      const target = opportunities.find((item) => item.leadId === leadId);
      if (!target || target.priority === priority) {
        return;
      }

      const nowIso = new Date().toISOString();
      queryClient.setQueryData<LeadManagementStoreData>(
        LEADS_WORKSPACE_KEY,
        (prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            leads: prev.leads.map((lead) =>
              lead.id === leadId ? { ...lead, priority, updatedAt: nowIso } : lead,
            ),
          };
        },
      );

      notifyCrm({
        title: "Opportunity Priority Updated",
        message: `${target.companyName} priority set to ${priority}.`,
        tone: "info",
        category: "sales_pipeline",
      });
    },
    [opportunities, queryClient],
  );

  return {
    opportunities,
    leads: leadsMgmt.leads,
    leadEmployees: leadsMgmt.employees,
    followUps: leadsMgmt.followUps,
    meetings: leadsMgmt.meetings,
    employees: employeeRecords,
    overviewStats,
    valueSummary,
    clock,
    isLoading: leadsMgmt.isLoading,
    moveOpportunityStage,
    updateOpportunityDetails,
    updateOpportunityPriority,
    logCallActivity: leadsMgmt.logCallActivity,
    changeLeadStatus: leadsMgmt.changeLeadStatus,
    assignLeads: leadsMgmt.assignLeads,
  };
}

