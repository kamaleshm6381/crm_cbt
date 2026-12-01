"use client";

import { useMemo, useState } from "react";
import { PhoneCall } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ContentCard } from "@/components/layout/content-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
  CallHistoryEnrichedRow,
  EmployeeCallStatRow,
} from "../types/call-history.types";
import { CallDurationDisplay } from "./CallDurationDisplay";
import { CallOutcomeBadge } from "./CallOutcomeBadge";

export interface EmployeeCallPerformanceProps {
  readonly stats: readonly EmployeeCallStatRow[];
  readonly enrichedCalls: readonly CallHistoryEnrichedRow[];
  readonly onInspectCall: (row: CallHistoryEnrichedRow) => void;
}

export function EmployeeCallPerformance({
  stats,
  enrichedCalls,
  onInspectCall,
}: EmployeeCallPerformanceProps) {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("all");

  const selectItems = useMemo(
    () => [
      { label: "All employees (Team comparison)", value: "all" },
      ...stats.map((row) => ({
        label: `${row.employeeName} (${row.employeeCode})`,
        value: row.employeeId,
      })),
    ],
    [stats],
  );

  const selectedStat = useMemo(
    () =>
      selectedEmployeeId === "all"
        ? null
        : (stats.find((item) => item.employeeId === selectedEmployeeId) ??
          null),
    [selectedEmployeeId, stats],
  );

  const selectedEmployeeCalls = useMemo(
    () =>
      selectedEmployeeId === "all"
        ? []
        : enrichedCalls.filter(
            (row) => row.call.employeeId === selectedEmployeeId,
          ),
    [enrichedCalls, selectedEmployeeId],
  );

  return (
    <div className="space-y-4">
      <ContentCard
        title="Employee Call Performance"
        description="Compare calling volume, answer rate, follow-up generation, meetings, conversions, and average call duration per representative."
        actions={
          <Select
            items={selectItems}
            value={selectedEmployeeId}
            onValueChange={(value) => {
              if (value) {
                setSelectedEmployeeId(value);
              }
            }}
          >
            <SelectTrigger className="h-9 w-72 bg-surface text-xs">
              <SelectValue placeholder="Filter employee performance..." />
            </SelectTrigger>
            <SelectContent align="end">
              {selectItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-surface-subtle">
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead className="text-right">Total Calls</TableHead>
                <TableHead className="text-right">Connected</TableHead>
                <TableHead className="text-right">Not Answered</TableHead>
                <TableHead className="text-right">Follow-ups</TableHead>
                <TableHead className="text-right">Meetings</TableHead>
                <TableHead className="text-right">Converted</TableHead>
                <TableHead className="text-right">Avg Duration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.map((row) => {
                const isSelected = row.employeeId === selectedEmployeeId;
                return (
                  <TableRow
                    key={row.employeeId}
                    onClick={() =>
                      setSelectedEmployeeId(
                        isSelected ? "all" : row.employeeId,
                      )
                    }
                    className={cn(
                      "cursor-pointer transition-colors",
                      isSelected && "bg-primary/5",
                    )}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8 border border-border">
                          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {row.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-medium text-foreground">
                              {row.employeeName}
                            </p>
                            {!row.active ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] font-normal text-muted-foreground"
                              >
                                Inactive
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {row.designation} · {row.employeeCode}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {row.totalCalls}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-success">
                      {row.connectedCalls}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {row.notAnsweredCalls}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.followUpsGenerated}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.meetingsScheduled}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {row.convertedLeads}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end">
                        <CallDurationDisplay
                          minutes={row.avgDurationMinutes}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </ContentCard>

      {selectedStat ? (
        <ContentCard
          title={`${selectedStat.employeeName} · Call Breakdown`}
          description={`Detailed call record inspection for ${selectedStat.designation} (${selectedStat.employeeCode}).`}
          actions={
            <Badge variant="secondary" className="tabular-nums">
              {selectedStat.connectionRatePct}% connect rate
            </Badge>
          }
        >
          {selectedEmployeeCalls.length === 0 ? (
            <EmptyState
              compact
              icon={<PhoneCall className="size-4" />}
              title="No calls recorded for this employee"
              description="Call logs recorded under this representative will show up here automatically."
            />
          ) : (
            <div className="space-y-2.5">
              {selectedEmployeeCalls.map((item) => (
                <button
                  key={item.call.id}
                  type="button"
                  onClick={() => onInspectCall(item)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-surface-subtle"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        {item.call.id}
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {item.companyName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({item.customerName})
                      </span>
                    </div>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {item.call.notes}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <CallDurationDisplay minutes={item.call.durationMinutes} />
                    <CallOutcomeBadge outcome={item.call.outcome} />
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {item.callDateLabel}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ContentCard>
      ) : null}
    </div>
  );
}

