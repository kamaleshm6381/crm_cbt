"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CalendarCheck2, CalendarClock } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import {
  FormDatePicker,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/forms";
import { Badge } from "@/components/ui/badge";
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
  changeStatusFormSchema,
  type ChangeStatusFormValues,
} from "../schemas/lead.schema";
import type {
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
} from "../types/lead.types";
import {
  getInitialActionStatus,
  getLocalDateInputValue,
  LEAD_ACTION_STATUS_OPTIONS,
} from "../utils/lead-helpers";
import { LeadStatusBadge } from "./LeadStatusBadge";

export interface ChangeStatusDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead: LeadRecord | null;
  readonly followUps?: readonly LeadFollowUpRecord[];
  readonly meetings?: readonly LeadMeetingRecord[];
  readonly onSubmit: (values: ChangeStatusFormValues) => void;
}

function ChangeStatusFormContent({
  lead,
  existingFollowUp,
  existingMeeting,
  onClose,
  onSubmit,
}: {
  readonly lead: LeadRecord;
  readonly existingFollowUp: LeadFollowUpRecord | null;
  readonly existingMeeting: LeadMeetingRecord | null;
  readonly onClose: () => void;
  readonly onSubmit: (values: ChangeStatusFormValues) => void;
}) {
  const todayDate = getLocalDateInputValue();

  const fallbackFollowUpDate = lead.nextFollowUpAt
    ? lead.nextFollowUpAt.slice(0, 10)
    : "";
  const fallbackFollowUpTime = lead.nextFollowUpAt
    ? lead.nextFollowUpAt.slice(11, 16)
    : "10:30";

  const fallbackMeetingDate = lead.nextMeetingAt
    ? lead.nextMeetingAt.slice(0, 10)
    : "";
  const fallbackMeetingTime = lead.nextMeetingAt
    ? lead.nextMeetingAt.slice(11, 16)
    : "11:00";

  const form = useForm<ChangeStatusFormValues>({
    resolver: zodResolver(changeStatusFormSchema),
    defaultValues: {
      leadId: lead.id,
      status: getInitialActionStatus(lead.status),
      followUpDate: existingFollowUp?.followUpDate ?? fallbackFollowUpDate,
      followUpTime: existingFollowUp?.followUpTime ?? fallbackFollowUpTime,
      meetingDate: existingMeeting?.meetingDate ?? fallbackMeetingDate,
      meetingTime: existingMeeting?.meetingTime ?? fallbackMeetingTime,
      meetingLocation: existingMeeting?.location ?? "",
      notes: "",
    },
  });

  const watchedStatus = useWatch({ control: form.control, name: "status" });

  const handleSubmit = (values: ChangeStatusFormValues) => {
    onSubmit(values);
    form.reset();
    onClose();
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <div>
          <span className="font-mono font-semibold text-foreground">
            {lead.id}
          </span>
          <span className="mx-1.5 text-muted-foreground">·</span>
          <span className="font-medium text-foreground">
            {lead.businessName}
          </span>
        </div>
        <span className="text-muted-foreground tabular-nums">{lead.phone}</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-accent/40 px-3 py-2 text-xs">
        <span className="font-medium text-muted-foreground">
          Status Transition
        </span>
        <div className="flex items-center gap-1.5">
          <LeadStatusBadge status={lead.status} />
          <ArrowRight className="size-3.5 text-muted-foreground" />
          <LeadStatusBadge status={watchedStatus} />
        </div>
      </div>

      <FormSelect
        control={form.control}
        name="status"
        label="Select Status"
        options={LEAD_ACTION_STATUS_OPTIONS}
        required
      />

      {watchedStatus === "FOLLOW_UP" ? (
        <div className="space-y-3 rounded-xl border border-warning/30 bg-warning/5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <CalendarClock className="size-4 text-warning" />
              <span>Follow-up Scheduling Bar</span>
            </div>
            {existingFollowUp ? (
              <Badge variant="outline" className="text-[11px] tabular-nums">
                Current: {existingFollowUp.followUpDate} ·{" "}
                {existingFollowUp.followUpTime}
              </Badge>
            ) : null}
          </div>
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
        </div>
      ) : null}

      {watchedStatus === "MEETING_SCHEDULED" ? (
        <div className="space-y-3 rounded-xl border border-primary/25 bg-accent/30 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <CalendarCheck2 className="size-4 text-primary" />
              <span>Meeting Scheduling Bar</span>
            </div>
            {existingMeeting ? (
              <Badge variant="outline" className="text-[11px] tabular-nums">
                Current: {existingMeeting.meetingDate} ·{" "}
                {existingMeeting.meetingTime}
              </Badge>
            ) : null}
          </div>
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
            name="meetingLocation"
            label="Meeting Location / Link"
            placeholder="e.g. Client office, Google Meet, or Zoom"
          />
        </div>
      ) : null}

      <FormTextarea
        control={form.control}
        name="notes"
        label="Status Note (Optional)"
        placeholder="Add reason or context for this status update..."
        rows={2}
        maxLength={500}
        showCount
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          {watchedStatus === "FOLLOW_UP" || watchedStatus === "MEETING_SCHEDULED"
            ? existingFollowUp || existingMeeting
              ? "Update Status & Schedule"
              : "Save Status & Schedule"
            : "Update Status"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ChangeStatusDialog({
  open,
  onOpenChange,
  lead,
  followUps = [],
  meetings = [],
  onSubmit,
}: ChangeStatusDialogProps) {
  const existingFollowUp = lead
    ? (followUps.find(
        (fu) => fu.leadId === lead.id && fu.status === "PENDING",
      ) ?? null)
    : null;
  const existingMeeting = lead
    ? (meetings.find(
        (mtg) =>
          mtg.leadId === lead.id &&
          (mtg.status === "SCHEDULED" || mtg.status === "RESCHEDULED"),
      ) ?? null)
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Change Lead Status</DialogTitle>
          <DialogDescription className="sr-only">
            Select Follow-up, Meeting Scheduled, Not Interested, Invalid Leads,
            or Converted and manage scheduling dates and times separately from
            Log Call.
          </DialogDescription>
        </DialogHeader>

        {open && lead ? (
          <ChangeStatusFormContent
            key={`${lead.id}-${existingFollowUp?.id ?? "none"}-${existingMeeting?.id ?? "none"}`}
            lead={lead}
            existingFollowUp={existingFollowUp}
            existingMeeting={existingMeeting}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

