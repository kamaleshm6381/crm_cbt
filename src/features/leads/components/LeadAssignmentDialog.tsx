"use client";

import { useMemo, useState } from "react";
import { Check, MapPin, Phone, UserCheck } from "lucide-react";
import { SearchInput } from "@/components/common/search-input";
import { StatusBadge } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { LeadEmployee, LeadRecord } from "../types/lead.types";
import { getEmployeeById } from "../utils/lead-helpers";

export interface LeadAssignmentDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly targetLeads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onAssign: (
    leadIds: readonly string[],
    employeeId: string,
    note?: string,
    supportingEmployeeIds?: readonly string[],
  ) => void;
}

interface AssignmentFormContentProps {
  readonly targetLeads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onClose: () => void;
  readonly onAssign: (
    leadIds: readonly string[],
    employeeId: string,
    note?: string,
    supportingEmployeeIds?: readonly string[],
  ) => void;
}

function AssignmentFormContent({
  targetLeads,
  employees,
  onClose,
  onAssign,
}: AssignmentFormContentProps) {
  const singleLead = targetLeads.length === 1 ? targetLeads[0] : undefined;
  const currentAssignee = singleLead
    ? getEmployeeById(employees, singleLead.assignedEmployeeId)
    : undefined;

  const [empSearch, setEmpSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (!singleLead) return [];
    const initial = new Set<string>();
    if (singleLead.assignedEmployeeId) initial.add(singleLead.assignedEmployeeId);
    for (const sid of singleLead.supportingEmployeeIds ?? []) {
      initial.add(sid);
    }
    return Array.from(initial);
  });
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const assignableEmployees = useMemo(
    () =>
      employees.filter(
        (emp) =>
          emp.active !== false || emp.id === singleLead?.assignedEmployeeId,
      ),
    [employees, singleLead?.assignedEmployeeId],
  );

  const visibleEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return assignableEmployees;
    return assignableEmployees.filter((emp) =>
      [emp.name, emp.role, emp.territory, emp.phone]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [assignableEmployees, empSearch]);

  function toggleEmployee(empId: string) {
    setErrorMsg(null);
    setSelectedIds((prev) =>
      prev.includes(empId)
        ? prev.filter((id) => id !== empId)
        : [...prev, empId],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) {
      setErrorMsg("Select at least one employee to assign.");
      return;
    }
    const primaryId = selectedIds[0]!;
    onAssign(
      targetLeads.map((lead) => lead.id),
      primaryId,
      note.trim() || undefined,
      selectedIds,
    );
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {singleLead ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2.5 text-xs">
          <div>
            <p className="font-medium text-foreground">
              {singleLead.businessName}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              {singleLead.id}
            </p>
          </div>
          <StatusBadge tone={currentAssignee ? "info" : "neutral"} size="sm">
            Primary: {currentAssignee?.name ?? "Unassigned"}
          </StatusBadge>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2.5 text-xs">
          <span className="text-muted-foreground">
            Assigning{" "}
            <strong className="text-foreground">{targetLeads.length}</strong>{" "}
            checked leads
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            {targetLeads
              .slice(0, 3)
              .map((l) => l.id)
              .join(", ")}
            {targetLeads.length > 3 ? ` +${targetLeads.length - 3}` : ""}
          </span>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">
            Assign Staff ({selectedIds.length} selected — 1st is Primary Owner)
          </span>
          <SearchInput
            value={empSearch}
            onValueChange={setEmpSearch}
            placeholder="Filter staff..."
            className="w-full sm:w-48"
          />
        </div>

        <div
          role="group"
          aria-label="Multi-staff assignment checklist"
          className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
        >
          {visibleEmployees.map((emp) => {
            const isChecked = selectedIds.includes(emp.id);
            const isPrimary = selectedIds[0] === emp.id;
            return (
              <button
                key={emp.id}
                type="button"
                aria-pressed={isChecked}
                onClick={() => toggleEmployee(emp.id)}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isChecked
                    ? "border-primary bg-primary/[0.06] ring-1 ring-primary shadow-xs"
                    : "border-border bg-card hover:border-primary/40 hover:bg-surface-subtle/60",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                    isChecked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-surface",
                  )}
                >
                  {isChecked ? <Check className="size-3" strokeWidth={3} /> : null}
                </span>

                <Avatar className="size-7 shrink-0 border border-border">
                  <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                    {emp.initials}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-semibold text-foreground">
                      {emp.name}
                    </span>
                    {isPrimary ? (
                      <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-primary">
                        Primary
                      </span>
                    ) : isChecked ? (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
                        Staff
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {emp.role}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="size-2.5" />
                      {emp.territory}
                    </span>
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      <Phone className="size-2.5" />
                      {emp.phone}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {errorMsg ? (
          <p className="text-xs font-medium text-danger">{errorMsg}</p>
        ) : null}
      </div>

      <div className="space-y-1">
        <Label>Handover Note</Label>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional context for territory or follow-up handover..."
          rows={2}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" className="gap-1.5">
          <UserCheck className="size-3.5" aria-hidden="true" />
          <span>
            Assign {selectedIds.length > 1 ? `${selectedIds.length} Staff` : "Staff"}
          </span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LeadAssignmentDialog({
  open,
  onOpenChange,
  targetLeads,
  employees,
  onAssign,
}: LeadAssignmentDialogProps) {
  const isBulk = targetLeads.length > 1;
  const singleKey = targetLeads.map((lead) => lead.id).join(",");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isBulk ? "Assign Staff (Multi-Select)" : "Assign Staff"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Select one or more staff members to assign to the selected leads.
          </DialogDescription>
        </DialogHeader>

        {open && targetLeads.length > 0 ? (
          <AssignmentFormContent
            key={singleKey}
            targetLeads={targetLeads}
            employees={employees}
            onClose={() => onOpenChange(false)}
            onAssign={onAssign}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
