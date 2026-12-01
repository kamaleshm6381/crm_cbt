"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Check, Target } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { FormInput } from "@/components/forms";
import { ContentCard } from "@/components/layout/content-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getInitials } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  employeeTargetsSchema,
  type EmployeeTargetsFormValues,
} from "../schemas/employee.schema";
import type { EmployeeEnrichedRow } from "../types/employee.types";
import { EmployeeStatusBadge } from "./EmployeeStatusBadge";

export interface EmployeeTargetsProps {
  readonly rows: readonly EmployeeEnrichedRow[];
  readonly selectedEmployeeId?: string;
  readonly onSelectEmployeeId?: (employeeId: string) => void;
  readonly onSaveTargets: (
    employeeId: string,
    values: EmployeeTargetsFormValues,
  ) => void;
}

function TargetProgressItem({
  label,
  actual,
  target,
  pct,
}: {
  readonly label: string;
  readonly actual: number;
  readonly target: number;
  readonly pct: number;
}) {
  return (
    <div className="space-y-1.5 rounded-xl border border-border bg-background/50 p-3.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-semibold text-foreground tabular-nums">
          {actual} / {target}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            pct >= 80
              ? "bg-success"
              : pct >= 50
                ? "bg-primary"
                : "bg-amber-500",
          )}
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Attainment</span>
        <span className="tabular-nums">{pct}%</span>
      </div>
    </div>
  );
}

interface TargetsEditorFormProps {
  readonly row: EmployeeEnrichedRow;
  readonly onSaveTargets: (
    employeeId: string,
    values: EmployeeTargetsFormValues,
  ) => void;
}

function TargetsEditorForm({ row, onSaveTargets }: TargetsEditorFormProps) {
  const { employee, metrics } = row;

  const form = useForm<EmployeeTargetsFormValues>({
    resolver: zodResolver(employeeTargetsSchema),
    defaultValues: {
      monthlyLeadTarget: String(employee.monthlyLeadTarget),
      monthlyCallTarget: String(employee.monthlyCallTarget),
      monthlyConversionTarget: String(employee.monthlyConversionTarget),
      monthlyMeetingTarget: String(employee.monthlyMeetingTarget),
    },
  });

  const handleValidSubmit = (values: EmployeeTargetsFormValues) => {
    onSaveTargets(employee.id, values);
  };

  const totalMeetings = metrics.meetingsScheduled + metrics.meetingsCompleted;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={form.handleSubmit(handleValidSubmit)}
        className="space-y-4 rounded-xl border border-border bg-background/40 p-4 lg:col-span-5"
        noValidate
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Monthly Targets · {employee.name}
            </h3>
            <p className="text-xs text-muted-foreground">
              {employee.designation} · {employee.employeeCode}
            </p>
          </div>
          <EmployeeStatusBadge status={employee.status} size="sm" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormInput
            control={form.control}
            name="monthlyLeadTarget"
            type="number"
            min={1}
            max={5000}
            label="Monthly Lead Target"
            required
          />
          <FormInput
            control={form.control}
            name="monthlyCallTarget"
            type="number"
            min={1}
            max={10000}
            label="Monthly Call Target"
            required
          />
          <FormInput
            control={form.control}
            name="monthlyConversionTarget"
            type="number"
            min={1}
            max={2000}
            label="Monthly Conversion Target"
            required
          />
          <FormInput
            control={form.control}
            name="monthlyMeetingTarget"
            type="number"
            min={0}
            max={1000}
            label="Monthly Meeting Target"
            required
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="submit" size="sm" className="gap-1.5">
            <Check className="size-3.5" />
            Save Targets
          </Button>
        </div>
      </form>

      <div className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Actual Performance vs Configured Targets
            </h3>
            <p className="text-xs text-muted-foreground">
              Live progress computed from Lead Management, Call Logs, and
              Meetings.
            </p>
          </div>
          <Badge variant="secondary" className="font-semibold tabular-nums">
            {metrics.overallTargetPct}% overall
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <TargetProgressItem
            label="Monthly Lead Assignment"
            actual={metrics.assignedLeads}
            target={employee.monthlyLeadTarget}
            pct={metrics.leadTargetPct}
          />
          <TargetProgressItem
            label="Monthly Calls Completed"
            actual={metrics.callsCompleted}
            target={employee.monthlyCallTarget}
            pct={metrics.callTargetPct}
          />
          <TargetProgressItem
            label="Monthly Converted Leads"
            actual={metrics.convertedLeads}
            target={employee.monthlyConversionTarget}
            pct={metrics.conversionTargetPct}
          />
          <TargetProgressItem
            label="Monthly Meetings"
            actual={totalMeetings}
            target={employee.monthlyMeetingTarget}
            pct={metrics.meetingTargetPct}
          />
        </div>
      </div>
    </div>
  );
}

