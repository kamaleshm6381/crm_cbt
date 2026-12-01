"use client";

import { ContentCard } from "@/components/layout/content-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { EmployeeFollowUpSummaryRow } from "../types/follow-up.types";

export interface EmployeeFollowUpSummaryProps {
  readonly rows: readonly EmployeeFollowUpSummaryRow[];
  readonly selectedEmployeeId: string;
  readonly onSelectEmployeeId: (employeeId: string) => void;
}

export function EmployeeFollowUpSummary({
  rows,
  selectedEmployeeId,
  onSelectEmployeeId,
}: EmployeeFollowUpSummaryProps) {
  return (
    <ContentCard
      title="Employee Follow-up Workload"
      description="Follow-up workload derived from live Employee Management records. Click an employee to filter the follow-up table."
      actions={
        selectedEmployeeId ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelectEmployeeId("")}
            className="h-8 text-xs bg-surface"
          >
            Show All Employees
          </Button>
        ) : null
      }
    >
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-surface-subtle">
            <TableRow>
              <TableHead>Employee Name</TableHead>
              <TableHead className="text-right">
                Total Assigned Follow-ups
              </TableHead>
              <TableHead className="text-right">Pending Follow-ups</TableHead>
              <TableHead className="text-right">Completed Follow-ups</TableHead>
              <TableHead className="text-right">Overdue Follow-ups</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const isSelected = row.employeeId === selectedEmployeeId;
              return (
                <TableRow
                  key={row.employeeId}
                  onClick={() =>
                    onSelectEmployeeId(isSelected ? "" : row.employeeId)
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
                    {row.totalAssigned}
                  </TableCell>
                  <TableCell className="text-right font-medium text-amber-700 dark:text-warning tabular-nums">
                    {row.pendingCount}
                  </TableCell>
                  <TableCell className="text-right font-medium text-success tabular-nums">
                    {row.completedCount}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-semibold tabular-nums",
                      row.overdueCount > 0
                        ? "text-danger"
                        : "text-muted-foreground",
                    )}
                  >
                    {row.overdueCount}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </ContentCard>
  );
}

