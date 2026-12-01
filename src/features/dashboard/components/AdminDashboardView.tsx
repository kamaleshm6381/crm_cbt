"use client";

import { useMemo, useState } from "react";
import { DEFAULT_DASHBOARD_FILTER } from "@/data/dashboard";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import { buildDashboardEmployeePerformanceRows } from "@/features/employees/utils/employee.utils";
import { useDashboardData } from "../hooks/use-dashboard-data";
import type { DashboardDateFilter } from "../types/dashboard.types";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardKpiGrid } from "./DashboardKpiGrid";
import { EmployeePerformance } from "./EmployeePerformance";
import { LeadSourceChart } from "./LeadSourceChart";
import { LeadTrendChart } from "./LeadTrendChart";
import { RecentActivities } from "./RecentActivities";
import { SalesPipelineChart } from "./SalesPipelineChart";

export function AdminDashboardView() {
  const [filter, setFilter] = useState<DashboardDateFilter>(
    DEFAULT_DASHBOARD_FILTER,
  );

  const { data, isLoading, isFetching, refetch } = useDashboardData(filter);
  const { employees, leads, calls, followUps, meetings } = useEmployees();

  const snapshot = data;
  const employeePerformanceRows = useMemo(
    () =>
      buildDashboardEmployeePerformanceRows(
        employees,
        leads,
        calls,
        followUps,
        meetings,
      ),
    [calls, employees, followUps, leads, meetings],
  );

  return (
    <div className="flex flex-col gap-6">
      <DashboardHeader
        filter={filter}
        activeRangeLabel={snapshot?.filterLabel ?? "Last 30 days"}
        onFilterChange={setFilter}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
      />

      <DashboardKpiGrid
        kpis={snapshot?.kpis ?? []}
        isLoading={isLoading}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <LeadTrendChart
            data={snapshot?.trendSeries ?? []}
            rangeLabel={snapshot?.filterLabel ?? "Selected period"}
            isLoading={isLoading}
          />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <LeadSourceChart
            data={snapshot?.sourceDistribution ?? []}
            isLoading={isLoading}
          />
        </div>
      </div>

      <SalesPipelineChart
        data={snapshot?.pipelineStages ?? []}
        isLoading={isLoading}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7">
          <EmployeePerformance
            data={employeePerformanceRows}
            isLoading={isLoading}
          />
        </div>
        <div className="min-w-0 xl:col-span-5">
          <RecentActivities
            activities={snapshot?.recentActivities ?? []}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
}

