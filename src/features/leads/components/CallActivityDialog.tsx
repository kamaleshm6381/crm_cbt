"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, FileText, PhoneCall } from "lucide-react";
import { useForm } from "react-hook-form";
import { FormInput, FormTextarea } from "@/components/forms";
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
  callActivityFormSchema,
  type CallActivityFormValues,
} from "../schemas/lead.schema";
import type { LeadEmployee, LeadRecord } from "../types/lead.types";

function getNowLocalDateTimeInput(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export interface CallActivityDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead: LeadRecord | null;
  readonly allLeads?: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onSubmit: (values: CallActivityFormValues) => void;
}

interface CallFormContentProps {
  readonly lead: LeadRecord;
  readonly employees: readonly LeadEmployee[];
  readonly onClose: () => void;
  readonly onSubmit: (values: CallActivityFormValues) => void;
}

function CallFormContent({
  lead,
  employees,
  onClose,
  onSubmit,
}: CallFormContentProps) {
  const assignedEmployee = employees.find(
    (emp) => emp.id === lead.assignedEmployeeId,
  );

  const form = useForm<CallActivityFormValues>({
    resolver: zodResolver(callActivityFormSchema),
    defaultValues: {
      leadId: lead.id,
      calledAt: getNowLocalDateTimeInput(),
      employeeId: lead.assignedEmployeeId ?? employees[0]?.id ?? "",
      outcome: lead.status,
      durationMinutes: "5",
      notes: "",
      followUpDate: "",
      followUpTime: "10:30",
      meetingDate: "",
      meetingTime: "11:00",
      meetingLocation: "",
    },
  });

  const handleSubmit = (values: CallActivityFormValues) => {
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
        <div className="min-w-0">
          <span className="font-mono font-semibold text-foreground">
            {lead.id}
          </span>
          <span className="mx-1.5 text-muted-foreground">·</span>
          <span className="font-medium text-foreground">
            {lead.businessName}
          </span>
          {assignedEmployee ? (
            <>
              <span className="mx-1.5 text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                Rep: {assignedEmployee.name}
              </span>
            </>
          ) : null}
        </div>
        <span className="text-muted-foreground tabular-nums">{lead.phone}</span>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <PhoneCall className="size-3.5 text-primary" />
            <span>Call Timing</span>
          </div>
          <FormInput
            control={form.control}
            name="calledAt"
            label="Call Date & Time"
            type="datetime-local"
            required
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Clock className="size-3.5 text-primary" />
            <span>Duration</span>
          </div>
          <FormInput
            control={form.control}
            name="durationMinutes"
            label="Call Duration (minutes)"
            type="number"
            min={0}
            max={300}
            required
          />
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <FileText className="size-3.5 text-primary" />
          <span>Call Summary</span>
        </div>
        <FormTextarea
          control={form.control}
          name="notes"
          label="Call Notes"
          placeholder="Summarize customer response, discussion points, or next steps..."
          rows={3}
          maxLength={500}
          showCount
          required
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Save Call Record</Button>
      </DialogFooter>
    </form>
  );
}

export function CallActivityDialog({
  open,
  onOpenChange,
  lead,
  allLeads = [],
  employees,
  onSubmit,
}: CallActivityDialogProps) {
  const [selectedLeadId, setSelectedLeadId] = useState<string>("");

  const activeLead =
    lead ?? allLeads.find((item) => item.id === selectedLeadId) ?? null;

  const handleClose = () => {
    setSelectedLeadId("");
    onOpenChange(false);
  };

  const handleSubmitted = (values: CallActivityFormValues) => {
    onSubmit(values);
    setSelectedLeadId("");
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Log Call</DialogTitle>
          <DialogDescription>
            Record call date, duration, and summary notes. Use Change Status
            separately to update lead stage or schedule follow-ups and meetings.
          </DialogDescription>
        </DialogHeader>

        {open && !lead && allLeads.length > 0 && !activeLead ? (
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Select Lead to Log Call
              </label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-1 focus:ring-ring"
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
              >
                <option value="">
                  -- Choose a lead ({allLeads.length} available) --
                </option>
                {allLeads.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.businessName} ({item.phone}) · Status: {item.status}
                  </option>
                ))}
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
            </DialogFooter>
          </div>
        ) : null}

        {open && activeLead ? (
          <CallFormContent
            key={activeLead.id}
            lead={activeLead}
            employees={employees}
            onClose={handleClose}
            onSubmit={handleSubmitted}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
