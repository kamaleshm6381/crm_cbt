"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  FormDatePicker,
  FormFieldWrapper,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/forms";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Divider } from "@/components/layout/divider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  LeadEmployee,
  LeadRecord,
} from "@/features/leads/types/lead.types";
import { buildAssignableEmployeeOptions } from "@/features/leads/utils/lead-helpers";
import type { SelectOption } from "@/types";
import {
  createFollowUpManagementSchema,
  type FollowUpManagementFormValues,
} from "../schemas/follow-up.schema";
import {
  FOLLOW_UP_PRIORITIES,
  type FollowUpEnrichedRow,
  type FollowUpPriority,
} from "../types/follow-up.types";
import { resolveFollowUpPriority } from "../utils/follow-up.utils";

export type FollowUpDialogMode = "create" | "edit" | "reschedule";

const PRIORITY_OPTIONS: readonly SelectOption[] = FOLLOW_UP_PRIORITIES.map(
  (item) => ({
    label: item === "HIGH" ? "High" : item === "MEDIUM" ? "Medium" : "Low",
    value: item,
  }),
);

export interface FollowUpFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mode: FollowUpDialogMode;
  readonly initialRow?: FollowUpEnrichedRow | null;
  readonly leads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly defaultDateStr: string;
  readonly onSubmitFollowUp: (input: {
    readonly existingFollowUpId?: string;
    readonly leadId: string;
    readonly values: {
      readonly title: string;
      readonly employeeId: string;
      readonly followUpDate: string;
      readonly followUpTime: string;
      readonly priority: FollowUpPriority;
      readonly notes: string;
    };
  }) => void;
}

function getInitialValues(
  mode: FollowUpDialogMode,
  initialRow: FollowUpEnrichedRow | null | undefined,
  leads: readonly LeadRecord[],
  employees: readonly LeadEmployee[],
  defaultDateStr: string,
): FollowUpManagementFormValues {
  if (initialRow) {
    return {
      leadId: initialRow.followUp.leadId,
      customerName: initialRow.customerName,
      companyName: initialRow.companyName,
      phoneNumber: initialRow.phoneNumber,
      employeeId: initialRow.followUp.employeeId,
      followUpDate:
        mode === "reschedule" && initialRow.computedStatus === "OVERDUE"
          ? defaultDateStr
          : initialRow.followUp.followUpDate,
      followUpTime: initialRow.followUp.followUpTime,
      priority: initialRow.priority,
      title: initialRow.followUp.title,
      notes: initialRow.followUp.notes ?? "",
    };
  }

  const firstLead = leads[0] ?? null;
  const activeEmpId =
    firstLead?.assignedEmployeeId ??
    employees.find((emp) => emp.active !== false)?.id ??
    employees[0]?.id ??
    "";

  return {
    leadId: firstLead?.id ?? "",
    customerName: firstLead?.contactPerson ?? "",
    companyName: firstLead?.businessName ?? "",
    phoneNumber: firstLead?.phone ?? "",
    employeeId: activeEmpId,
    followUpDate: defaultDateStr,
    followUpTime: "16:00",
    priority: resolveFollowUpPriority({}, firstLead),
    title: firstLead ? `Follow up with ${firstLead.businessName}` : "",
    notes: "",
  };
}

interface FollowUpFormContentProps {
  readonly mode: FollowUpDialogMode;
  readonly initialRow?: FollowUpEnrichedRow | null;
  readonly leads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly defaultDateStr: string;
  readonly onCancel: () => void;
  readonly onSubmitFollowUp: FollowUpFormDialogProps["onSubmitFollowUp"];
}

