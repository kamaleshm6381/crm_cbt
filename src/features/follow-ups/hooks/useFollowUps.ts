"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { initialEmployeeRecords } from "@/data/employees";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { EMPLOYEES_WORKSPACE_KEY } from "@/lib/workspace-keys";
import { notifyCrm } from "@/stores/notification-store";
import type {
  FollowUpComputedStatus,
  FollowUpEnrichedRow,
} from "../types/follow-up.types";
import {
  buildEmployeeFollowUpSummaries,
  computeFollowUpOverviewStats,
  enrichFollowUps,
  getCurrentLocalDateTimeClock,
  SSR_DEFAULT_LOCAL_CLOCK,
  type LocalDateTimeClock,
} from "../utils/follow-up.utils";

const emptySubscribe = () => () => { };
const notifiedOverdueScheduleKeys = new Set<string>();

export function detectAndNotifyNewlyOverdueFollowUps(
  previousMap: ReadonlyMap<string, FollowUpComputedStatus> | null,
  currentRows: readonly FollowUpEnrichedRow[],
  notifiedSet: Set<string> = notifiedOverdueScheduleKeys,
  notify: typeof notifyCrm = notifyCrm,
): Map<string, FollowUpComputedStatus> {
  const nextMap = new Map<string, FollowUpComputedStatus>();

  for (const row of currentRows) {
    nextMap.set(row.followUp.id, row.computedStatus);

    if (!previousMap) {
      continue;
    }

    const prevStatus = previousMap.get(row.followUp.id);
    if (prevStatus === "PENDING" && row.computedStatus === "OVERDUE") {
      const scheduleKey = `${row.followUp.id}|${row.followUp.followUpDate}|${row.followUp.followUpTime}`;
      if (!notifiedSet.has(scheduleKey)) {
        notifiedSet.add(scheduleKey);
        notify({
          title: "Follow-up Overdue",
          message: `${row.followUp.title} (${row.companyName}) passed scheduled time (${row.followUp.followUpDate} ${row.followUp.followUpTime}).`,
          tone: "warning",
          category: "follow_up",
        });
      }
    }
  }

  return nextMap;
}

export function useFollowUps() {
  const queryClient = useQueryClient();
  const leadsMgmt = useLeadsManagement();

  const clientClockKey = useSyncExternalStore(
    emptySubscribe,
    () => {
      const c = getCurrentLocalDateTimeClock();
      return `${c.dateStr}|${c.timeStr}`;
    },
    () => `${SSR_DEFAULT_LOCAL_CLOCK.dateStr}|${SSR_DEFAULT_LOCAL_CLOCK.timeStr}`,
  );

  const [tickedClock, setTickedClock] = useState<LocalDateTimeClock | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTickedClock(getCurrentLocalDateTimeClock());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const clock: LocalDateTimeClock = useMemo(() => {
    if (tickedClock) {
      return tickedClock;
    }
    const [dateStr, timeStr] = clientClockKey.split("|");
    return {
      dateStr: dateStr || SSR_DEFAULT_LOCAL_CLOCK.dateStr,
      timeStr: timeStr || SSR_DEFAULT_LOCAL_CLOCK.timeStr,
    };
  }, [clientClockKey, tickedClock]);

  const { data: employeeRecords = initialEmployeeRecords } = useQuery({
    queryKey: EMPLOYEES_WORKSPACE_KEY,
    queryFn: () =>
      queryClient.getQueryData<readonly EmployeeRecord[]>(
        EMPLOYEES_WORKSPACE_KEY,
      ) ?? initialEmployeeRecords,
    staleTime: Infinity,
  });

  const allEnrichedFollowUps = useMemo(
    () =>
      enrichFollowUps(
        leadsMgmt.followUps,
        leadsMgmt.leads,
        employeeRecords,
        leadsMgmt.calls,
        clock,
      ),
    [
      clock,
      employeeRecords,
      leadsMgmt.calls,
      leadsMgmt.followUps,
      leadsMgmt.leads,
    ],
  );

  // Follow-up Management only displays active follow-up and rescheduled follow-up items;
  // completed/cancelled follow-ups and leads that moved to another stage are excluded.
  const enrichedFollowUps = useMemo(
    () =>
      allEnrichedFollowUps.filter((row) => {
        if (row.followUp.status !== "PENDING") {
          return false;
        }
        if (row.lead && row.lead.status !== "FOLLOW_UP") {
          return false;
        }
        return true;
      }),
    [allEnrichedFollowUps],
  );

  const prevStatusMapRef = useRef<Map<string, FollowUpComputedStatus> | null>(
    null,
  );

  useEffect(() => {
    prevStatusMapRef.current = detectAndNotifyNewlyOverdueFollowUps(
      prevStatusMapRef.current,
      enrichedFollowUps,
    );
  }, [enrichedFollowUps]);

  const overviewStats = useMemo(
    () =>
      computeFollowUpOverviewStats(
        enrichedFollowUps,
        clock.dateStr,
        allEnrichedFollowUps.filter((row) => row.computedStatus === "COMPLETED")
          .length,
      ),
    [allEnrichedFollowUps, clock.dateStr, enrichedFollowUps],
  );

  const todaysFollowUps = useMemo(
    () =>
      enrichedFollowUps.filter(
        (row) => row.followUp.followUpDate === clock.dateStr,
      ),
    [clock.dateStr, enrichedFollowUps],
  );

  const employeeSummaries = useMemo(
    () => buildEmployeeFollowUpSummaries(employeeRecords, enrichedFollowUps),
    [employeeRecords, enrichedFollowUps],
  );

  return {
    followUps: leadsMgmt.followUps,
    allEnrichedFollowUps,
    enrichedFollowUps,
    todaysFollowUps,
    leads: leadsMgmt.leads,
    calls: leadsMgmt.calls,
    timeline: leadsMgmt.timeline,
    employeeRecords,
    leadEmployees: leadsMgmt.employees,
    overviewStats,
    employeeSummaries,
    clock,
    isLoading: leadsMgmt.isLoading,
    scheduleFollowUp: leadsMgmt.scheduleFollowUp,
    updateFollowUp: leadsMgmt.updateFollowUp,
    updateFollowUpPriority: leadsMgmt.updateFollowUpPriority,
    completeFollowUp: leadsMgmt.completeFollowUp,
    cancelFollowUp: leadsMgmt.cancelFollowUp,
    logCallActivity: leadsMgmt.logCallActivity,
    changeLeadStatus: leadsMgmt.changeLeadStatus,
    assignLeads: leadsMgmt.assignLeads,
  };
}

