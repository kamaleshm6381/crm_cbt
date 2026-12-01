"use client";

import { useCallback, useMemo, useState } from "react";
import type {
  LeadManagementPriority,
  LeadManagementSource,
} from "@/features/leads/types/lead.types";
import { pipelineFilterSchema } from "../schemas/opportunity.schema";
import type {
  PipelineEnrichedOpportunity,
  PipelineFilterState,
  SalesPipelineStage,
} from "../types/pipeline.types";
import { filterPipelineOpportunities } from "../utils/pipeline.utils";

export const DEFAULT_PIPELINE_FILTERS: PipelineFilterState = {
  search: "",
  employeeId: "",
  sources: [],
  priorities: [],
  stages: [],
  dateFrom: "",
  dateTo: "",
};

export function usePipelineFilters(
  opportunities: readonly PipelineEnrichedOpportunity[],
) {
  const [filters, setFilters] = useState<PipelineFilterState>(
    DEFAULT_PIPELINE_FILTERS,
  );
  const [dateError, setDateError] = useState<string | null>(null);

  const updateFilter = useCallback(
    <K extends keyof PipelineFilterState>(
      key: K,
      value: PipelineFilterState[K],
    ) => {
      setFilters((prev) => {
        const next = { ...prev, [key]: value };
        const parsed = pipelineFilterSchema.safeParse(next);
        setDateError(
          parsed.success
            ? null
            : (parsed.error.issues[0]?.message ?? "Check date filter range"),
        );
        return next;
      });
    },
    [],
  );

  const setSearch = useCallback(
    (search: string) => updateFilter("search", search),
    [updateFilter],
  );
  const setEmployeeId = useCallback(
    (employeeId: string) => updateFilter("employeeId", employeeId),
    [updateFilter],
  );
  const setSources = useCallback(
    (sources: readonly LeadManagementSource[]) =>
      updateFilter("sources", sources),
    [updateFilter],
  );
  const setPriorities = useCallback(
    (priorities: readonly LeadManagementPriority[]) =>
      updateFilter("priorities", priorities),
    [updateFilter],
  );
  const setStages = useCallback(
    (stages: readonly SalesPipelineStage[]) => updateFilter("stages", stages),
    [updateFilter],
  );
  const setDateFrom = useCallback(
    (dateFrom: string) => updateFilter("dateFrom", dateFrom),
    [updateFilter],
  );
  const setDateTo = useCallback(
    (dateTo: string) => updateFilter("dateTo", dateTo),
    [updateFilter],
  );

  const resetFilters = useCallback(() => {
    setDateError(null);
    setFilters(DEFAULT_PIPELINE_FILTERS);
  }, []);

  const filteredOpportunities = useMemo(
    () =>
      dateError
        ? opportunities
        : filterPipelineOpportunities(opportunities, filters),
    [dateError, filters, opportunities],
  );

  const hasActiveFilters = useMemo(
    () =>
      filters.search.trim().length > 0 ||
      filters.employeeId.length > 0 ||
      filters.sources.length > 0 ||
      filters.priorities.length > 0 ||
      filters.stages.length > 0 ||
      filters.dateFrom.length > 0 ||
      filters.dateTo.length > 0,
    [filters],
  );

  return {
    filters,
    filteredOpportunities,
    dateError,
    hasActiveFilters,
    setSearch,
    setEmployeeId,
    setSources,
    setPriorities,
    setStages,
    setDateFrom,
    setDateTo,
    resetFilters,
  };
}

