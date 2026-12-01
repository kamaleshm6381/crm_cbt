"use client";

import { useSyncExternalStore } from "react";
import { RefreshCw } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { adminProfilePlaceholder } from "@/config/admin-navigation";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { DashboardDateFilter } from "../types/dashboard.types";
import { DashboardFilters } from "./DashboardFilters";

const emptySubscribe = () => () => {};

export interface DashboardHeaderProps {
  readonly adminName?: string;
  readonly filter: DashboardDateFilter;
  readonly activeRangeLabel: string;
  readonly onFilterChange: (nextFilter: DashboardDateFilter) => void;
  readonly onRefresh: () => void;
  readonly isRefreshing?: boolean;
  readonly className?: string;
}

export function DashboardHeader({
  adminName = adminProfilePlaceholder.name,
  filter,
  activeRangeLabel,
  onFilterChange,
  onRefresh,
  isRefreshing = false,
  className,
}: DashboardHeaderProps) {
  const firstName = adminName.trim().split(/\s+/)[0] ?? adminName;
  const currentDateInfo = useSyncExternalStore(
    emptySubscribe,
    () => {
      const now = new Date();
      return `${formatDate(now, "EEEE, MMMM d, yyyy")}|${now.toISOString().slice(0, 10)}`;
    },
    () => "|",
  );
  const [currentDateText, currentIsoDate] = currentDateInfo.split("|");

  return (
    <section
      aria-label="Dashboard header"
      className={cn(
        "flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-center lg:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Welcome back, {firstName}
          </h1>
          <StatusBadge tone="info" size="sm">
            {activeRangeLabel}
          </StatusBadge>
        </div>
        <p className="text-sm text-muted-foreground">
          {currentDateText ? (
            <>
              <time dateTime={currentIsoDate || undefined}>
                {currentDateText}
              </time>
              <span aria-hidden="true" className="mx-2 text-border">
                •
              </span>
            </>
          ) : null}
          <span>
            Executive CRM pipeline, conversion, and team activity overview.
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-2.5 sm:items-center lg:justify-end">
        <DashboardFilters value={filter} onChange={onFilterChange} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-9 gap-2 border-border bg-surface px-3 shadow-xs hover:bg-surface-subtle"
        >
          <RefreshCw
            className={cn("size-3.5", isRefreshing && "animate-spin")}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </div>
    </section>
  );
}
