"use client";

import { useCallback, useMemo, useState } from "react";
import { callHistoryFilterSchema } from "../schemas/call-history.schema";
import type {
  CallHistoryEnrichedRow,
  CallHistoryFilterState,
} from "../types/call-history.types";
import { filterEnrichedCalls } from "../utils/call-history.utils";

export const DEFAULT_CALL_HISTORY_FILTERS: CallHistoryFilterState = {
  search: "",
  dateFrom: "",
  dateTo: "",
  employeeId: "",
  outcomes: [],
  duration: "all",
  leadSource: "all",
  followUpRequired: "all",
  priorities: [],
  assignment: "all",
};

function areFiltersEqual(
  a: CallHistoryFilterState,
  b: CallHistoryFilterState,
): boolean {
  return (
    a.search === b.search &&
    a.dateFrom === b.dateFrom &&
    a.dateTo === b.dateTo &&
    a.employeeId === b.employeeId &&
    a.duration === b.duration &&
    a.leadSource === b.leadSource &&
    a.followUpRequired === b.followUpRequired &&
    a.assignment === b.assignment &&
    a.outcomes.length === b.outcomes.length &&
    a.outcomes.every((item, idx) => item === b.outcomes[idx]) &&
    a.priorities.length === b.priorities.length &&
    a.priorities.every((item, idx) => item === b.priorities[idx])
  );
}

export function useCallFilters(rows: readonly CallHistoryEnrichedRow[]) {
  const [draftFilters, setDraftFilters] = useState<CallHistoryFilterState>(
    DEFAULT_CALL_HISTORY_FILTERS,
  );
  const [appliedFilters, setAppliedFilters] = useState<CallHistoryFilterState>(
    DEFAULT_CALL_HISTORY_FILTERS,
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const filteredRows = useMemo(
    () => filterEnrichedCalls(rows, appliedFilters),
    [appliedFilters, rows],
  );

  const setSearch = useCallback((search: string) => {
    setDraftFilters((prev) => ({ ...prev, search }));
    setAppliedFilters((prev) => ({ ...prev, search }));
  }, []);

  const updateDraft = useCallback(
    <K extends keyof CallHistoryFilterState>(
      key: K,
      value: CallHistoryFilterState[K],
    ) => {
      setValidationError(null);
      setDraftFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const applyFilters = useCallback((): boolean => {
    const parsed = callHistoryFilterSchema.safeParse(draftFilters);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Check filter criteria.",
      );
      return false;
    }
    setValidationError(null);
    setAppliedFilters(parsed.data);
    return true;
  }, [draftFilters]);

  const resetFilters = useCallback(() => {
    setValidationError(null);
    setDraftFilters(DEFAULT_CALL_HISTORY_FILTERS);
    setAppliedFilters(DEFAULT_CALL_HISTORY_FILTERS);
  }, []);

  const hasActiveFilters = useMemo(
    () => !areFiltersEqual(appliedFilters, DEFAULT_CALL_HISTORY_FILTERS),
    [appliedFilters],
  );

  const hasPendingChanges = useMemo(
    () => !areFiltersEqual(draftFilters, appliedFilters),
    [appliedFilters, draftFilters],
  );

  return {
    draftFilters,
    appliedFilters,
    filteredRows,
    validationError,
    hasActiveFilters,
    hasPendingChanges,
    setSearch,
    updateDraft,
    applyFilters,
    resetFilters,
  };
}

