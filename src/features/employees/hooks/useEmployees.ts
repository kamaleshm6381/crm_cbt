"use client";

import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { initialEmployeeRecords } from "@/data/employees";
import {
  leadManagementCallActivities,
  leadManagementFollowUps,
  leadManagementLeads,
  leadManagementMeetings,
  leadManagementTimelineEvents,
} from "@/data/leads";
import type { LeadManagementStoreData } from "@/features/leads/types/lead.types";
import { getInitials } from "@/lib/formatters";
import {
  EMPLOYEES_WORKSPACE_KEY,
  LEADS_WORKSPACE_KEY,
} from "@/lib/workspace-keys";
import { notifyCrm } from "@/stores/notification-store";
import type {
  EmployeeFormValues,
  EmployeeTargetsFormValues,
} from "../schemas/employee.schema";
import type {
  EmployeeActivityItem,
  EmployeeEnrichedRow,
  EmployeeOverviewStats,
  EmployeeRecord,
} from "../types/employee.types";
import {
  buildEmployeeActivityHistory,
  computeEmployeePerformanceMetrics,
  generateNextEmployeeId,
  toLeadEmployee,
} from "../utils/employee.utils";

function getInitialLeadsDataSnapshot(): LeadManagementStoreData {
  return {
    leads: leadManagementLeads,
    employees: initialEmployeeRecords.map(toLeadEmployee),
    calls: leadManagementCallActivities,
    followUps: leadManagementFollowUps,
    meetings: leadManagementMeetings,
    timeline: leadManagementTimelineEvents,
  };
}

import { SEED_EMPLOYEES } from "@/data/seed-v3";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";

function getStoredEmployees(): readonly EmployeeRecord[] {
  ensureCrmV3Bootstrapped();
  return readStorageJson<readonly EmployeeRecord[]>(
    CRM_V3_STORAGE_KEYS.employees,
    SEED_EMPLOYEES,
  ).data;
}

