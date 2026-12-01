"use client";

import { useQuery } from "@tanstack/react-query";
import { getDashboardSnapshot } from "@/data/dashboard";
import { createQueryKeys } from "@/lib/query-client";
import type { DashboardDateFilter } from "../types/dashboard.types";

export const dashboardKeys = createQueryKeys("dashboard");

export function useDashboardData(filter: DashboardDateFilter) {
  return useQuery({
    queryKey: dashboardKeys.list({
      preset: filter.preset,
      customFrom: filter.customFrom,
      customTo: filter.customTo,
    }),
    queryFn: () => getDashboardSnapshot(filter),
  });
}
