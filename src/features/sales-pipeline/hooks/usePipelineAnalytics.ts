"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import { SSR_DEFAULT_LOCAL_CLOCK } from "@/features/follow-ups/utils/follow-up.utils";
import { pipelineAnalyticsRangeSchema } from "../schemas/opportunity.schema";
import type {
  PipelineAnalyticsDateFilter,
  PipelineEnrichedOpportunity,
} from "../types/pipeline.types";
import {
  computeEmployeePipelinePerformance,
  computeMonthlyConversionTrend,
  computePipelineOverviewStats,
  computePipelineValueSummary,
  computeRevenueTrend,
  computeStageDistribution,
  filterOpportunitiesByAnalyticsRange,
  resolvePipelineAnalyticsRange,
} from "../utils/pipeline.utils";

const emptySubscribe = () => () => {};

export const DEFAULT_PIPELINE_ANALYTICS_FILTER: PipelineAnalyticsDateFilter = {
  preset: "this_quarter",
  customFrom: "",
  customTo: "",
};

export function usePipelineAnalytics(
  opportunities: readonly PipelineEnrichedOpportunity[],
  employees: readonly EmployeeRecord[],
) {
  const [dateFilter, setDateFilterState] =
    useState<PipelineAnalyticsDateFilter>(DEFAULT_PIPELINE_ANALYTICS_FILTER);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const referenceDateStr = useSyncExternalStore(
    emptySubscribe,
    () => new Date().toISOString().slice(0, 10),
    () => SSR_DEFAULT_LOCAL_CLOCK.dateStr,
  );

  const setDateFilter = useCallback((next: PipelineAnalyticsDateFilter) => {
    setDateFilterState(next);
    const parsed = pipelineAnalyticsRangeSchema.safeParse(next);
    setRangeError(
      parsed.success
        ? null
        : (parsed.error.issues[0]?.message ?? "Check date range"),
    );
  }, []);

  const resolvedRange = useMemo(
    () => resolvePipelineAnalyticsRange(dateFilter, referenceDateStr),
    [dateFilter, referenceDateStr],
  );

  const scopedOpportunities = useMemo(
    () =>
      rangeError
        ? opportunities
        : filterOpportunitiesByAnalyticsRange(opportunities, resolvedRange),
    [opportunities, rangeError, resolvedRange],
  );

  const periodOverview = useMemo(
    () => computePipelineOverviewStats(scopedOpportunities),
    [scopedOpportunities],
  );

  const periodValueSummary = useMemo(
    () => computePipelineValueSummary(scopedOpportunities),
    [scopedOpportunities],
  );

  const stageDistribution = useMemo(
    () => computeStageDistribution(scopedOpportunities),
    [scopedOpportunities],
  );

  const monthlyConversionTrend = useMemo(
    () => computeMonthlyConversionTrend(scopedOpportunities),
    [scopedOpportunities],
  );

  const employeePerformance = useMemo(
    () => computeEmployeePipelinePerformance(scopedOpportunities, employees),
    [employees, scopedOpportunities],
  );

  const revenueTrend = useMemo(
    () => computeRevenueTrend(scopedOpportunities),
    [scopedOpportunities],
  );

  return {
    dateFilter,
    setDateFilter,
    rangeError,
    resolvedRange,
    scopedOpportunities,
    periodOverview,
    periodValueSummary,
    stageDistribution,
    monthlyConversionTrend,
    employeePerformance,
    revenueTrend,
  };
}

