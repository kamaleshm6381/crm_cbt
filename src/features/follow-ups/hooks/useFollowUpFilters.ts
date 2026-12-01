"use client";

import { useCallback, useMemo, useState } from "react";
import { followUpFilterSchema } from "../schemas/follow-up.schema";
import type {
  FollowUpComputedStatus,
  FollowUpEnrichedRow,
  FollowUpFilterState,
  FollowUpPriority,
} from "../types/follow-up.types";
import { filterEnrichedFollowUps } from "../utils/follow-up.utils";

export const DEFAULT_FOLLOW_UP_FILTERS: FollowUpFilterState = {
  search: "",
  employeeId: "",
  dateFrom: "",
  dateTo: "",
  priorities: [],
  statuses: [],
};

export function useFollowUpFilters(rows: readonly FollowUpEnrichedRow[]) {
  const [filters, setFilters] = useState<FollowUpFilterState>(
    DEFAULT_FOLLOW_UP_FILTERS,
  );
  const [dateError, setDateError] = useState<string | null>(null);

  const updateFilter = useCallback(
    <K extends keyof FollowUpFilterState>(
      key: K,
      value: FollowUpFilterState[K],
    ) => {
      setFilters((prev) => {
        const next = { ...prev, [key]: value };
        const parsed = followUpFilterSchema.safeParse(next);
        setDateError(
          parsed.success
            ? null
            : (parsed.error.issues[0]?.message ?? "Check date range"),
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
  const setDateFrom = useCallback(
    (dateFrom: string) => updateFilter("dateFrom", dateFrom),
    [updateFilter],
  );
  const setDateTo = useCallback(
    (dateTo: string) => updateFilter("dateTo", dateTo),
    [updateFilter],
  );
  const setPriorities = useCallback(
    (priorities: readonly FollowUpPriority[]) =>
      updateFilter("priorities", priorities),
    [updateFilter],
  );
  const setStatuses = useCallback(
    (statuses: readonly FollowUpComputedStatus[]) =>
      updateFilter("statuses", statuses),
    [updateFilter],
  );

  const resetFilters = useCallback(() => {
    setDateError(null);
    setFilters(DEFAULT_FOLLOW_UP_FILTERS);
  }, []);

  const filteredRows = useMemo(
    () => (dateError ? rows : filterEnrichedFollowUps(rows, filters)),
    [dateError, filters, rows],
  );

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.employeeId !== "" ||
    filters.dateFrom !== "" ||
    filters.dateTo !== "" ||
    filters.priorities.length > 0 ||
    filters.statuses.length > 0;

  return {
    filters,
    filteredRows,
    dateError,
    hasActiveFilters,
    setSearch,
    setEmployeeId,
    setDateFrom,
    setDateTo,
    setPriorities,
    setStatuses,
    resetFilters,
  };
}

