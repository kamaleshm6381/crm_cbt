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
  editPaymentSchema,
  type EditPaymentFormValues,
} from "../schemas/client.schema";
import {
  CLIENT_PAYMENT_METHODS,
  type ClientPaymentRecord,
} from "../types/client.types";
import { formatInrAmount, PAYMENT_METHOD_LABELS } from "../utils/client.utils";

const PAYMENT_METHOD_OPTIONS: readonly SelectOption[] =
  CLIENT_PAYMENT_METHODS.map((m) => ({
    value: m,
    label: PAYMENT_METHOD_LABELS[m],
  }));

export interface EditPaymentDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly payment: ClientPaymentRecord | null;
  readonly onSubmit: (paymentId: string, values: EditPaymentFormValues) => void;
}

function EditPaymentForm({
  payment,
  onClose,
  onSubmit,
}: {
  readonly payment: ClientPaymentRecord;
  readonly onClose: () => void;
  readonly onSubmit: (values: EditPaymentFormValues) => void;
}) {
  const form = useForm<EditPaymentFormValues>({
    resolver: zodResolver(editPaymentSchema),
    defaultValues: {
      paymentDate: payment.paymentDate,
      paymentMethod: payment.paymentMethod,
      referenceNo: payment.referenceNo ?? "",
      description: payment.description,
      notes: payment.notes ?? "",
      editReason: "",
    },
  });

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit(values);
    onClose();
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <span className="font-mono font-semibold text-foreground">
          {payment.receiptNumber} · {payment.generatedInvoiceNumber}
        </span>
        <span className="font-semibold text-success tabular-nums">
          {formatInrAmount(payment.paidAmountInr)} (Immutable Amount)
        </span>
      </div>

      <FormInput
        control={form.control}
        name="description"
        label="Payment Description"
        required
      />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormDatePicker
          control={form.control}
          name="paymentDate"
          label="Payment Date"
          required
        />
        <FormSelect
          control={form.control}
          name="paymentMethod"
          label="Payment Method"
          options={PAYMENT_METHOD_OPTIONS}
          required
        />
        <FormInput
          control={form.control}
          name="referenceNo"
          label="Transaction / UTR Ref"
          className="sm:col-span-2"
        />
      </div>

      <FormTextarea
        control={form.control}
        name="notes"
        label="Notes"
        rows={2}
        maxLength={400}
      />

      <FormInput
        control={form.control}
        name="editReason"
        label="Audit Reason for Edit"
        placeholder="e.g. Updated UTR reference from bank statement"
        required
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Save Changes</Button>
      </DialogFooter>
    </form>
  );
}

export function EditPaymentDialog({
  open,
  onOpenChange,
  payment,
  onSubmit,
}: EditPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Payment Details</DialogTitle>
          <DialogDescription className="sr-only">
            Update transaction reference, method, date, or notes with an audit
            entry.
          </DialogDescription>
        </DialogHeader>

        {open && payment ? (
          <EditPaymentForm
            key={payment.id}
            payment={payment}
            onClose={() => onOpenChange(false)}
            onSubmit={(values) => onSubmit(payment.id, values)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
