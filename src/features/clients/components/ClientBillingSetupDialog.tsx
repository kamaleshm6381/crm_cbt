"use client";

import { useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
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
import { getLocalDateInputValue } from "@/features/leads/utils/lead-helpers";
import type { SelectOption } from "@/types";
import {
  clientBillingSetupSchema,
  type ClientBillingSetupFormValues,
} from "../schemas/client.schema";
import {
  CLIENT_BILLING_CYCLES,
  CLIENT_BILL_STATUSES,
  type BillingCycle,
  type ClientRecord,
} from "../types/client.types";
import {
  calculateNextDueDate,
  getDefaultReminderDays,
} from "../utils/client.utils";

const BILLING_CYCLE_OPTIONS: readonly SelectOption[] = CLIENT_BILLING_CYCLES.map(
  (cycle) => ({
    value: cycle,
    label: cycle === "MONTHLY" ? "Monthly" : "Yearly",
  }),
);

const PAYMENT_STATUS_OPTIONS: readonly SelectOption[] = CLIENT_BILL_STATUSES.map(
  (status) => ({
    value: status,
    label:
      status === "PAID"
        ? "Paid"
        : status === "PARTIAL"
          ? "Partial"
          : status === "PENDING"
            ? "Pending"
            : "Overdue",
  }),
);

export interface ClientBillingSetupDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly businessName: string;
  readonly contactLabel: string;
  readonly initialClient?: ClientRecord | null;
  readonly initialCycle?: BillingCycle;
  readonly submitLabel?: string;
  readonly secondarySubmitLabel?: string;
  readonly onSubmit: (
    values: ClientBillingSetupFormValues,
    goToClients?: boolean,
  ) => void;
}

function BillingSetupFormContent({
  businessName,
  contactLabel,
  initialClient,
  initialCycle = "MONTHLY",
  submitLabel = "Save Billing Setup",
  secondarySubmitLabel,
  onClose,
  onSubmit,
}: {
  readonly businessName: string;
  readonly contactLabel: string;
  readonly initialClient?: ClientRecord | null;
  readonly initialCycle?: BillingCycle;
  readonly submitLabel?: string;
  readonly secondarySubmitLabel?: string;
  readonly onClose: () => void;
  readonly onSubmit: (
    values: ClientBillingSetupFormValues,
    goToClients?: boolean,
  ) => void;
}) {
  const defaultStartDate =
    initialClient?.billingStartDate ?? getLocalDateInputValue();
  const defaultCycle = initialClient?.billingCycle ?? initialCycle;

  const form = useForm<ClientBillingSetupFormValues>({
    resolver: zodResolver(clientBillingSetupSchema),
    defaultValues: {
      billingCycle: defaultCycle,
      billAmountInr: initialClient
        ? String(initialClient.billAmountInr)
        : defaultCycle === "YEARLY"
          ? "120000"
          : "15000",
      billingStartDate: defaultStartDate,
      nextDueDate:
        initialClient?.nextDueDate ??
        calculateNextDueDate(defaultStartDate, defaultCycle),
      paymentStatus: initialClient?.paymentStatus ?? "PENDING",
      reminderDaysBefore: String(
        initialClient?.reminderDaysBefore ?? getDefaultReminderDays(defaultCycle),
      ),
      notes: initialClient?.notes ?? "",
    },
  });

  const watchedCycle = useWatch({ control: form.control, name: "billingCycle" });
  const watchedStartDate = useWatch({
    control: form.control,
    name: "billingStartDate",
  });
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (watchedStartDate && /^\d{4}-\d{2}-\d{2}$/.test(watchedStartDate)) {
      form.setValue(
        "nextDueDate",
        calculateNextDueDate(watchedStartDate, watchedCycle),
        { shouldValidate: true },
      );
      form.setValue(
        "reminderDaysBefore",
        String(getDefaultReminderDays(watchedCycle)),
      );
    }
  }, [form, watchedCycle, watchedStartDate]);

  const handleSave = (goToClients: boolean) =>
    form.handleSubmit((values) => {
      onSubmit(values, goToClients);
      onClose();
    });

  return (
    <form onSubmit={handleSave(false)} className="space-y-4" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <span className="font-medium text-foreground">{businessName}</span>
        <span className="text-muted-foreground">{contactLabel}</span>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormSelect
          control={form.control}
          name="billingCycle"
          label="Billing Plan"
          options={BILLING_CYCLE_OPTIONS}
          required
        />

        <FormInput
          control={form.control}
          name="billAmountInr"
          label="Bill Amount (INR)"
          type="number"
          min={1}
          required
        />

        <FormDatePicker
          control={form.control}
          name="billingStartDate"
          label="Start Date"
          required
        />

        <FormDatePicker
          control={form.control}
          name="nextDueDate"
          label="Next Due / Renewal Date"
          required
        />

        <FormSelect
          control={form.control}
          name="paymentStatus"
          label="Payment Status"
          options={PAYMENT_STATUS_OPTIONS}
          required
        />

        <FormInput
          control={form.control}
          name="reminderDaysBefore"
          label="Notify Days Before Due"
          type="number"
          min={0}
          max={60}
          required
        />
      </div>

      <FormTextarea
        control={form.control}
        name="notes"
        label="Billing Notes"
        placeholder="Optional plan or invoice notes..."
        rows={2}
        maxLength={400}
        showCount
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        {secondarySubmitLabel ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleSave(true)()}
          >
            {secondarySubmitLabel}
          </Button>
        ) : null}
        <Button type="submit">{submitLabel}</Button>
      </DialogFooter>
    </form>
  );
}

export function ClientBillingSetupDialog({
  open,
  onOpenChange,
  title,
  businessName,
  contactLabel,
  initialClient,
  initialCycle = "MONTHLY",
  submitLabel,
  secondarySubmitLabel,
  onSubmit,
}: ClientBillingSetupDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Configure client billing cycle, bill amount, due date, and reminder window.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <BillingSetupFormContent
            key={`${initialClient?.id ?? businessName}-${initialCycle}`}
            businessName={businessName}
            contactLabel={contactLabel}
            initialClient={initialClient}
            initialCycle={initialCycle}
            submitLabel={submitLabel}
            secondarySubmitLabel={secondarySubmitLabel}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
