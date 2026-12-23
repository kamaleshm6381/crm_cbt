import {
  addMonths,
  addYears,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from "date-fns";
import { getNextRecordId } from "@/features/leads/utils/lead-helpers";
import { formatCurrency } from "@/lib/formatters";
import type {
  BillingCycle,
  BillPaymentStatus,
  ClientActivityLogRecord,
  ClientBillRecord,
  ClientContractRecord,
  ClientFinancialOverview,
  ClientInvoiceType,
  ClientNotificationItem,
  ClientNotificationUrgency,
  ClientPaymentMethod,
  ClientPaymentRecord,
  ClientRecord,
  ClientRenewalRecord,
  PaymentPlanType,
  PaymentScheduleStageRecord,
  RenewalAlertWindow,
  ScheduleStageDraftInput,
} from "../types/client.types";

export const PAYMENT_METHOD_LABELS: Record<ClientPaymentMethod, string> = {
  UPI: "UPI",
  BANK_TRANSFER: "Bank Transfer",
  CASH: "Cash",
  CARD: "Card",
  CHEQUE: "Cheque",
};

export const INVOICE_TYPE_LABELS: Record<ClientInvoiceType, string> = {
  INITIAL_QUOTATION: "Initial Quotation Invoice",
  ADVANCE: "Advance Payment Invoice",
  MONTHLY_INSTALLMENT: "Monthly Installment Invoice",
  MILESTONE: "Milestone Payment Invoice",
  FINAL: "Final Payment Invoice",
  RENEWAL: "Yearly Renewal Invoice",
  PAYMENT_RECEIPT: "Payment Receipt",
};

export const PAYMENT_PLAN_LABELS: Record<PaymentPlanType, string> = {
  IMMEDIATE_FULL: "Option A · Immediate Full Payment",
  MONTHLY_INSTALLMENT: "Option B · Monthly Installments",
  CUSTOM_SCHEDULE: "Option C · Custom Payment Schedule",
};

export function formatInrAmount(amount: number): string {
  return formatCurrency(Math.round(amount), "INR", "en-IN");
}

export function getDefaultReminderDays(cycle: BillingCycle): number {
  return cycle === "YEARLY" ? 30 : 7;
}

export function addMonthsIso(startDate: string, months: number): string {
  const parsed = parseISO(startDate);
  const base = isValid(parsed) ? parsed : new Date();
  return format(addMonths(base, months), "yyyy-MM-dd");
}

export function addYearsIso(startDate: string, years: number): string {
  const parsed = parseISO(startDate);
  const base = isValid(parsed) ? parsed : new Date();
  return format(addYears(base, years), "yyyy-MM-dd");
}

export function calculateNextDueDate(
  startDate: string,
  cycle: BillingCycle,
): string {
  return cycle === "YEARLY"
    ? addYearsIso(startDate, 1)
    : addMonthsIso(startDate, 1);
}

export function computeEffectiveBillStatus(
  bill: Pick<ClientBillRecord, "status" | "dueDate" | "paidAmountInr" | "amountInr">,
  todayStr: string,
): BillPaymentStatus {
  const balance = Math.max(0, bill.amountInr - bill.paidAmountInr);
  if (balance <= 0 || bill.status === "PAID") {
    return "PAID";
  }
  if (bill.dueDate < todayStr) {
    return "OVERDUE";
  }
  if (bill.paidAmountInr > 0) {
    return "PARTIAL";
  }
  return "PENDING";
}

export function normalizeBillRecord(bill: ClientBillRecord): ClientBillRecord {
  const rawPaid =
    typeof bill.paidAmountInr === "number" && Number.isFinite(bill.paidAmountInr)
      ? Math.max(0, bill.paidAmountInr)
      : bill.status === "PAID"
        ? bill.amountInr
        : 0;
  const paidAmountInr = Math.min(bill.amountInr, rawPaid);
  const balanceInr = Math.max(0, bill.amountInr - paidAmountInr);
  return {
    ...bill,
    contractId: bill.contractId || `CTR-${bill.clientId}`,
    invoiceType: bill.invoiceType || "INITIAL_QUOTATION",
    title: bill.title || `Invoice ${bill.invoiceNumber}`,
    serviceDescription: bill.serviceDescription || bill.notes || "CRM Service",
    paymentTerms: bill.paymentTerms || "Due on due date",
    quotationTotalInr: bill.quotationTotalInr || bill.amountInr,
    previouslyPaidInr: bill.previouslyPaidInr || 0,
    paidAmountInr,
    balanceInr,
  };
}

export function getNextClientId(clients: readonly ClientRecord[]): string {
  return getNextRecordId(clients, "CL-", 2001);
}

export function getNextContractId(
  contracts: readonly ClientContractRecord[],
): string {
  return getNextRecordId(contracts, "CTR-", 3001);
}

export function getNextStageId(
  stages: readonly PaymentScheduleStageRecord[],
): string {
  return getNextRecordId(stages, "STG-", 4001);
}

export function getNextBillId(bills: readonly ClientBillRecord[]): string {
  return getNextRecordId(bills, "BILL-", 6001);
}

export function getNextPaymentId(
  payments: readonly ClientPaymentRecord[],
): string {
  return getNextRecordId(payments, "PAY-", 7001);
}

export function getNextRenewalId(
  renewals: readonly ClientRenewalRecord[],
): string {
  return getNextRecordId(renewals, "REN-", 8001);
}

export function getNextActivityId(
  logs: readonly ClientActivityLogRecord[],
): string {
  return getNextRecordId(logs, "ACT-", 9001);
}

export function formatInvoiceNumber(
  bills: readonly ClientBillRecord[],
): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const bill of bills) {
    const match = /(\d+)$/.exec(bill.invoiceNumber);
    if (match) {
      const parsed = Number.parseInt(match[1] ?? "0", 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return `INV-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

export function formatQuotationNumber(
  contracts: readonly ClientContractRecord[],
): string {
  const year = new Date().getFullYear();
  let maxSeq = 100;
  for (const contract of contracts) {
    const match = /(\d+)$/.exec(contract.quotationNumber);
    if (match) {
      const parsed = Number.parseInt(match[1] ?? "0", 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return `QT-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

export function formatReceiptNumber(
  payments: readonly ClientPaymentRecord[],
): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const pay of payments) {
    const match = /(\d+)$/.exec(pay.receiptNumber);
    if (match) {
      const parsed = Number.parseInt(match[1] ?? "0", 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return `RCPT-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

/**
 * Generates integer-exact schedule stage drafts matching `totalAmountInr`.
 */
export function buildScheduleDrafts(params: {
  readonly planType: PaymentPlanType;
  readonly totalAmountInr: number;
  readonly startDate: string;
  readonly months: number;
}): readonly ScheduleStageDraftInput[] {
  const total = Math.max(0, Math.round(params.totalAmountInr));
  if (params.planType === "IMMEDIATE_FULL") {
    return [
      {
        title: "Immediate Full Quotation Payment",
        invoiceType: "INITIAL_QUOTATION",
        amountInr: total,
        dueDate: params.startDate,
        notes: "100% immediate full payment against approved quotation.",
      },
    ];
  }

  if (params.planType === "MONTHLY_INSTALLMENT") {
    const count = Math.max(1, Math.min(36, Math.round(params.months)));
    const baseAmount = Math.floor(total / count);
    const remainder = total - baseAmount * count;

    return Array.from({ length: count }, (_, idx) => {
      const isLast = idx === count - 1;
      const stageAmount = baseAmount + (isLast ? remainder : 0);
      return {
        title: `Month ${idx + 1} Installment (${idx + 1}/${count})`,
        invoiceType: isLast && count > 1 ? "FINAL" : "MONTHLY_INSTALLMENT",
        amountInr: stageAmount,
        dueDate: idx === 0 ? params.startDate : addMonthsIso(params.startDate, idx),
        notes: `Monthly installment ${idx + 1} of ${count}`,
      };
    });
  }

  // Option C default custom milestone preset (Advance 40%, Development 30%, Testing 15%, Final 15%)
  const advance = Math.round(total * 0.4);
  const dev = Math.round(total * 0.3);
  const testing = Math.round(total * 0.15);
  const finalAmt = Math.max(0, total - advance - dev - testing);

  const customStages: ScheduleStageDraftInput[] = [
    {
      title: "Advance Payment",
      invoiceType: "ADVANCE",
      amountInr: advance,
      dueDate: params.startDate,
      notes: "Project kickoff advance stage",
    },
    {
      title: "Development Payment",
      invoiceType: "MILESTONE",
      amountInr: dev,
      dueDate: addMonthsIso(params.startDate, 1),
      notes: "Core module development milestone",
    },
    {
      title: "Testing & UAT Payment",
      invoiceType: "MILESTONE",
      amountInr: testing,
      dueDate: addMonthsIso(params.startDate, 2),
      notes: "QA, UAT sign-off milestone",
    },
    {
      title: "Final Delivery Payment",
      invoiceType: "FINAL",
      amountInr: finalAmt,
      dueDate: addMonthsIso(params.startDate, 3),
      notes: "Production launch & handover",
    },
  ];

  return customStages.filter((stage) => stage.amountInr > 0);
}

export function validateStageDraftTotal(
  drafts: readonly ScheduleStageDraftInput[],
  expectedTotalInr: number,
): {
  readonly sumInr: number;
  readonly differenceInr: number;
  readonly isExact: boolean;
} {
  const sumInr = drafts.reduce((sum, s) => sum + Math.round(s.amountInr), 0);
  const target = Math.round(expectedTotalInr);
  const differenceInr = target - sumInr;
  return {
    sumInr,
    differenceInr,
    isExact: Math.abs(differenceInr) === 0,
  };
}

/**
 * Computes live financial overview for a single client from contracts, bills, payments & renewals.
 */
export function computeClientFinancialOverview(params: {
  readonly client: ClientRecord;
  readonly contracts: readonly ClientContractRecord[];
  readonly bills: readonly ClientBillRecord[];
  readonly payments: readonly ClientPaymentRecord[];
  readonly renewals: readonly ClientRenewalRecord[];
  readonly todayStr: string;
}): ClientFinancialOverview {
  const clientContracts = params.contracts.filter(
    (c) => c.clientId === params.client.id,
  );
  const activeContracts = clientContracts.filter((c) => c.status !== "HISTORICAL");
  const relevantContracts =
    activeContracts.length > 0 ? activeContracts : clientContracts;

  const totalQuotationAmountInr = relevantContracts.reduce(
    (s, c) => s + c.totalQuotationAmountInr,
    0,
  );
  const totalAuthorizedAdjustmentInr = relevantContracts.reduce(
    (s, c) => s + c.authorizedAdjustmentInr,
    0,
  );
  const effectiveContractTotalInr =
    totalQuotationAmountInr + totalAuthorizedAdjustmentInr;

  const clientBills = params.bills
    .filter((b) => b.clientId === params.client.id)
    .map((b) => ({
      ...b,
      status: computeEffectiveBillStatus(b, params.todayStr),
    }));

  const clientPayments = params.payments.filter(
    (p) => p.clientId === params.client.id,
  );

  // Use bills' paid totals when no historical duplication exists, or derive directly from payments
  const totalPaidFromPayments = clientPayments.reduce(
    (s, p) => s + p.paidAmountInr,
    0,
  );
  const totalPaidFromBills = clientBills.reduce(
    (s, b) => s + b.paidAmountInr,
    0,
  );
  const totalPaidInr = Math.max(totalPaidFromPayments, totalPaidFromBills);

  const nonHistoricalBills = clientBills.filter((b) => !b.isPreservedHistorical);
  const openBills = nonHistoricalBills
    .filter((b) => b.balanceInr > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const remainingBalanceInr = Math.max(
    0,
    effectiveContractTotalInr > 0
      ? effectiveContractTotalInr - totalPaidInr
      : openBills.reduce((s, b) => s + b.balanceInr, 0),
  );

  const overdueBills = openBills.filter((b) => b.dueDate < params.todayStr);
  const overdueAmountInr = overdueBills.reduce((s, b) => s + b.balanceInr, 0);

  const primaryContract =
    relevantContracts.find((c) => c.id === params.client.activeContractId) ??
    relevantContracts[0] ??
    null;

  const upcomingRenewal = params.renewals
    .filter(
      (r) =>
        r.clientId === params.client.id &&
        (r.status === "UPCOMING" || r.status === "DUE" || r.status === "OVERDUE"),
    )
    .sort((a, b) => a.renewalDueDate.localeCompare(b.renewalDueDate))[0];

  const nextBill = openBills[0] ?? null;

  return {
    totalQuotationAmountInr:
      totalQuotationAmountInr > 0
        ? totalQuotationAmountInr
        : params.client.billAmountInr,
    totalAuthorizedAdjustmentInr,
    effectiveContractTotalInr:
      effectiveContractTotalInr > 0
        ? effectiveContractTotalInr
        : params.client.billAmountInr,
    totalPaidInr,
    remainingBalanceInr,
    nextPaymentDueDate: nextBill?.dueDate ?? null,
    nextPaymentAmountInr: nextBill?.balanceInr ?? 0,
    overdueAmountInr,
    overdueCount: overdueBills.length,
    totalPaymentsCount: clientPayments.length,
    contractStartDate:
      primaryContract?.startDate ?? params.client.billingStartDate,
    contractEndDate:
      primaryContract?.endDate ?? params.client.contractEndDate,
    nextRenewalDate: params.client.autoRenewalEnabled
      ? upcomingRenewal?.renewalDueDate ??
        primaryContract?.nextRenewalDate ??
        params.client.nextRenewalDate
      : null,
  };
}

export function classifyRenewalAlertWindow(
  daysUntilDue: number,
): RenewalAlertWindow {
  if (daysUntilDue < 0) return "OVERDUE";
  if (daysUntilDue === 0) return "DUE_TODAY";
  if (daysUntilDue <= 7) return "7_DAYS";
  if (daysUntilDue <= 15) return "15_DAYS";
  if (daysUntilDue <= 30) return "30_DAYS";
  return "UPCOMING";
}

export function computeClientNotifications(params: {
  readonly clients: readonly ClientRecord[];
  readonly bills: readonly ClientBillRecord[];
  readonly renewals: readonly ClientRenewalRecord[];
  readonly todayStr: string;
  readonly acknowledgedIds: readonly string[];
}): readonly ClientNotificationItem[] {
  const acknowledgedSet = new Set(params.acknowledgedIds);
  const todayParsed = parseISO(params.todayStr);
  if (!isValid(todayParsed)) {
    return [];
  }

  const items: ClientNotificationItem[] = [];

  for (const client of params.clients) {
    if (client.status !== "ACTIVE") {
      continue;
    }

    // 1. Open bill / installment due notifications
    const openBills = params.bills
      .filter(
        (b) =>
          b.clientId === client.id &&
          !b.isPreservedHistorical &&
          b.balanceInr > 0,
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    for (const openBill of openBills.slice(0, 1)) {
      const dueParsed = parseISO(openBill.dueDate);
      if (!isValid(dueParsed)) continue;
      const daysUntilDue = differenceInCalendarDays(dueParsed, todayParsed);
      if (daysUntilDue <= Math.max(client.reminderDaysBefore, 30) || daysUntilDue < 0) {
        const urgency: ClientNotificationUrgency =
          daysUntilDue < 0
            ? "OVERDUE"
            : daysUntilDue === 0
              ? "DUE_TODAY"
              : "UPCOMING";
        const id = `CNOTIF-BILL-${client.id}-${openBill.id}`;
        items.push({
          id,
          kind: "PAYMENT_DUE",
          alertWindow: classifyRenewalAlertWindow(daysUntilDue),
          clientId: client.id,
          contractId: openBill.contractId,
          billId: openBill.id,
          businessName: client.businessName,
          contactPerson: client.contactPerson,
          phone: client.phone,
          billingCycle: openBill.billingCycle,
          amountInr: openBill.amountInr,
          balanceInr: openBill.balanceInr,
          dueDate: openBill.dueDate,
          daysUntilDue,
          urgency,
          title: `${openBill.title} (${openBill.invoiceNumber})`,
          acknowledged: acknowledgedSet.has(id),
        });
      }
    }

    // 2. Yearly Renewal Expiry Schedule Alerts: 30d, 15d, 7d, 0d, overdue
    if (client.autoRenewalEnabled) {
      const activeRenewal = params.renewals
        .filter(
          (r) =>
            r.clientId === client.id &&
            (r.status === "UPCOMING" ||
              r.status === "DUE" ||
              r.status === "OVERDUE"),
        )
        .sort((a, b) => a.renewalDueDate.localeCompare(b.renewalDueDate))[0];

      const renewalDue = activeRenewal?.renewalDueDate ?? client.nextRenewalDate;
      const parsedRenewal = parseISO(renewalDue);
      if (isValid(parsedRenewal)) {
        const daysUntilRenewal = differenceInCalendarDays(
          parsedRenewal,
          todayParsed,
        );
        if (daysUntilRenewal <= 30) {
          const urgency: ClientNotificationUrgency =
            daysUntilRenewal < 0
              ? "OVERDUE"
              : daysUntilRenewal === 0
                ? "DUE_TODAY"
                : "UPCOMING";
          const id = `CNOTIF-REN-${client.id}-${renewalDue}`;
          const amount =
            activeRenewal?.renewalAmountInr ?? client.yearlyRenewalAmountInr;
          items.push({
            id,
            kind: "RENEWAL_EXPIRY",
            alertWindow: classifyRenewalAlertWindow(daysUntilRenewal),
            clientId: client.id,
            contractId: activeRenewal?.contractId ?? client.activeContractId,
            renewalId: activeRenewal?.id,
            businessName: client.businessName,
            contactPerson: client.contactPerson,
            phone: client.phone,
            billingCycle: "YEARLY",
            amountInr: amount,
            balanceInr: amount,
            dueDate: renewalDue,
            daysUntilDue: daysUntilRenewal,
            urgency,
            title: `Yearly Renewal Cycle #${activeRenewal?.cycleNumber ?? 1}`,
            acknowledged: acknowledgedSet.has(id),
          });
        }
      }
    }
  }

  return items.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
}
