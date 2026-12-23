"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, MapPin, Video, XCircle } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  changeStatusFormSchema,
  type ChangeStatusFormValues,
} from "../schemas/lead.schema";
import type {
  LeadFollowUpRecord,
  LeadMeetingMode,
  LeadMeetingRecord,
  LeadRecord,
} from "../types/lead.types";
import {
  getLocalDateInputValue,
  LEAD_MEETING_MODE_LABELS,
} from "../utils/lead-helpers";
import { ChangeStatusFormFields } from "./ChangeStatusDialog";
import { LeadStatusBadge } from "./LeadStatusBadge";

type MeetingUpdateChoice = "COMPLETED" | "CANCELLED";

const COMPLETED_OUTCOME_PRESETS = [
  "Demo approved & quotation requested",
  "Client requirements finalized",
  "Commercial terms agreed for onboarding",
] as const;

export interface MeetingUpdateDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead: LeadRecord | null;
  readonly followUps?: readonly LeadFollowUpRecord[];
  readonly meetings?: readonly LeadMeetingRecord[];
  readonly onCompleteToConverted: (values: ChangeStatusFormValues) => void;
  readonly onCancelMeetingChangeStatus: (
    values: ChangeStatusFormValues,
  ) => void;
}

function MeetingUpdateContent({
  lead,
  existingFollowUp,
  existingMeeting,
  onClose,
  onCompleteToConverted,
  onCancelMeetingChangeStatus,
}: {
  readonly lead: LeadRecord;
  readonly existingFollowUp: LeadFollowUpRecord | null;
  readonly existingMeeting: LeadMeetingRecord | null;
  readonly onClose: () => void;
  readonly onCompleteToConverted: (values: ChangeStatusFormValues) => void;
  readonly onCancelMeetingChangeStatus: (
    values: ChangeStatusFormValues,
  ) => void;
}) {
  const todayDate = getLocalDateInputValue();
  const [choice, setChoice] = useState<MeetingUpdateChoice>("COMPLETED");
  const [conductedMode, setConductedMode] = useState<LeadMeetingMode>(
    existingMeeting?.meetingMode ?? "IN_PERSON",
  );
  const [completedNotes, setCompletedNotes] = useState("");
  const [completedError, setCompletedError] = useState<string | null>(null);

  const cancelForm = useForm<ChangeStatusFormValues>({
    resolver: zodResolver(changeStatusFormSchema),
    defaultValues: {
      leadId: lead.id,
      status: "FOLLOW_UP",
      followUpDate: existingFollowUp?.followUpDate ?? "",
      followUpTime: existingFollowUp?.followUpTime ?? "10:30",
      meetingDate: existingMeeting?.meetingDate ?? "",
      meetingTime: existingMeeting?.meetingTime ?? "11:00",
      meetingMode: existingMeeting?.meetingMode ?? "IN_PERSON",
      meetingLocation: existingMeeting?.location ?? "",
      futureContactDate: lead.futureContactDate ?? "",
      futurePeriodLabel: lead.futurePeriodLabel ?? "",
      notes: "",
    },
  });

  const handleCompleteSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = completedNotes.trim();
    if (trimmed.length < 5) {
      setCompletedError(
        "Enter brief meeting details (at least 5 characters) before completing.",
      );
      return;
    }

    onCompleteToConverted({
      leadId: lead.id,
      status: "CONVERTED",
      followUpDate: "",
      followUpTime: "10:30",
      meetingDate: "",
      meetingTime: "11:00",
      meetingMode: conductedMode,
      meetingLocation: existingMeeting?.location ?? "",
      futureContactDate: "",
      futurePeriodLabel: "",
      notes: `[${LEAD_MEETING_MODE_LABELS[conductedMode]}] ${trimmed}`,
    });
    onClose();
  };

  const handleCancelSubmit = (values: ChangeStatusFormValues) => {
    onCancelMeetingChangeStatus(values);
    cancelForm.reset();
    onClose();
  };

  return (
    <div className="space-y-4">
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
        <div className="flex items-center gap-2">
          {existingMeeting ? (
            <Badge variant="outline" className="text-[11px] tabular-nums">
              {existingMeeting.meetingDate} · {existingMeeting.meetingTime}
            </Badge>
          ) : null}
          <span className="text-muted-foreground tabular-nums">
            {lead.phone}
          </span>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Meeting update outcome"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
      >
        <button
          type="button"
          role="radio"
          aria-checked={choice === "COMPLETED"}
          onClick={() => setChoice("COMPLETED")}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
            choice === "COMPLETED"
              ? "border-success/50 bg-success/10 ring-1 ring-success/40"
              : "border-border bg-surface hover:bg-surface-subtle",
          )}
        >
          <CheckCircle2
            className={cn(
              "mt-0.5 size-4 shrink-0",
              choice === "COMPLETED" ? "text-success" : "text-muted-foreground",
            )}
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Completed</p>
            <p className="text-xs text-muted-foreground">
              Add meeting summary &amp; move to Converted
            </p>
          </div>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={choice === "CANCELLED"}
          onClick={() => setChoice("CANCELLED")}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
            choice === "CANCELLED"
              ? "border-danger/50 bg-danger/10 ring-1 ring-danger/40"
              : "border-border bg-surface hover:bg-surface-subtle",
          )}
        >
          <XCircle
            className={cn(
              "mt-0.5 size-4 shrink-0",
              choice === "CANCELLED" ? "text-danger" : "text-muted-foreground",
            )}
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Cancelled</p>
            <p className="text-xs text-muted-foreground">
              Cancel meeting &amp; choose further movement
            </p>
          </div>
        </button>
      </div>

      {choice === "COMPLETED" ? (
        <form onSubmit={handleCompleteSubmit} className="space-y-4" noValidate>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-xs">
            <span className="font-medium text-foreground">
              Status Transition
            </span>
            <div className="flex items-center gap-1.5">
              <LeadStatusBadge status={lead.status} />
              <ArrowRight className="size-3.5 text-muted-foreground" />
              <LeadStatusBadge status="CONVERTED" />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">
              Meeting Format Conducted <span className="text-danger">*</span>
            </span>
            <div
              role="radiogroup"
              aria-label="Meeting format conducted"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {(
                [
                  {
                    value: "IN_PERSON" as const,
                    label: "In-Person Visit",
                    sub: "Direct Meet",
                    icon: MapPin,
                  },
                  {
                    value: "ONLINE" as const,
                    label: "Virtual Meeting",
                    sub: "Online Meet",
                    icon: Video,
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = conductedMode === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setConductedMode(item.value)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary/50 bg-primary/8 font-medium text-foreground ring-1 ring-primary/30"
                        : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-3.5 shrink-0",
                        active ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <span>
                      {item.label}{" "}
                      <span className="text-[11px] text-muted-foreground">
                        ({item.sub})
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="meeting-completed-note">
                Short Meeting Details <span className="text-danger">*</span>
              </Label>
              <span className="text-[11px] text-muted-foreground">
                Required before moving to Converted
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COMPLETED_OUTCOME_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setCompletedNotes(preset);
                    setCompletedError(null);
                  }}
                  className="rounded-md border border-border bg-surface-subtle/70 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {preset}
                </button>
              ))}
            </div>

            <Textarea
              id="meeting-completed-note"
              value={completedNotes}
              aria-invalid={Boolean(completedError)}
              onChange={(event) => {
                setCompletedNotes(event.target.value);
                if (completedError && event.target.value.trim().length >= 5) {
                  setCompletedError(null);
                }
              }}
              placeholder="Briefly summarize key discussion, client feedback, or confirmed requirements..."
              rows={2}
              maxLength={500}
              required
            />
            {completedError ? (
              <p className="text-xs text-danger" role="alert">
                {completedError}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Complete &amp; Move to Converted</Button>
          </DialogFooter>
        </form>
      ) : (
        <form
          onSubmit={cancelForm.handleSubmit(handleCancelSubmit)}
          className="space-y-4"
          noValidate
        >
          <ChangeStatusFormFields
            form={cancelForm}
            lead={lead}
            existingFollowUp={existingFollowUp}
            existingMeeting={existingMeeting}
            todayDate={todayDate}
            intermediateStepLabel="Meeting Cancelled"
            selectLabel="Further Movement (Next Status)"
            notesLabel="Cancellation Reason & Further Movement Notes (Optional)"
            notesPlaceholder="Why was the meeting cancelled and what is the next action?"
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Back
            </Button>
            <Button type="submit" variant="destructive">
              Cancel Meeting &amp; Update Status
            </Button>
          </DialogFooter>
        </form>
      )}
    </div>
  );
}

export function MeetingUpdateDialog({
  open,
  onOpenChange,
  lead,
  followUps = [],
  meetings = [],
  onCompleteToConverted,
  onCancelMeetingChangeStatus,
}: MeetingUpdateDialogProps) {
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
          <DialogTitle>Update Scheduled Meeting</DialogTitle>
          <DialogDescription className="sr-only">
            Choose Completed with short meeting details to convert the lead or
            Cancelled to select a new lead status.
          </DialogDescription>
        </DialogHeader>

        {open && lead ? (
          <MeetingUpdateContent
            key={`${lead.id}-${existingMeeting?.id ?? "none"}`}
            lead={lead}
            existingFollowUp={existingFollowUp}
            existingMeeting={existingMeeting}
            onClose={() => onOpenChange(false)}
            onCompleteToConverted={onCompleteToConverted}
            onCancelMeetingChangeStatus={onCancelMeetingChangeStatus}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
