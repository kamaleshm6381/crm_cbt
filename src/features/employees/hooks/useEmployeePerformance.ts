"use client";

import { useMemo, useState } from "react";
import type {
  LeadCallRecord,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
} from "@/features/leads/types/lead.types";
import type {
  EmployeeEnrichedRow,
  EmployeePerformanceDateFilter,
  EmployeeRecord,
} from "../types/employee.types";
import { computeEmployeePerformanceMetrics } from "../utils/employee.utils";

export const DEFAULT_EMPLOYEE_PERFORMANCE_FILTER: EmployeePerformanceDateFilter =
  {
    preset: "this_month",
    customFrom: "2026-11-01",
    customTo: "2026-11-11",
  };

export function useEmployeePerformance(input: {
  readonly employees: readonly EmployeeRecord[];
  readonly leads: readonly LeadRecord[];
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
}) {
  const [dateFilter, setDateFilter] = useState<EmployeePerformanceDateFilter>(
    DEFAULT_EMPLOYEE_PERFORMANCE_FILTER,
  );

  const performanceRows: readonly EmployeeEnrichedRow[] = useMemo(
    () =>
      input.employees.map((employee) => ({
        employee,
        metrics: computeEmployeePerformanceMetrics(
          employee,
          input.leads,
          input.calls,
          input.followUps,
          input.meetings,
          dateFilter,
        ),
      })),
    [
      dateFilter,
      input.calls,
      input.employees,
      input.followUps,
      input.leads,
      input.meetings,
    ],
  );

  const summary = useMemo(() => {
    const callsCompleted = performanceRows.reduce(
      (sum, row) => sum + row.metrics.callsCompleted,
      0,
    );
    const leadsAssigned = performanceRows.reduce(
      (sum, row) => sum + row.metrics.assignedLeads,
      0,
    );
    const leadsContacted = performanceRows.reduce(
      (sum, row) => sum + row.metrics.leadsContacted,
      0,
    );
    const meetingsScheduled = performanceRows.reduce(
      (sum, row) =>
        sum + row.metrics.meetingsScheduled + row.metrics.meetingsCompleted,
      0,
    );
    const convertedLeads = performanceRows.reduce(
      (sum, row) => sum + row.metrics.convertedLeads,
      0,
    );
    const conversionPct =
      leadsAssigned > 0
        ? Math.round((convertedLeads / leadsAssigned) * 1000) / 10
        : 0;
    const avgTargetAchievementPct =
      performanceRows.length > 0
        ? Math.round(
            performanceRows.reduce(
              (sum, row) => sum + row.metrics.overallTargetPct,
              0,
            ) / performanceRows.length,
          )
        : 0;

    return {
      callsCompleted,
      leadsAssigned,
      leadsContacted,
      meetingsScheduled,
      convertedLeads,
      conversionPct,
      avgTargetAchievementPct,
    };
  }, [performanceRows]);

  const chartData = useMemo(
    () =>
      performanceRows.map(({ employee, metrics }) => ({
        name: employee.name.split(" ")[0] ?? employee.name,
        fullName: employee.name,
        assignedLeads: metrics.assignedLeads,
        leadsContacted: metrics.leadsContacted,
        convertedLeads: metrics.convertedLeads,
        callsCompleted: metrics.callsCompleted,
        callTarget: employee.monthlyCallTarget,
        targetAchievementPct: metrics.overallTargetPct,
      })),
    [performanceRows],
  );

  return {
    dateFilter,
    setDateFilter,
    performanceRows,
    summary,
    chartData,
  };
}

