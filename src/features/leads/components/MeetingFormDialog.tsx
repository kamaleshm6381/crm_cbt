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
  meetingFormSchema,
  type MeetingFormValues,
} from "../schemas/lead.schema";
import type {
  LeadEmployee,
  LeadMeetingRecord,
  LeadRecord,
} from "../types/lead.types";
import { getLocalDateInputValue } from "../utils/lead-helpers";

export interface MeetingFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead: LeadRecord | null;
  readonly meeting?: LeadMeetingRecord | null;
  readonly employees: readonly LeadEmployee[];
  readonly onSave: (
    values: MeetingFormValues,
    existingMeetingId?: string,
  ) => void;
}

interface MeetingContentProps {
  readonly lead: LeadRecord;
  readonly meeting?: LeadMeetingRecord | null;
  readonly employees: readonly LeadEmployee[];
  readonly onClose: () => void;
  readonly onSave: (
    values: MeetingFormValues,
    existingMeetingId?: string,
  ) => void;
}

function MeetingContent({
  lead,
  meeting,
  employees,
  onClose,
  onSave,
}: MeetingContentProps) {
  const todayDate = getLocalDateInputValue();
  const employeeOptions: readonly SelectOption[] = employees.map((emp) => ({
    label: emp.name,
    value: emp.id,
  }));

  const form = useForm<MeetingFormValues>({
    resolver: zodResolver(meetingFormSchema),
    defaultValues: {
      title: meeting?.title ?? `Client meeting · ${lead.businessName}`,
      employeeId:
        meeting?.employeeId ??
        lead.assignedEmployeeId ??
        employees[0]?.id ??
        "",
      meetingDate: meeting?.meetingDate ?? todayDate,
      meetingTime: meeting?.meetingTime ?? "15:00",
      location: meeting?.location ?? "",
      notes: meeting?.notes ?? "",
    },
  });

  const handleSubmit = (values: MeetingFormValues) => {
    onSave(values, meeting?.id);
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
        label="Meeting Title"
        placeholder="e.g. On-site walkthrough & proposal demo"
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
          name="meetingDate"
          label="Meeting Date"
          min={todayDate}
          required
        />
        <FormInput
          control={form.control}
          name="meetingTime"
          label="Meeting Time"
          type="time"
          required
        />
      </div>

      <FormInput
        control={form.control}
        name="location"
        label="Location / Meeting Link"
        placeholder="e.g. Client Office, Google Meet, or Zoom"
      />

      <FormTextarea
        control={form.control}
        name="notes"
        label="Agenda / Notes"
        placeholder="Key stakeholders, discussion items, or demo checklist..."
        rows={3}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          {meeting ? "Reschedule Meeting" : "Schedule Meeting"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MeetingFormDialog({
  open,
  onOpenChange,
  lead,
  meeting,
  employees,
  onSave,
}: MeetingFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {meeting ? "Reschedule Meeting" : "Schedule Meeting"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {lead
              ? `Manage meeting booking for ${lead.id} (${lead.businessName}).`
              : "Schedule a client meeting."}
          </DialogDescription>
        </DialogHeader>

        {open && lead ? (
          <MeetingContent
            key={`${lead.id}-${meeting?.id ?? "new"}`}
            lead={lead}
            meeting={meeting}
            employees={employees}
            onClose={() => onOpenChange(false)}
            onSave={onSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