export function useEmployees() {
  const queryClient = useQueryClient();

  const { data: employees = SEED_EMPLOYEES } = useQuery({
    queryKey: EMPLOYEES_WORKSPACE_KEY,
    queryFn: () =>
      queryClient.getQueryData<readonly EmployeeRecord[]>(
        EMPLOYEES_WORKSPACE_KEY,
      ) ?? getStoredEmployees(),
    staleTime: Infinity,
  });

  const { data: leadsWorkspace = getInitialLeadsDataSnapshot() } = useQuery({
    queryKey: LEADS_WORKSPACE_KEY,
    queryFn: () =>
      queryClient.getQueryData<LeadManagementStoreData>(LEADS_WORKSPACE_KEY) ??
      getInitialLeadsDataSnapshot(),
    staleTime: Infinity,
  });

  const isLoading = false;

  const updateEmployeesStore = useCallback(
    (
      updater: (prev: readonly EmployeeRecord[]) => readonly EmployeeRecord[],
    ) => {
      queryClient.setQueryData<readonly EmployeeRecord[]>(
        EMPLOYEES_WORKSPACE_KEY,
        (current) => {
          const next = updater(current ?? getStoredEmployees());
          writeStorageJson(CRM_V3_STORAGE_KEYS.employees, next);
          return next;
        },
      );
    },
    [queryClient],
  );

  const enrichedEmployees: readonly EmployeeEnrichedRow[] = useMemo(
    () =>
      employees.map((employee) => ({
        employee,
        metrics: computeEmployeePerformanceMetrics(
          employee,
          leadsWorkspace.leads,
          leadsWorkspace.calls,
          leadsWorkspace.followUps,
          leadsWorkspace.meetings,
        ),
      })),
    [
      employees,
      leadsWorkspace.calls,
      leadsWorkspace.followUps,
      leadsWorkspace.leads,
      leadsWorkspace.meetings,
    ],
  );

  const activeEmployees = useMemo(
    () => employees.filter((emp) => emp.status === "ACTIVE"),
    [employees],
  );

  const overviewStats: EmployeeOverviewStats = useMemo(() => {
    const totalEmployees = employees.length;
    const activeCount = employees.filter(
      (emp) => emp.status === "ACTIVE",
    ).length;
    const inactiveCount = totalEmployees - activeCount;

    const totalAssignedLeads = enrichedEmployees.reduce(
      (sum, row) => sum + row.metrics.assignedLeads,
      0,
    );

    const totalRateSum = enrichedEmployees.reduce(
      (sum, row) => sum + row.metrics.conversionRate,
      0,
    );
    const averageConversionRate =
      totalEmployees > 0
        ? Math.round((totalRateSum / totalEmployees) * 10) / 10
        : 0;

    const activeSharePct =
      totalEmployees > 0
        ? Math.round((activeCount / totalEmployees) * 100)
        : 0;

    return {
      totalEmployees,
      activeEmployees: activeCount,
      inactiveEmployees: inactiveCount,
      totalAssignedLeads,
      averageConversionRate,
      activeSharePct,
    };
  }, [employees, enrichedEmployees]);

  const getEmployeeActivity = useCallback(
    (employee: EmployeeRecord): readonly EmployeeActivityItem[] =>
      buildEmployeeActivityHistory(
        employee,
        leadsWorkspace.leads,
        leadsWorkspace.calls,
        leadsWorkspace.followUps,
        leadsWorkspace.meetings,
        leadsWorkspace.timeline,
      ),
    [
      leadsWorkspace.calls,
      leadsWorkspace.followUps,
      leadsWorkspace.leads,
      leadsWorkspace.meetings,
      leadsWorkspace.timeline,
    ],
  );

  const createEmployee = useCallback(
    (values: EmployeeFormValues) => {
      const nowIso = new Date().toISOString();
      let createdId = "";

      updateEmployeesStore((prev) => {
        createdId = generateNextEmployeeId(prev);
        const record: EmployeeRecord = {
          id: createdId,
          employeeCode: values.employeeCode,
          name: values.fullName,
          email: values.email.trim().toLowerCase(),
          phone: values.phone.trim(),
          designation: values.designation,
          department: values.department,
          joiningDate: values.joiningDate,
          status: values.status,
          initials: getInitials(values.fullName),
          monthlyLeadTarget: Number(values.monthlyLeadTarget),
          monthlyCallTarget: Number(values.monthlyCallTarget),
          monthlyConversionTarget: 3,
          monthlyMeetingTarget: 4,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return [record, ...prev];
      });

      notifyCrm({
        title: "Employee Added",
        message: `${values.fullName} (${values.employeeCode}) added to ${values.department}.`,
        tone: "success",
        category: "employee",
        actionLabel: "View Employees",
        actionHref: "/admin/employees",
      });

      return createdId;
    },
    [updateEmployeesStore],
  );

  const updateEmployee = useCallback(
    (employeeId: string, values: EmployeeFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<readonly EmployeeRecord[]>(
          EMPLOYEES_WORKSPACE_KEY,
        ) ?? initialEmployeeRecords;
      const existing = snapshot.find((item) => item.id === employeeId);
      if (!existing) {
        return;
      }

      updateEmployeesStore((prev) =>
        prev.map((emp) =>
          emp.id === employeeId
            ? {
                ...emp,
                name: values.fullName,
                email: values.email.trim().toLowerCase(),
                phone: values.phone.trim(),
                designation: values.designation,
                department: values.department,
                joiningDate: values.joiningDate,
                status: values.status,
                initials: getInitials(values.fullName),
                monthlyLeadTarget: Number(values.monthlyLeadTarget),
                monthlyCallTarget: Number(values.monthlyCallTarget),
                updatedAt: nowIso,
              }
            : emp,
        ),
      );

      notifyCrm({
        title: "Employee Updated",
        message: `Saved profile changes for ${values.fullName} (${existing.employeeCode}).`,
        tone: "info",
        category: "employee",
      });
    },
    [queryClient, updateEmployeesStore],
  );

  const toggleEmployeeStatus = useCallback(
    (employeeId: string) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<readonly EmployeeRecord[]>(
          EMPLOYEES_WORKSPACE_KEY,
        ) ?? initialEmployeeRecords;
      const existing = snapshot.find((item) => item.id === employeeId);
      if (!existing) {
        return;
      }

      const nextStatus = existing.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      const assignedCount = leadsWorkspace.leads.filter(
        (lead) => lead.assignedEmployeeId === employeeId,
      ).length;

      updateEmployeesStore((prev) =>
        prev.map((emp) =>
          emp.id === employeeId
            ? { ...emp, status: nextStatus, updatedAt: nowIso }
            : emp,
        ),
      );

      if (nextStatus === "ACTIVE") {
        notifyCrm({
          title: "Employee Activated",
          message: `${existing.name} (${existing.employeeCode}) is now Active and available for new lead assignments.`,
          tone: "success",
          category: "employee",
        });
      } else {
        notifyCrm({
          title: "Employee Deactivated",
          message: `${existing.name} (${existing.employeeCode}) set to Inactive. ${assignedCount} existing assigned lead${assignedCount === 1 ? " remains" : "s remain"} preserved.`,
          tone: "warning",
          category: "employee",
        });
      }
    },
    [leadsWorkspace.leads, queryClient, updateEmployeesStore],
  );

  const deleteEmployee = useCallback(
    (employeeId: string) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<readonly EmployeeRecord[]>(
          EMPLOYEES_WORKSPACE_KEY,
        ) ?? initialEmployeeRecords;
      const existing = snapshot.find((item) => item.id === employeeId);
      if (!existing) {
        return;
      }

      updateEmployeesStore((prev) =>
        prev.filter((emp) => emp.id !== employeeId),
      );

      // Cleanly clear ownership if assigned leads reference the deleted profile
      const currentLeads =
        queryClient.getQueryData<LeadManagementStoreData>(
          LEADS_WORKSPACE_KEY,
        ) ?? getInitialLeadsDataSnapshot();
      const affectedLeads = currentLeads.leads.filter(
        (lead) => lead.assignedEmployeeId === employeeId,
      );

      if (affectedLeads.length > 0) {
        queryClient.setQueryData<LeadManagementStoreData>(
          LEADS_WORKSPACE_KEY,
          (prev) => {
            const store = prev ?? getInitialLeadsDataSnapshot();
            const unassignEvents = affectedLeads.map((lead, idx) => ({
              id: `TL-${Date.now()}-empdel-${idx}`,
              leadId: lead.id,
              type: "assignment_changed" as const,
              title: "Lead moved to Unassigned",
              description: `Previous owner ${existing.name} was removed from Employee Management.`,
              actorName: "System",
              timestamp: nowIso,
            }));

            return {
              ...store,
              leads: store.leads.map((lead) =>
                lead.assignedEmployeeId === employeeId
                  ? {
                      ...lead,
                      assignedEmployeeId: undefined,
                      updatedAt: nowIso,
                    }
                  : lead,
              ),
              timeline: [...unassignEvents, ...store.timeline],
            };
          },
        );
      }

      notifyCrm({
        title: "Employee Deleted",
        message: `Removed ${existing.name} (${existing.employeeCode})${
          affectedLeads.length > 0
            ? ` · ${affectedLeads.length} lead${affectedLeads.length === 1 ? "" : "s"} moved to Unassigned`
            : ""
        }.`,
        tone: "warning",
        category: "employee",
      });
    },
    [queryClient, updateEmployeesStore],
  );

  const updateEmployeeTargets = useCallback(
    (employeeId: string, values: EmployeeTargetsFormValues) => {
      const nowIso = new Date().toISOString();
      const snapshot =
        queryClient.getQueryData<readonly EmployeeRecord[]>(
          EMPLOYEES_WORKSPACE_KEY,
        ) ?? initialEmployeeRecords;
      const existing = snapshot.find((item) => item.id === employeeId);
      if (!existing) {
        return;
      }

      updateEmployeesStore((prev) =>
        prev.map((emp) =>
          emp.id === employeeId
            ? {
                ...emp,
                monthlyLeadTarget: Number(values.monthlyLeadTarget),
                monthlyCallTarget: Number(values.monthlyCallTarget),
                monthlyConversionTarget: Number(
                  values.monthlyConversionTarget,
                ),
                monthlyMeetingTarget: Number(values.monthlyMeetingTarget),
                updatedAt: nowIso,
              }
            : emp,
        ),
      );

      notifyCrm({
        title: "Employee Targets Updated",
        message: `Updated monthly targets for ${existing.name} (${values.monthlyLeadTarget} leads · ${values.monthlyCallTarget} calls).`,
        tone: "success",
        category: "employee",
      });
    },
    [queryClient, updateEmployeesStore],
  );

  return {
    employees,
    activeEmployees,
    enrichedEmployees,
    leads: leadsWorkspace.leads,
    calls: leadsWorkspace.calls,
    followUps: leadsWorkspace.followUps,
    meetings: leadsWorkspace.meetings,
    timeline: leadsWorkspace.timeline,
    overviewStats,
    isLoading,
    getEmployeeActivity,
    createEmployee,
    updateEmployee,
    toggleEmployeeStatus,
    deleteEmployee,
    updateEmployeeTargets,
  };
}

