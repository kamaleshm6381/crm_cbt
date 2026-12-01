"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { StatusBadge } from "@/components/common/status-badge";
import { FormSelect, FormTextarea } from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  leadAssignmentSchema,
  type LeadAssignmentFormValues,
} from "../schemas/lead.schema";
import type { LeadEmployee, LeadRecord } from "../types/lead.types";
import {
  buildAssignableEmployeeOptions,
  getEmployeeById,
} from "../utils/lead-helpers";

export interface LeadAssignmentDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly targetLeads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onAssign: (
    leadIds: readonly string[],
    employeeId: string,
    note?: string,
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

  const employeeOptions = buildAssignableEmployeeOptions(employees, {
    currentAssigneeId: singleLead?.assignedEmployeeId,
    includeUnassigned: false,
    formatMode: "territory",
  });

  const form = useForm<LeadAssignmentFormValues>({
    resolver: zodResolver(leadAssignmentSchema),
    defaultValues: {
      employeeId: singleLead?.assignedEmployeeId ?? "",
      note: "",
    },
  });

  const handleSubmit = (values: LeadAssignmentFormValues) => {
    onAssign(
      targetLeads.map((lead) => lead.id),
      values.employeeId,
      values.note,
    );
    onClose();
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      {singleLead ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2.5 text-xs">
          <div>
            <p className="font-medium text-foreground">
              {singleLead.businessName}
            </p>
            <p className="text-muted-foreground">{singleLead.id}</p>
          </div>
          <StatusBadge tone={currentAssignee ? "info" : "neutral"} size="sm">
            Current: {currentAssignee?.name ?? "Unassigned"}
          </StatusBadge>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2.5 text-xs text-muted-foreground">
          Reassigning{" "}
          <strong className="text-foreground">{targetLeads.length}</strong>{" "}
          selected leads.
        </div>
      )}

      <FormSelect
        control={form.control}
        name="employeeId"
        label="Assign Employee"
        options={employeeOptions}
        placeholder="Choose a representative"
        required
      />

      <FormTextarea
        control={form.control}
        name="note"
        label="Handover Note"
        placeholder="Optional context for territory or follow-up handover..."
        rows={2}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          {singleLead ? "Save Assignment" : `Assign ${targetLeads.length} Leads`}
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isBulk ? "Bulk Assign Employee" : "Assign / Reassign Lead"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {isBulk
              ? "Assign all selected leads to a sales representative."
              : "Select an employee to own outreach and follow-ups for this lead."}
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

