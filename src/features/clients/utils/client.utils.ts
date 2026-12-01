import {
  addMonths,
  addYears,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from "date-fns";
import { leadManagementLeads } from "@/data/leads";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import {
  formatLeadLocation,
  getLocalDateInputValue,
  getNextRecordId,
} from "@/features/leads/utils/lead-helpers";
import { formatCurrency } from "@/lib/formatters";
import type {
  BillingCycle,
  BillPaymentStatus,
  ClientBillRecord,
  ClientNotificationItem,
  ClientNotificationUrgency,
  ClientPaymentMethod,
  ClientPaymentRecord,
  ClientRecord,
  ClientWorkspaceStoreData,
} from "../types/client.types";

export const PAYMENT_METHOD_LABELS: Record<ClientPaymentMethod, string> = {
  UPI: "UPI",
  BANK_TRANSFER: "Bank Transfer",
  CASH: "Cash",
  CARD: "Card",
  CHEQUE: "Cheque",
};

export function formatInrAmount(amount: number): string {
  return formatCurrency(Math.round(amount), "INR", "en-IN");
}

export function getDefaultReminderDays(cycle: BillingCycle): number {
  return cycle === "YEARLY" ? 30 : 7;
}

export function calculateNextDueDate(
  startDate: string,
  cycle: BillingCycle,
): string {
  const parsed = parseISO(startDate);
  if (!isValid(parsed)) {
    const today = new Date();
    const fallback =
      cycle === "YEARLY" ? addYears(today, 1) : addMonths(today, 1);
    return format(fallback, "yyyy-MM-dd");
  }
  const next =
    cycle === "YEARLY" ? addYears(parsed, 1) : addMonths(parsed, 1);
  return format(next, "yyyy-MM-dd");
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
    paidAmountInr,
    balanceInr,
  };
}

export function getNextClientId(clients: readonly ClientRecord[]): string {
  return getNextRecordId(clients, "CL-", 2001);
}

export function getNextBillId(bills: readonly ClientBillRecord[]): string {
  return getNextRecordId(bills, "BILL-", 6001);
}

export function getNextPaymentId(
  payments: readonly ClientPaymentRecord[],
): string {
  return getNextRecordId(payments, "PAY-", 7001);
}

export function formatInvoiceNumber(bills: readonly ClientBillRecord[]): string {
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

export function buildDefaultClientFromLead(
  lead: LeadRecord,
  existingClients: readonly ClientRecord[],
): ClientRecord {
  const today = getLocalDateInputValue();
  const nowIso = new Date().toISOString();
  const cycle: BillingCycle = "MONTHLY";

  return {
    id: getNextClientId(existingClients),
    leadId: lead.id,
    businessName: lead.businessName,
    businessCategory: lead.businessCategory,
    contactPerson: lead.contactPerson || "Owner / Manager",
    phone: lead.phone,
    locationLabel: formatLeadLocation(lead),
    requiredService: lead.requiredService,
    assignedEmployeeId: lead.assignedEmployeeId,
    billingCycle: cycle,
    billAmountInr: 15000,
    billingStartDate: today,
    nextDueDate: calculateNextDueDate(today, cycle),
    paymentStatus: "PENDING",
    status: "ACTIVE",
    reminderDaysBefore: getDefaultReminderDays(cycle),
    notes: lead.description,
    convertedAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function getInitialClientWorkspaceData(): ClientWorkspaceStoreData {
  const convertedLeads = leadManagementLeads.filter(
    (lead) => lead.status === "CONVERTED",
  );

  const clients: ClientRecord[] = convertedLeads.map((lead, index) => {
    const startDate = "2025-12-06";
    const cycle: BillingCycle = "YEARLY";
    const nextDueDate = calculateNextDueDate(startDate, cycle);

    return {
      id: `CL-${2001 + index}`,
      leadId: lead.id,
      businessName: lead.businessName,
      businessCategory: lead.businessCategory,
      contactPerson: lead.contactPerson || "Owner / Manager",
      phone: lead.phone,
      locationLabel: formatLeadLocation(lead),
      requiredService: lead.requiredService,
      assignedEmployeeId: lead.assignedEmployeeId,
      billingCycle: cycle,
      billAmountInr: 410000,
      billingStartDate: startDate,
      nextDueDate,
      paymentStatus: "PENDING",
      status: "ACTIVE",
      reminderDaysBefore: 30,
      notes: lead.description,
      convertedAt: lead.updatedAt,
      createdAt: lead.updatedAt,
      updatedAt: lead.updatedAt,
    };
  });

  const bills: ClientBillRecord[] = clients.map((client, index) => ({
    id: `BILL-${6001 + index}`,
    clientId: client.id,
    leadId: client.leadId,
    invoiceNumber: `INV-2026-${String(index + 1).padStart(3, "0")}`,
    billingCycle: client.billingCycle,
    amountInr: client.billAmountInr,
    paidAmountInr: 0,
    balanceInr: client.billAmountInr,
    billDate: client.billingStartDate,
    dueDate: client.nextDueDate,
    status: client.paymentStatus,
    notes: "Initial annual enterprise agreement billing.",
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
  }));

  return {
    clients,
    bills,
    payments: [],
    acknowledgedNotificationIds: [],
  };
}

export function computeClientNotifications(
  clients: readonly ClientRecord[],
  bills: readonly ClientBillRecord[],
  todayStr: string,
  acknowledgedIds: readonly string[],
): readonly ClientNotificationItem[] {
  const acknowledgedSet = new Set(acknowledgedIds);
  const todayParsed = parseISO(todayStr);
  const items: ClientNotificationItem[] = [];

  for (const client of clients) {
    if (client.status !== "ACTIVE") {
      continue;
    }

    const openBill = bills.find(
      (b) => b.clientId === client.id && b.balanceInr > 0,
    );
    const targetDueDate = openBill?.dueDate ?? client.nextDueDate;
    const dueParsed = parseISO(targetDueDate);
    if (!isValid(dueParsed) || !isValid(todayParsed)) {
      continue;
    }

    const daysUntilDue = differenceInCalendarDays(dueParsed, todayParsed);
    const isDueSoon = daysUntilDue <= client.reminderDaysBefore;
    const hasOpenBill = Boolean(openBill);

    if (!isDueSoon && !hasOpenBill) {
      continue;
    }

    const urgency: ClientNotificationUrgency =
      daysUntilDue < 0
        ? "OVERDUE"
        : daysUntilDue === 0
          ? "DUE_TODAY"
          : "UPCOMING";

    const id = `CNOTIF-${client.id}-${targetDueDate}`;

    items.push({
      id,
      clientId: client.id,
      billId: openBill?.id,
      businessName: client.businessName,
      contactPerson: client.contactPerson,
      phone: client.phone,
      billingCycle: openBill?.billingCycle ?? client.billingCycle,
      amountInr: openBill?.amountInr ?? client.billAmountInr,
      balanceInr: openBill?.balanceInr ?? client.billAmountInr,
      dueDate: targetDueDate,
      daysUntilDue,
      urgency,
      acknowledged: acknowledgedSet.has(id),
    });
  }

  return items.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
}
