"use client";

import { useMemo, useState } from "react";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import { callAnalyticsRangeSchema } from "../schemas/call-history.schema";
import type {
  CallAnalyticsDateFilter,
  CallHistoryEnrichedRow,
} from "../types/call-history.types";
import {
  buildCallOutcomeDistribution,
  buildDailyCallTrendSeries,
  buildEmployeeCallStats,
  computeCallHistoryOverviewStats,
  isCallDateInAnalyticsRange,
} from "../utils/call-history.utils";

export const DEFAULT_CALL_ANALYTICS_FILTER: CallAnalyticsDateFilter = {
  preset: "this_month",
  customFrom: "2026-11-01",
  customTo: "2026-11-12",
};

export function useCallAnalytics(input: {
  readonly enrichedCalls: readonly CallHistoryEnrichedRow[];
  readonly employees: readonly EmployeeRecord[];
  readonly referenceDate: string;
}) {
  const [dateFilter, setDateFilter] = useState<CallAnalyticsDateFilter>(
    DEFAULT_CALL_ANALYTICS_FILTER,
  );

  const rangeValidation = useMemo(
    () => callAnalyticsRangeSchema.safeParse(dateFilter),
    [dateFilter],
  );
  const rangeError = rangeValidation.success
    ? null
    : (rangeValidation.error.issues[0]?.message ?? "Invalid custom date range");

  const scopedCalls = useMemo(
    () =>
      input.enrichedCalls.filter((row) =>
        isCallDateInAnalyticsRange(
          row.call.calledAt,
          dateFilter,
          input.referenceDate,
        ),
      ),
    [dateFilter, input.enrichedCalls, input.referenceDate],
  );

  const dailyTrend = useMemo(
    () => buildDailyCallTrendSeries(scopedCalls),
    [scopedCalls],
  );

  const outcomeDistribution = useMemo(
    () => buildCallOutcomeDistribution(scopedCalls),
    [scopedCalls],
  );

  const employeeStats = useMemo(
    () => buildEmployeeCallStats(input.employees, scopedCalls),
    [input.employees, scopedCalls],
  );

  const periodSummary = useMemo(
    () => computeCallHistoryOverviewStats(scopedCalls, input.referenceDate),
    [input.referenceDate, scopedCalls],
  );

  return {
    dateFilter,
    setDateFilter,
    rangeError,
    scopedCalls,
    dailyTrend,
    outcomeDistribution,
    employeeStats,
    periodSummary,
  };
}