export function EmployeeTargets({
  rows,
  selectedEmployeeId,
  onSelectEmployeeId,
  onSaveTargets,
}: EmployeeTargetsProps) {
  const [internalSelectedId, setInternalSelectedId] = useState<string>(
    rows[0]?.employee.id ?? "",
  );

  const activeId =
    selectedEmployeeId && rows.some((r) => r.employee.id === selectedEmployeeId)
      ? selectedEmployeeId
      : rows.some((r) => r.employee.id === internalSelectedId)
        ? internalSelectedId
        : (rows[0]?.employee.id ?? "");

  const handleSelect = (nextId: string) => {
    setInternalSelectedId(nextId);
    onSelectEmployeeId?.(nextId);
  };

  const selectedRow = useMemo(
    () => rows.find((item) => item.employee.id === activeId) ?? null,
    [activeId, rows],
  );

  const selectItems = useMemo(
    () =>
      rows.map((item) => ({
        label: `${item.employee.name} (${item.employee.employeeCode})`,
        value: item.employee.id,
      })),
    [rows],
  );

  return (
    <div className="space-y-4">
      <ContentCard
        title="Configure Employee Monthly Targets"
        description="Set individual lead assignment, call activity, conversion, and meeting quotas with live attainment progress."
        actions={
          rows.length > 0 ? (
            <Select
              items={selectItems}
              value={activeId || null}
              onValueChange={(value) => {
                if (value) {
                  handleSelect(value);
                }
              }}
            >
              <SelectTrigger className="h-9 w-64 bg-surface text-xs">
                <SelectValue placeholder="Select employee..." />
              </SelectTrigger>
              <SelectContent align="end">
                {rows.map((item) => (
                  <SelectItem key={item.employee.id} value={item.employee.id}>
                    {item.employee.name} ({item.employee.employeeCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null
        }
      >
        {!selectedRow ? (
          <EmptyState
            icon={<Target className="size-5" />}
            title="No employees available"
            description="Add an employee profile to configure monthly targets and track progress."
          />
        ) : (
          <TargetsEditorForm
            key={`${selectedRow.employee.id}-${selectedRow.employee.updatedAt}`}
            row={selectedRow}
            onSaveTargets={onSaveTargets}
          />
        )}
      </ContentCard>

      {rows.length > 0 ? (
        <ContentCard
          title="Team Quota Comparison"
          description="Click any employee row to edit their monthly lead, call, conversion, or meeting targets."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => {
              const { employee, metrics } = row;
              const isSelected = employee.id === selectedRow?.employee.id;
              return (
                <button
                  key={employee.id}
                  type="button"
                  onClick={() => handleSelect(employee.id)}
                  className={cn(
                    "flex flex-col gap-3 rounded-xl border p-3.5 text-left transition-colors",
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background/50 hover:border-primary/40 hover:bg-surface-subtle",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar className="size-8 border border-border">
                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                          {employee.initials || getInitials(employee.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {employee.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {employee.employeeCode} · {employee.designation}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0 tabular-nums">
                      {metrics.overallTargetPct}%
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                    <span>
                      Leads: {metrics.assignedLeads}/
                      {employee.monthlyLeadTarget}
                    </span>
                    <span>
                      Calls: {metrics.callsCompleted}/
                      {employee.monthlyCallTarget}
                    </span>
                    <span>
                      Conv: {metrics.convertedLeads}/
                      {employee.monthlyConversionTarget}
                    </span>
                    <span>
                      Mtgs:{" "}
                      {metrics.meetingsScheduled + metrics.meetingsCompleted}/
                      {employee.monthlyMeetingTarget}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </ContentCard>
      ) : null}
    </div>
  );
}

