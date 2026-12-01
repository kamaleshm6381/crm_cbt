"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ContentCard } from "@/components/layout/content-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  FollowUpCalendarDayCell,
  FollowUpEnrichedRow,
} from "../types/follow-up.types";
import { FollowUpPriorityBadge } from "./FollowUpPriorityBadge";
import { FollowUpStatusBadge } from "./FollowUpStatusBadge";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export interface FollowUpCalendarProps {
  readonly monthLabel: string;
  readonly selectedDateKey: string;
  readonly calendarCells: readonly FollowUpCalendarDayCell[];
  readonly selectedDateRows: readonly FollowUpEnrichedRow[];
  readonly onSelectDate: (dateKey: string) => void;
  readonly onPrevMonth: () => void;
  readonly onNextMonth: () => void;
  readonly onGoToToday: () => void;
  readonly onSelectFollowUp: (row: FollowUpEnrichedRow) => void;
}

export function FollowUpCalendar({
  monthLabel,
  selectedDateKey,
  calendarCells,
  selectedDateRows,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onGoToToday,
  onSelectFollowUp,
}: FollowUpCalendarProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <ContentCard
          title={monthLabel}
          description="Monthly schedule synchronized with your active filters. Click any day to inspect scheduled follow-ups."
          actions={
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onGoToToday}
                className="h-8 px-2.5 text-xs bg-surface"
              >
                Today
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Previous month"
                onClick={onPrevMonth}
                className="bg-surface"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Next month"
                onClick={onNextMonth}
                className="bg-surface"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-500" />
                Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-danger" />
                Overdue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-success" />
                Completed
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {WEEKDAY_LABELS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                const isSelected = cell.dateKey === selectedDateKey;
                const openPendingCount = cell.pendingCount;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => onSelectDate(cell.dateKey)}
                    className={cn(
                      "flex min-h-20 flex-col justify-between rounded-xl border p-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      cell.isCurrentMonth
                        ? "bg-background/60"
                        : "bg-muted/25 opacity-60",
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border hover:border-primary/40 hover:bg-surface-subtle",
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                          cell.isToday
                            ? "bg-primary text-primary-foreground"
                            : "text-foreground",
                        )}
                      >
                        {cell.dayNumber}
                      </span>
                      {cell.totalCount > 0 ? (
                        <Badge
                          variant="secondary"
                          className="h-5 px-1.5 text-[10px] font-semibold tabular-nums"
                        >
                          {cell.totalCount}
                        </Badge>
                      ) : null}
                    </div>

                    {cell.totalCount > 0 ? (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {openPendingCount > 0 ? (
                          <span
                            title={`${openPendingCount} pending`}
                            className="inline-flex items-center gap-1 rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-warning tabular-nums"
                          >
                            <span className="size-1.5 rounded-full bg-amber-500" />
                            {openPendingCount}
                          </span>
                        ) : null}
                        {cell.overdueCount > 0 ? (
                          <span
                            title={`${cell.overdueCount} overdue`}
                            className="inline-flex items-center gap-1 rounded bg-danger/10 px-1.5 py-0.5 text-[10px] font-medium text-danger tabular-nums"
                          >
                            <span className="size-1.5 rounded-full bg-danger" />
                            {cell.overdueCount}
                          </span>
                        ) : null}
                        {cell.completedCount > 0 ? (
                          <span
                            title={`${cell.completedCount} completed`}
                            className="inline-flex items-center gap-1 rounded bg-success/10 px-1.5 py-0.5 text-[10px] font-medium text-success tabular-nums"
                          >
                            <span className="size-1.5 rounded-full bg-success" />
                            {cell.completedCount}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </ContentCard>
      </div>

      <div className="lg:col-span-4">
        <ContentCard
          title={formatDate(selectedDateKey, "MMM d, yyyy")}
          description="Follow-ups scheduled on selected date."
          actions={
            <Badge variant="secondary" className="tabular-nums">
              {selectedDateRows.length} item
              {selectedDateRows.length === 1 ? "" : "s"}
            </Badge>
          }
        >
          {selectedDateRows.length === 0 ? (
            <EmptyState
              compact
              icon={<CalendarDays className="size-5" />}
              title="No follow-ups on this date"
              description="Select another highlighted calendar day or create a new follow-up."
            />
          ) : (
            <div className="space-y-2.5">
              {selectedDateRows.map((row) => (
                <button
                  key={row.followUp.id}
                  type="button"
                  onClick={() => onSelectFollowUp(row)}
                  className="flex w-full flex-col gap-2 rounded-xl border border-border bg-background/50 p-3 text-left transition-colors hover:border-primary/40 hover:bg-surface-subtle"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {row.followUp.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <FollowUpPriorityBadge priority={row.priority} />
                      <FollowUpStatusBadge status={row.computedStatus} />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {row.companyName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {row.followUp.title}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="size-3" />
                      {row.followUp.followUpTime}
                    </span>
                    <span>{row.employeeName}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ContentCard>
      </div>
    </div>
  );
}

