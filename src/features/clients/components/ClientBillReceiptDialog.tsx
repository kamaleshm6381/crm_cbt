"use client";

import { Printer } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/formatters";
import type { StatusTone } from "@/types";
import type {
  BillPaymentStatus,
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import { formatInrAmount, PAYMENT_METHOD_LABELS } from "../utils/client.utils";

const STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export interface ClientBillReceiptDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly client: ClientRecord | null;
  readonly bill: ClientBillRecord | null;
  readonly payment?: ClientPaymentRecord | null;
  readonly billPayments?: readonly ClientPaymentRecord[];
}

export function ClientBillReceiptDialog({
  open,
  onOpenChange,
  client,
  bill,
  payment = null,
  billPayments = [],
}: ClientBillReceiptDialogProps) {
  if (!bill || !client) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle>
              {payment
                ? `Payment Receipt · ${payment.receiptNumber}`
                : `Bill Statement · ${bill.invoiceNumber}`}
            </DialogTitle>
            <StatusBadge tone={STATUS_TONE[bill.status]} size="sm" dot>
              {bill.status}
            </StatusBadge>
          </div>
          <DialogDescription className="sr-only">
            Printable client bill and payment receipt showing due date and balance.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 rounded-xl border border-border bg-surface-subtle/50 p-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
            <div>
              <p className="font-heading text-sm font-bold text-foreground">
                CODE BAZA CRM
              </p>
              <p className="mt-1 font-medium text-foreground">
                {client.businessName}
              </p>
              <p className="text-muted-foreground">
                {client.contactPerson} · {client.phone}
              </p>
            </div>
            <div className="space-y-0.5 text-right tabular-nums">
              <p className="font-mono font-semibold text-foreground">
                {bill.invoiceNumber}
              </p>
              {payment ? (
                <p className="font-mono text-muted-foreground">
                  Receipt: {payment.receiptNumber}
                </p>
              ) : null}
              <p className="text-muted-foreground">
                Plan: {bill.billingCycle === "YEARLY" ? "Yearly" : "Monthly"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Bill Date</p>
              <p className="font-medium text-foreground tabular-nums">
                {formatDate(bill.billDate, "MMM d, yyyy")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Due Date</p>
              <p className="font-semibold text-foreground tabular-nums">
                {formatDate(bill.dueDate, "MMM d, yyyy")}
              </p>
            </div>
            {payment ? (
              <div>
                <p className="text-muted-foreground">Next Cycle Due</p>
                <p className="font-semibold text-primary tabular-nums">
                  {formatDate(payment.nextDueDate, "MMM d, yyyy")}
                </p>
              </div>
            ) : null}
          </div>

          <div className="space-y-2 rounded-lg border border-border bg-card p-3">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Bill Amount</span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatInrAmount(bill.amountInr)}
              </span>
            </div>
            {payment ? (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  This Payment ({PAYMENT_METHOD_LABELS[payment.paymentMethod]} ·{" "}
                  {formatDate(payment.paymentDate, "MMM d, yyyy")})
                </span>
                <span className="font-semibold text-success tabular-nums">
                  {formatInrAmount(payment.paidAmountInr)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Paid</span>
              <span className="font-semibold text-success tabular-nums">
                {formatInrAmount(bill.paidAmountInr)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2 text-sm">
              <span className="font-semibold text-foreground">
                Remaining Balance
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatInrAmount(bill.balanceInr)}
              </span>
            </div>
          </div>

          {payment?.referenceNo ? (
            <p className="text-muted-foreground">
              Ref: <span className="font-mono text-foreground">{payment.referenceNo}</span>
            </p>
          ) : null}

          {billPayments.length > 0 ? (
            <div className="space-y-1.5 border-t border-border pt-3">
              <p className="font-semibold text-foreground">Payment History</p>
              <div className="space-y-1">
                {billPayments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span className="text-muted-foreground tabular-nums">
                      {item.receiptNumber} ·{" "}
                      {formatDate(item.paymentDate, "MMM d, yyyy")} ·{" "}
                      {PAYMENT_METHOD_LABELS[item.paymentMethod]}
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatInrAmount(item.paidAmountInr)} (Bal{" "}
                      {formatInrAmount(item.balanceAfterInr)})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            type="button"
            onClick={() => window.print()}
            className="gap-1.5"
          >
            <Printer className="size-3.5" />
            <span>Print Bill</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
