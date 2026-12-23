"use client";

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
  completeRenewalSchema,
  type CompleteRenewalFormValues,
} from "../schemas/client.schema";
import {
  CLIENT_PAYMENT_METHODS,
  type ClientRecord,
} from "../types/client.types";
import { addYearsIso, PAYMENT_METHOD_LABELS } from "../utils/client.utils";

const PAYMENT_STATUS_OPTS: readonly SelectOption[] = [
  { value: "PAID", label: "Paid Now (Issue Renewal Receipt)" },
  { value: "PENDING", label: "Pending (Issue Renewal Invoice)" },
];

const PAYMENT_METHOD_OPTIONS: readonly SelectOption[] =
  CLIENT_PAYMENT_METHODS.map((m) => ({
    value: m,
    label: PAYMENT_METHOD_LABELS[m],
  }));

export interface CompleteRenewalDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly client: ClientRecord | null;
  readonly onSubmit: (
    clientId: string,
    values: CompleteRenewalFormValues,
  ) => void;
}

function CompleteRenewalFormBody({
  client,
  onClose,
  onSubmit,
}: {
  readonly client: ClientRecord;
  readonly onClose: () => void;
  readonly onSubmit: (values: CompleteRenewalFormValues) => void;
}) {
  const todayStr = getLocalDateInputValue();
  const baseStart = client.nextRenewalDate || todayStr;
  const nextExpiry = addYearsIso(baseStart, 1);

  const form = useForm<CompleteRenewalFormValues>({
    resolver: zodResolver(completeRenewalSchema),
    defaultValues: {
      renewalAmountInr: String(
        client.yearlyRenewalAmountInr || client.billAmountInr || 45000,
      ),
      renewalStartDate: baseStart,
      newExpiryDate: nextExpiry,
      paymentStatus: "PAID",
      paymentMethod: "BANK_TRANSFER",
      referenceNo: "",
      notes: "",
    },
  });

  const watchedPayStatus = useWatch({
    control: form.control,
    name: "paymentStatus",
  });

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit(values);
    onClose();
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <p className="font-semibold text-foreground">{client.businessName}</p>
        <p className="text-muted-foreground">
          Completing renewal preserves all historical cycles & invoices and
          creates the next annual cycle.
        </p>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormInput
          control={form.control}
          name="renewalAmountInr"
          label="Renewal Amount (INR)"
          type="number"
          min={1}
          required
        />
        <FormSelect
          control={form.control}
          name="paymentStatus"
          label="Renewal Settlement"
          options={PAYMENT_STATUS_OPTS}
          required
        />
        <FormDatePicker
          control={form.control}
          name="renewalStartDate"
          label="New Cycle Start Date"
          required
        />
        <FormDatePicker
          control={form.control}
          name="newExpiryDate"
          label="New Expiry / Next Renewal Date"
          required
        />
      </div>

      {watchedPayStatus === "PAID" ? (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormSelect
            control={form.control}
            name="paymentMethod"
            label="Payment Method"
            options={PAYMENT_METHOD_OPTIONS}
          />
          <FormInput
            control={form.control}
            name="referenceNo"
            label="Transaction Reference"
            placeholder="Optional UTR / cheque #"
          />
        </div>
      ) : null}

      <FormTextarea
        control={form.control}
        name="notes"
        label="Renewal Notes"
        rows={2}
        maxLength={400}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Complete Renewal Cycle</Button>
      </DialogFooter>
    </form>
  );
}

export function CompleteRenewalDialog({
  open,
  onOpenChange,
  client,
  onSubmit,
}: CompleteRenewalDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Process Yearly Contract Renewal</DialogTitle>
          <DialogDescription className="sr-only">
            Renew yearly contract, update expiry date, and preserve prior
            renewal history.
          </DialogDescription>
        </DialogHeader>

        {open && client ? (
          <CompleteRenewalFormBody
            key={client.id}
            client={client}
            onClose={() => onOpenChange(false)}
            onSubmit={(values) => onSubmit(client.id, values)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
