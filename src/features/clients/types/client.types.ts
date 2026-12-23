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

export const PAYMENT_PLAN_TYPES = [
  "IMMEDIATE_FULL",
  "MONTHLY_INSTALLMENT",
  "CUSTOM_SCHEDULE",
] as const;

export type PaymentPlanType = (typeof PAYMENT_PLAN_TYPES)[number];

export const CLIENT_INVOICE_TYPES = [
  "INITIAL_QUOTATION",
  "ADVANCE",
  "MONTHLY_INSTALLMENT",
  "MILESTONE",
  "FINAL",
  "RENEWAL",
  "PAYMENT_RECEIPT",
] as const;

export type ClientInvoiceType = (typeof CLIENT_INVOICE_TYPES)[number];

export const CONTRACT_STATUSES = [
  "ACTIVE",
  "COMPLETED",
  "HISTORICAL",
] as const;

export type ClientContractStatus = (typeof CONTRACT_STATUSES)[number];

export const RENEWAL_CYCLE_STATUSES = [
  "UPCOMING",
  "DUE",
  "OVERDUE",
  "RENEWED",
  "SKIPPED",
] as const;

export type RenewalCycleStatus = (typeof RENEWAL_CYCLE_STATUSES)[number];

export type ClientActivityType =
  | "CLIENT_CONVERTED"
  | "CONTRACT_CREATED"
  | "QUOTATION_ADJUSTED"
  | "SCHEDULE_MODIFIED"
  | "PAYMENT_RECORDED"
  | "PAYMENT_EDITED"
  | "INVOICE_GENERATED"
  | "RENEWAL_COMPLETED"
  | "RENEWAL_TOGGLED"
  | "BILLING_UPDATED";

export type ClientNotificationUrgency = "OVERDUE" | "DUE_TODAY" | "UPCOMING";

export type RenewalAlertWindow =
  | "OVERDUE"
  | "DUE_TODAY"
  | "7_DAYS"
  | "15_DAYS"
  | "30_DAYS"
  | "UPCOMING";

export interface QuotationLineItem {
  readonly id: string;
  readonly description: string;
  readonly quantity: number;
  readonly unitPriceInr: number;
  readonly totalInr: number;
}