function FollowUpFormContent({
  mode,
  initialRow,
  leads,
  employees,
  defaultDateStr,
  onCancel,
  onSubmitFollowUp,
}: FollowUpFormContentProps) {
  const isCreate = mode === "create";
  const isReschedule = mode === "reschedule";

  const schema = useMemo(
    () =>
      createFollowUpManagementSchema({
        enforceFutureDateTime: isCreate || isReschedule,
      }),
    [isCreate, isReschedule],
  );

  const form = useForm<FollowUpManagementFormValues>({
    resolver: zodResolver(schema),
    defaultValues: getInitialValues(
      mode,
      initialRow,
      leads,
      employees,
      defaultDateStr,
    ),
  });

  const watchedLeadId = useWatch({ control: form.control, name: "leadId" });

  const leadSelectItems = useMemo(
    () =>
      leads.map((lead) => ({
        label: `${lead.id} · ${lead.businessName} (${lead.contactPerson})`,
        value: lead.id,
      })),
    [leads],
  );

  const selectedLead = useMemo(
    () => leads.find((item) => item.id === watchedLeadId) ?? null,
    [leads, watchedLeadId],
  );

  const employeeOptions = useMemo(
    () =>
      buildAssignableEmployeeOptions(employees, {
        currentAssigneeId:
          initialRow?.followUp.employeeId ?? selectedLead?.assignedEmployeeId,
        includeUnassigned: false,
        formatMode: "name",
      }),
    [employees, initialRow?.followUp.employeeId, selectedLead?.assignedEmployeeId],
  );

  const handleLeadSelection = (nextLeadId: string) => {
    const matched = leads.find((item) => item.id === nextLeadId);
    if (!matched) {
      return;
    }
    form.setValue("customerName", matched.contactPerson);
    form.setValue("companyName", matched.businessName);
    form.setValue("phoneNumber", matched.phone);
    if (matched.assignedEmployeeId) {
      form.setValue("employeeId", matched.assignedEmployeeId);
    }
    form.setValue("priority", resolveFollowUpPriority({}, matched));
    const currentTitle = form.getValues("title");
    if (!currentTitle || currentTitle.startsWith("Follow up with ")) {
      form.setValue("title", `Follow up with ${matched.businessName}`);
    }
  };

  const handleValidSubmit = (values: FollowUpManagementFormValues) => {
    onSubmitFollowUp({
      existingFollowUpId: initialRow?.followUp.id,
      leadId: values.leadId,
      values: {
        title: values.title,
        employeeId: values.employeeId,
        followUpDate: values.followUpDate,
        followUpTime: values.followUpTime,
        priority: values.priority,
        notes: values.notes,
      },
    });
    onCancel();
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleValidSubmit)}
      className="space-y-4"
      noValidate
    >
      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Customer Information
        </p>

        <FormFieldWrapper
          control={form.control}
          name="leadId"
          label="Select Existing Lead"
          required
          description={
            isCreate
              ? "Choosing a lead automatically populates customer details below without creating duplicate leads."
              : "Follow-up remains permanently linked to this lead."
          }
        >
          {({ id, field, invalid, describedBy }) => (
            <Select
              items={leadSelectItems}
              value={field.value ? String(field.value) : null}
              onValueChange={(nextValue) => {
                const valueStr = nextValue ?? "";
                field.onChange(valueStr);
                if (valueStr) {
                  handleLeadSelection(valueStr);
                }
              }}
              disabled={!isCreate}
            >
              <SelectTrigger
                id={id}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                onBlur={field.onBlur}
                className="h-9 w-full bg-surface shadow-xs"
              >
                <SelectValue placeholder="Select an existing lead..." />
              </SelectTrigger>
              <SelectContent align="start">
                {leadSelectItems.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormFieldWrapper>

        <div className="grid gap-3 sm:grid-cols-3">
          <FormInput
            control={form.control}
            name="customerName"
            label="Customer Name"
            readOnly
            inputClassName="bg-muted/40"
          />
          <FormInput
            control={form.control}
            name="companyName"
            label="Company Name"
            readOnly
            inputClassName="bg-muted/40"
          />
          <FormInput
            control={form.control}
            name="phoneNumber"
            label="Phone Number"
            readOnly
            inputClassName="bg-muted/40 tabular-nums"
          />
        </div>
      </div>

      <Divider label="Follow-up Schedule & Priority" />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormSelect
          control={form.control}
          name="employeeId"
          label="Assigned Employee"
          required
          options={employeeOptions}
        />

        <FormSelect
          control={form.control}
          name="priority"
          label="Priority"
          required
          options={PRIORITY_OPTIONS}
        />

        <FormDatePicker
          control={form.control}
          name="followUpDate"
          label="Follow-up Date"
          min={isCreate || isReschedule ? defaultDateStr : undefined}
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

      <FormInput
        control={form.control}
        name="title"
        label="Follow-up Reason"
        required
        placeholder="e.g., Review quotation pricing and contract timeline"
      />

      <FormTextarea
        control={form.control}
        name="notes"
        label="Notes"
        placeholder="Callback preparation points or context..."
        rows={3}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {isCreate
            ? "Create Follow-up"
            : isReschedule
              ? "Save Reschedule"
              : "Save Changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FollowUpFormDialog({
  open,
  onOpenChange,
  mode,
  initialRow,
  leads,
  employees,
  defaultDateStr,
  onSubmitFollowUp,
}: FollowUpFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "create"
              ? "Create Follow-up"
              : mode === "reschedule"
                ? `Reschedule Follow-up · ${initialRow?.followUp.id ?? ""}`
                : `Edit Follow-up · ${initialRow?.followUp.id ?? ""}`}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {mode === "create"
              ? "Schedule a follow-up task linked directly to an existing CRM lead."
              : "Updates the existing follow-up record cleanly while preserving creation timestamp and history."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <FollowUpFormContent
            key={`${mode}-${initialRow?.followUp.id ?? "new"}`}
            mode={mode}
            initialRow={initialRow}
            leads={leads}
            employees={employees}
            defaultDateStr={defaultDateStr}
            onCancel={() => onOpenChange(false)}
            onSubmitFollowUp={onSubmitFollowUp}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
