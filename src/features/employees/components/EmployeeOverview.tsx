"use client";

import {
  Briefcase,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import type {
  EmployeeEnrichedRow,
  EmployeeOverviewStats,
} from "../types/employee.types";

export interface EmployeeOverviewProps {
  readonly stats: EmployeeOverviewStats;
  readonly rows: readonly EmployeeEnrichedRow[];
  readonly isLoading?: boolean;
}

export function EmployeeOverview({
  stats,
  rows,
  isLoading = false,
}: EmployeeOverviewProps) {
  const avgLeadsPerActive =
    stats.activeEmployees > 0
      ? (stats.totalAssignedLeads / stats.activeEmployees).toFixed(1)
      : "0";

  const topPerformer = rows.reduce<EmployeeEnrichedRow | null>(
    (best, current) => {
      if (!best) {
        return current;
      }
      if (current.metrics.conversionRate > best.metrics.conversionRate) {
        return current;
      }
      if (
        current.metrics.conversionRate === best.metrics.conversionRate &&
        current.metrics.convertedLeads > best.metrics.convertedLeads
      ) {
        return current;
      }
      return best;
    },
    null,
  );

  const topFirstName = topPerformer
    ? (topPerformer.employee.name.split(" ")[0] ?? topPerformer.employee.name)
    : undefined;

  return (
    <section
      aria-label="Employee KPI overview"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      <StatCard
        label="Total Employees"
        value={stats.totalEmployees}
        description="Registered CRM sales roster"
        icon={<Users className="size-5" />}
        tone="primary"
        trend={{
          value: `${stats.activeSharePct}% active`,
          direction: stats.activeSharePct >= 70 ? "up" : "neutral",
          label: "roster share",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Active Employees"
        value={stats.activeEmployees}
        description="Eligible for lead & call assignment"
        icon={<UserCheck className="size-5" />}
        tone="success"
        trend={{
          value: `${stats.activeEmployees}/${stats.totalEmployees}`,
          direction: stats.activeEmployees > 0 ? "up" : "neutral",
          label: "active seats",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Inactive Employees"
        value={stats.inactiveEmployees}
        description="Deactivated or paused accounts"
        icon={<UserX className="size-5" />}
        tone={stats.inactiveEmployees > 0 ? "warning" : "default"}
        trend={{
          value:
            stats.inactiveEmployees === 0
              ? "Zero inactive"
              : "Leads preserved",
          direction: "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Total Assigned Leads"
        value={stats.totalAssignedLeads}
        description="Active & historical pipeline load"
        icon={<Briefcase className="size-5" />}
        tone="primary"
        trend={{
          value: `${avgLeadsPerActive} avg`,
          direction: stats.totalAssignedLeads > 0 ? "up" : "neutral",
          label: "per active rep",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Avg Conversion Rate"
        value={`${stats.averageConversionRate}%`}
        description="Mean conversion across roster"
        icon={<TrendingUp className="size-5" />}
        tone="success"
        trend={{
          value: topFirstName
            ? `${topFirstName} · ${topPerformer?.metrics.conversionRate ?? 0}%`
            : "0% benchmark",
          direction: stats.averageConversionRate >= 15 ? "up" : "neutral",
          label: "top performer",
        }}
        isLoading={isLoading}
      />
    </section>
  );
}