export interface ClientRecord {
  readonly id: string;
  readonly leadId: string;
  readonly businessName: string;
  readonly businessCategory: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly alternatePhone?: string;
  readonly email?: string;
  readonly district: string;
  readonly town: string;
  readonly area: string;
  readonly state?: string;
  readonly pincode?: string;
  readonly fullAddress?: string;
  readonly googleMapsUrl?: string;
  readonly websiteUrl?: string;
  readonly instagramUrl?: string;
  readonly source: string;
  readonly locationLabel: string;
  readonly requiredService: string;
  readonly priority: string;
  readonly assignedEmployeeId?: string;
  readonly activeContractId?: string;
  readonly billingCycle: BillingCycle;
  readonly billAmountInr: number;
  readonly billingStartDate: string;
  readonly contractEndDate: string;
  readonly nextDueDate: string;
  readonly nextRenewalDate: string;
  readonly autoRenewalEnabled: boolean;
  readonly yearlyRenewalAmountInr: number;
  readonly paymentStatus: BillPaymentStatus;
  readonly status: ClientAccountStatus;
  readonly reminderDaysBefore: number;
  readonly paymentTerms: string;
  readonly notes?: string;
  readonly convertedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ClientContractRecord {
  readonly id: string;
  readonly clientId: string;
  readonly leadId: string;
  readonly quotationNumber: string;
  readonly title: string;
  readonly serviceDetails: string;
  readonly lineItems: readonly QuotationLineItem[];
  readonly totalQuotationAmountInr: number;
  readonly authorizedAdjustmentInr: number;
  readonly adjustmentReason?: string;
  readonly paymentPlanType: PaymentPlanType;
  readonly installmentMonths?: number;
  readonly billingCycle: BillingCycle;
  readonly startDate: string;
  readonly endDate: string;
  readonly nextRenewalDate?: string;
  readonly autoRenewalEnabled: boolean;
  readonly yearlyRenewalAmountInr: number;
  readonly renewalCycleNumber: number;
  readonly paymentTerms: string;
  readonly status: ClientContractStatus;
  readonly notes?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PaymentScheduleStageRecord {
  readonly id: string;
  readonly contractId: string;
  readonly clientId: string;
  readonly sequence: number;
  readonly title: string;
  readonly invoiceType: ClientInvoiceType;
  readonly amountInr: number;
  readonly paidAmountInr: number;
  readonly balanceInr: number;
  readonly dueDate: string;
  readonly status: BillPaymentStatus;
  readonly notes?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ClientBillRecord {
  readonly id: string;
  readonly clientId: string;
  readonly contractId: string;
  readonly stageId?: string;
  readonly leadId: string;
  readonly invoiceNumber: string;
  readonly invoiceType: ClientInvoiceType;
  readonly title: string;
  readonly serviceDescription: string;
  readonly paymentTerms: string;
  readonly quotationTotalInr: number;
  readonly previouslyPaidInr: number;
  readonly billingCycle: BillingCycle;
  readonly amountInr: number;
  readonly paidAmountInr: number;
  readonly balanceInr: number;
  readonly billDate: string;
  readonly dueDate: string;
  readonly paidAt?: string;
  readonly status: BillPaymentStatus;
  readonly isPreservedHistorical?: boolean;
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
  readonly contractId: string;
  readonly stageId?: string;
  readonly billId: string;
  readonly leadId: string;
  readonly description: string;
  readonly billingCycle: BillingCycle;
  readonly billTotalInr: number;
  readonly paidAmountInr: number;
  readonly totalPaidAfterInr: number;
  readonly balanceAfterInr: number;
  readonly paymentDate: string;
  readonly dueDate: string;
  readonly nextDueDate: string;
  readonly paymentMethod: ClientPaymentMethod;
  readonly status: BillPaymentStatus;
  readonly referenceNo?: string;
  readonly notes?: string;
  readonly isEdited?: boolean;
  readonly editedAt?: string;
  readonly editReason?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ClientRenewalRecord {
  readonly id: string;
  readonly clientId: string;
  readonly contractId: string;
  readonly cycleNumber: number;
  readonly startDate: string;
  readonly expiryDate: string;
  readonly renewalDueDate: string;
  readonly renewalAmountInr: number;
  readonly billId?: string;
  readonly invoiceNumber?: string;
  readonly status: RenewalCycleStatus;
  readonly renewedAt?: string;
  readonly notes?: string;
  readonly createdAt: string;
}

export interface ClientActivityLogRecord {
  readonly id: string;
  readonly clientId: string;
  readonly contractId?: string;
  readonly type: ClientActivityType;
  readonly title: string;
  readonly summary: string;
  readonly actorName: string;
  readonly timestamp: string;
  readonly metadata?: string;
}

export interface ClientNotificationItem {
  readonly id: string;
  readonly kind: "PAYMENT_DUE" | "RENEWAL_EXPIRY";
  readonly alertWindow: RenewalAlertWindow;
  readonly clientId: string;
  readonly contractId?: string;
  readonly billId?: string;
  readonly renewalId?: string;
  readonly businessName: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly billingCycle: BillingCycle;
  readonly amountInr: number;
  readonly balanceInr: number;
  readonly dueDate: string;
  readonly daysUntilDue: number;
  readonly urgency: ClientNotificationUrgency;
  readonly title: string;
  readonly acknowledged: boolean;
}

export interface ClientFinancialOverview {
  readonly totalQuotationAmountInr: number;
  readonly totalAuthorizedAdjustmentInr: number;
  readonly effectiveContractTotalInr: number;
  readonly totalPaidInr: number;
  readonly remainingBalanceInr: number;
  readonly nextPaymentDueDate: string | null;
  readonly nextPaymentAmountInr: number;
  readonly overdueAmountInr: number;
  readonly overdueCount: number;
  readonly totalPaymentsCount: number;
  readonly contractStartDate: string;
  readonly contractEndDate: string;
  readonly nextRenewalDate: string | null;
}

export interface ScheduleStageDraftInput {
  readonly id?: string;
  readonly title: string;
  readonly invoiceType: ClientInvoiceType;
  readonly amountInr: number;
  readonly dueDate: string;
  readonly notes?: string;
}

export interface ClientWorkspaceStoreData {
  readonly version: number;
  readonly clients: readonly ClientRecord[];
  readonly contracts: readonly ClientContractRecord[];
  readonly stages: readonly PaymentScheduleStageRecord[];
  readonly bills: readonly ClientBillRecord[];
  readonly payments: readonly ClientPaymentRecord[];
  readonly renewals: readonly ClientRenewalRecord[];
  readonly activityLogs: readonly ClientActivityLogRecord[];
  readonly acknowledgedNotificationIds: readonly string[];
}
