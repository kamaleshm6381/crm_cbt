export const CLIENT_BILLING_CYCLES = ["MONTHLY", "YEARLY"] as const;

export type BillingCycle = (typeof CLIENT_BILLING_CYCLES)[number];

export const CLIENT_BILL_STATUSES = [
  "PAID",
  "PARTIAL",
  "PENDING",
  "OVERDUE",
] as const;

export type BillPaymentStatus = (typeof CLIENT_BILL_STATUSES)[number];

export const CLIENT_PAYMENT_METHODS = [
  "UPI",
  "BANK_TRANSFER",
  "CASH",
  "CARD",
  "CHEQUE",
] as const;

export type ClientPaymentMethod = (typeof CLIENT_PAYMENT_METHODS)[number];

export const CLIENT_ACCOUNT_STATUSES = ["ACTIVE", "PAUSED"] as const;

export type ClientAccountStatus = (typeof CLIENT_ACCOUNT_STATUSES)[number];

export type ClientNotificationUrgency = "OVERDUE" | "DUE_TODAY" | "UPCOMING";

export interface ClientRecord {
  readonly id: string;
  readonly leadId: string;
  readonly businessName: string;
  readonly businessCategory: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly locationLabel: string;
  readonly requiredService: string;
  readonly assignedEmployeeId?: string;
  readonly billingCycle: BillingCycle;
  readonly billAmountInr: number;
  readonly billingStartDate: string;
  readonly nextDueDate: string;
  readonly paymentStatus: BillPaymentStatus;
  readonly status: ClientAccountStatus;
  readonly reminderDaysBefore: number;
  readonly notes?: string;
  readonly convertedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ClientBillRecord {
  readonly id: string;
  readonly clientId: string;
  readonly leadId: string;
  readonly invoiceNumber: string;
  readonly billingCycle: BillingCycle;
  readonly amountInr: number;
  readonly paidAmountInr: number;
  readonly balanceInr: number;
  readonly billDate: string;
  readonly dueDate: string;
  readonly paidAt?: string;
  readonly status: BillPaymentStatus;
  readonly sourcePaymentId?: string;
  readonly notes?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ClientPaymentRecord {
  readonly id: string;
  readonly receiptNumber: string;
  readonly generatedBillId: string;
  readonly generatedInvoiceNumber: string;
  readonly clientId: string;
  readonly billId: string;
  readonly leadId: string;
  readonly billingCycle: BillingCycle;
  readonly billTotalInr: number;
  readonly paidAmountInr: number;
  readonly totalPaidAfterInr: number;
  readonly balanceAfterInr: number;
  readonly paymentDate: string;
  readonly dueDate: string;
  readonly nextDueDate: string;
  readonly paymentMethod: ClientPaymentMethod;
  readonly referenceNo?: string;
  readonly notes?: string;
  readonly createdAt: string;
}

export interface ClientNotificationItem {
  readonly id: string;
  readonly clientId: string;
  readonly billId?: string;
  readonly businessName: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly billingCycle: BillingCycle;
  readonly amountInr: number;
  readonly balanceInr: number;
  readonly dueDate: string;
  readonly daysUntilDue: number;
  readonly urgency: ClientNotificationUrgency;
  readonly acknowledged: boolean;
}

export interface ClientWorkspaceStoreData {
  readonly clients: readonly ClientRecord[];
  readonly bills: readonly ClientBillRecord[];
  readonly payments: readonly ClientPaymentRecord[];
  readonly acknowledgedNotificationIds: readonly string[];
}
