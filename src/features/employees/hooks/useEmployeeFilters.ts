"use client";

import { useMemo, useState } from "react";
import type {
  EmployeeAccountStatus,
  EmployeeDesignation,
  EmployeeEnrichedRow,
  EmployeeFilterState,
} from "../types/employee.types";

export const DEFAULT_EMPLOYEE_FILTERS: EmployeeFilterState = {
  search: "",
  statuses: [],
  designations: [],
};

export function useEmployeeFilters(rows: readonly EmployeeEnrichedRow[]) {
  const [filters, setFilters] = useState<EmployeeFilterState>(
    DEFAULT_EMPLOYEE_FILTERS,
  );

  const filteredRows = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return rows.filter(({ employee }) => {
      if (query) {
        const haystack = [
          employee.employeeCode,
          employee.id,
          employee.name,
          employee.email,
          employee.designation,
          employee.department,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(query)) {
          return false;
        }
      }

      if (
        filters.statuses.length > 0 &&
        !filters.statuses.includes(employee.status)
      ) {
        return false;
      }

      if (
        filters.designations.length > 0 &&
        !filters.designations.includes(employee.designation)
      ) {
        return false;
      }

      return true;
    });
  }, [filters, rows]);

  const setSearch = (search: string) =>
    setFilters((prev) => ({ ...prev, search }));

  const setStatuses = (statuses: readonly EmployeeAccountStatus[]) =>
    setFilters((prev) => ({ ...prev, statuses }));

  const setDesignations = (designations: readonly EmployeeDesignation[]) =>
    setFilters((prev) => ({ ...prev, designations }));

  const resetFilters = () => setFilters(DEFAULT_EMPLOYEE_FILTERS);

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.statuses.length > 0 ||
    filters.designations.length > 0;

  return {
    filters,
    filteredRows,
    hasActiveFilters,
    setSearch,
    setStatuses,
    setDesignations,
    resetFilters,
  };
}

