"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  FormDatePicker,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SelectOption } from "@/types";
import {
  followUpFormSchema,
  type FollowUpFormValues,
} from "../schemas/lead.schema";
import type {
  LeadEmployee,
  LeadFollowUpRecord,
  LeadRecord,
} from "../types/lead.types";
import { getLocalDateInputValue } from "../utils/lead-helpers";

export interface FollowUpFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead: LeadRecord | null;
  readonly followUp?: LeadFollowUpRecord | null;
  readonly employees: readonly LeadEmployee[];
  readonly onSave: (
    values: FollowUpFormValues,
    existingFollowUpId?: string,
  ) => void;
}

interface FollowUpContentProps {
  readonly lead: LeadRecord;
  readonly followUp?: LeadFollowUpRecord | null;
  readonly employees: readonly LeadEmployee[];
  readonly onClose: () => void;
  readonly onSave: (
    values: FollowUpFormValues,
    existingFollowUpId?: string,
  ) => void;
}

function FollowUpContent({
  lead,
  followUp,
  employees,
  onClose,
  onSave,
}: FollowUpContentProps) {
  const todayDate = getLocalDateInputValue();
  const employeeOptions: readonly SelectOption[] = employees.map((emp) => ({
    label: emp.name,
    value: emp.id,
  }));

  const form = useForm<FollowUpFormValues>({
    resolver: zodResolver(followUpFormSchema),
    defaultValues: {
      title: followUp?.title ?? `Follow up with ${lead.businessName}`,
      employeeId:
        followUp?.employeeId ??
        lead.assignedEmployeeId ??
        employees[0]?.id ??
        "",
      followUpDate: followUp?.followUpDate ?? todayDate,
      followUpTime: followUp?.followUpTime ?? "11:00",
      notes: followUp?.notes ?? "",
    },
  });

  const handleSubmit = (values: FollowUpFormValues) => {
    onSave(values, followUp?.id);
    onClose();
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      <FormInput
        control={form.control}
        name="title"
        label="Follow-up Subject"
        placeholder="e.g. Share multi-branch pricing deck"
        required
      />

      <FormSelect
        control={form.control}
        name="employeeId"
        label="Assigned Employee"
        options={employeeOptions}
        required
      />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormDatePicker
          control={form.control}
          name="followUpDate"
          label="Follow-up Date"
          min={todayDate}
          required
        />
        <FormInput
          control={form.control}
          name="followUpTime"
          label="Follow-up Time"
          type="time"
          required
        />
      </div>

      <FormTextarea
        control={form.control}
        name="notes"
        label="Notes"
        placeholder="Agenda or preparation checklist..."
        rows={3}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          {followUp ? "Save Follow-up" : "Schedule Follow-up"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FollowUpFormDialog({
  open,
  onOpenChange,
  lead,
  followUp,
  employees,
  onSave,
}: FollowUpFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {followUp ? "Edit Follow-up" : "Schedule Follow-up"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {lead
              ? `Manage follow-up reminder for ${lead.id} (${lead.businessName}).`
              : "Schedule a follow-up reminder."}
          </DialogDescription>
        </DialogHeader>

        {open && lead ? (
          <FollowUpContent
            key={`${lead.id}-${followUp?.id ?? "new"}`}
            lead={lead}
            followUp={followUp}
            employees={employees}
            onClose={() => onOpenChange(false)}
            onSave={onSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
