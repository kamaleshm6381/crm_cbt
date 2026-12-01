"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { getLocalDateInputValue } from "@/features/leads/utils/lead-helpers";
import { CLIENTS_WORKSPACE_KEY } from "@/lib/workspace-keys";
import { notifyCrm } from "@/stores/notification-store";
import type {
  ClientBillingSetupFormValues,
  RecordPaymentFormValues,
} from "../schemas/client.schema";
import type {
  BillPaymentStatus,
  ClientBillRecord,
  ClientNotificationItem,
  ClientPaymentRecord,
  ClientRecord,
  ClientWorkspaceStoreData,
} from "../types/client.types";
import {
  buildDefaultClientFromLead,
  calculateNextDueDate,
  computeClientNotifications,
  computeEffectiveBillStatus,
  formatInrAmount,
  formatInvoiceNumber,
  formatReceiptNumber,
  getInitialClientWorkspaceData,
  getNextBillId,
  getNextClientId,
  getNextPaymentId,
  normalizeBillRecord,
} from "../utils/client.utils";

export const CLIENTS_LOCAL_STORAGE_KEY = "code_baza_crm_clients_workspace_v1";

const emptySubscribe = () => () => {};

function normalizeClientStore(value: unknown): ClientWorkspaceStoreData | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const candidate = value as Partial<ClientWorkspaceStoreData>;
  if (!Array.isArray(candidate.clients) || !Array.isArray(candidate.bills)) {
    return null;
  }
  return {
    clients: candidate.clients,
    bills: candidate.bills.map(normalizeBillRecord),
    payments: Array.isArray(candidate.payments) ? candidate.payments : [],
    acknowledgedNotificationIds: Array.isArray(
      candidate.acknowledgedNotificationIds,
    )
      ? candidate.acknowledgedNotificationIds
      : [],
  };
}

function readStoredClientsData(): ClientWorkspaceStoreData | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(CLIENTS_LOCAL_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return normalizeClientStore(parsed);
  } catch {
    return null;
  }
}

function writeStoredClientsData(data: ClientWorkspaceStoreData): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      CLIENTS_LOCAL_STORAGE_KEY,
      JSON.stringify(data),
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function deriveClientFinancialSummary(
  client: ClientRecord,
  bills: readonly ClientBillRecord[],
  todayStr: string,
): {
  readonly paymentStatus: BillPaymentStatus;
  readonly nextDueDate: string;
} {
  const clientBills = bills.filter((b) => b.clientId === client.id);
  const openBills = clientBills
    .filter((b) => b.balanceInr > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  if (openBills.length > 0) {
    const primaryOpen = openBills[0]!;
    return {
      paymentStatus: computeEffectiveBillStatus(primaryOpen, todayStr),
      nextDueDate: primaryOpen.dueDate,
    };
  }

  return {
    paymentStatus: "PAID",
    nextDueDate: client.nextDueDate,
  };
}

export function useClientsManagement() {
  const queryClient = useQueryClient();

  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () => getLocalDateInputValue(),
    () => "2026-12-01",
  );

  const { data = getInitialClientWorkspaceData(), isLoading } =
    useQuery<ClientWorkspaceStoreData>({
      queryKey: CLIENTS_WORKSPACE_KEY,
      queryFn: async () =>
        readStoredClientsData() ?? getInitialClientWorkspaceData(),
      initialData: getInitialClientWorkspaceData,
      staleTime: Infinity,
    });

  useEffect(() => {
    const stored = readStoredClientsData();
    if (!stored) {
      return;
    }
    const current = queryClient.getQueryData<ClientWorkspaceStoreData>(
      CLIENTS_WORKSPACE_KEY,
    );
    if (!current || JSON.stringify(current) !== JSON.stringify(stored)) {
      queryClient.setQueryData(CLIENTS_WORKSPACE_KEY, stored);
    }
  }, [queryClient]);

  const updateStore = useCallback(
    (
      updater: (prev: ClientWorkspaceStoreData) => ClientWorkspaceStoreData,
    ) => {
      queryClient.setQueryData<ClientWorkspaceStoreData>(
        CLIENTS_WORKSPACE_KEY,
        (current) => {
          const base =
            current ??
            readStoredClientsData() ??
            getInitialClientWorkspaceData();
          const next = updater(base);
          writeStoredClientsData(next);
          return next;
        },
      );
    },
    [queryClient],
  );

  const effectiveBills = useMemo(
    () =>
      data.bills.map((raw) => {
        const bill = normalizeBillRecord(raw);
        return {
          ...bill,
          status: computeEffectiveBillStatus(bill, todayStr),
        };
      }),
    [data.bills, todayStr],
  );

  const effectiveClients = useMemo(
    () =>
      data.clients.map((client) => {
        const summary = deriveClientFinancialSummary(
          client,
          effectiveBills,
          todayStr,
        );
        return {
          ...client,
          paymentStatus: summary.paymentStatus,
          nextDueDate: summary.nextDueDate,
        };
      }),
    [data.clients, effectiveBills, todayStr],
  );

  const notifications = useMemo(
    () =>
      computeClientNotifications(
        effectiveClients,
        effectiveBills,
        todayStr,
        data.acknowledgedNotificationIds,
      ),
    [
      data.acknowledgedNotificationIds,
      effectiveBills,
      effectiveClients,
      todayStr,
    ],
  );

  const ensureClientForConvertedLead = useCallback(
    (lead: LeadRecord) => {
      updateStore((prev) => {
        if (prev.clients.some((c) => c.leadId === lead.id)) {
          return prev;
        }
        const nextClient = buildDefaultClientFromLead(lead, prev.clients);
        const nextBill: ClientBillRecord = {
          id: getNextBillId(prev.bills),
          clientId: nextClient.id,
          leadId: lead.id,
          invoiceNumber: formatInvoiceNumber(prev.bills),
          billingCycle: nextClient.billingCycle,
          amountInr: nextClient.billAmountInr,
          paidAmountInr: 0,
          balanceInr: nextClient.billAmountInr,
          billDate: nextClient.billingStartDate,
          dueDate: nextClient.nextDueDate,
          status: nextClient.paymentStatus,
          notes: nextClient.notes,
          createdAt: nextClient.createdAt,
          updatedAt: nextClient.updatedAt,
        };
        return {
          ...prev,
          clients: [nextClient, ...prev.clients],
          bills: [nextBill, ...prev.bills],
        };
      });
    },
    [updateStore],
  );

  const saveClientBillingFromLead = useCallback(
    (lead: LeadRecord, values: ClientBillingSetupFormValues) => {
      const nowIso = new Date().toISOString();
      const amount = Math.round(Number(values.billAmountInr));
      const reminderDays = Number.parseInt(values.reminderDaysBefore, 10) || 0;
      const isInitialPaid = values.paymentStatus === "PAID";

      updateStore((prev) => {
        const existingClient = prev.clients.find((c) => c.leadId === lead.id);
        const clientId = existingClient?.id ?? getNextClientId(prev.clients);

        const nextClient: ClientRecord = existingClient
          ? {
              ...existingClient,
              billingCycle: values.billingCycle,
              billAmountInr: amount,
              billingStartDate: values.billingStartDate,
              nextDueDate: isInitialPaid
                ? calculateNextDueDate(values.nextDueDate, values.billingCycle)
                : values.nextDueDate,
              paymentStatus: values.paymentStatus,
              reminderDaysBefore: reminderDays,
              notes: values.notes || existingClient.notes,
              updatedAt: nowIso,
            }
          : {
              ...buildDefaultClientFromLead(lead, prev.clients),
              id: clientId,
              billingCycle: values.billingCycle,
              billAmountInr: amount,
              billingStartDate: values.billingStartDate,
              nextDueDate: isInitialPaid
                ? calculateNextDueDate(values.nextDueDate, values.billingCycle)
                : values.nextDueDate,
              paymentStatus: values.paymentStatus,
              reminderDaysBefore: reminderDays,
              notes: values.notes || lead.description,
              convertedAt: nowIso,
              createdAt: nowIso,
              updatedAt: nowIso,
            };

        const nextClients = existingClient
          ? prev.clients.map((c) => (c.id === clientId ? nextClient : c))
          : [nextClient, ...prev.clients];

        const existingBill = prev.bills.find((b) => b.clientId === clientId);
        const targetBillId = existingBill?.id ?? getNextBillId(prev.bills);
        const targetInvoiceNo =
          existingBill?.invoiceNumber ?? formatInvoiceNumber(prev.bills);

        const primaryBill: ClientBillRecord = {
          id: targetBillId,
          clientId,
          leadId: lead.id,
          invoiceNumber: targetInvoiceNo,
          billingCycle: values.billingCycle,
          amountInr: amount,
          paidAmountInr: isInitialPaid ? amount : 0,
          balanceInr: isInitialPaid ? 0 : amount,
          billDate: values.billingStartDate,
          dueDate: values.nextDueDate,
          paidAt: isInitialPaid ? nowIso : undefined,
          status: isInitialPaid ? "PAID" : values.paymentStatus,
          notes: values.notes || existingBill?.notes || undefined,
          createdAt: existingBill?.createdAt ?? nowIso,
          updatedAt: nowIso,
        };

        let nextBills = existingBill
          ? prev.bills.map((b) => (b.id === targetBillId ? primaryBill : b))
          : [primaryBill, ...prev.bills];

        let nextPayments = [...prev.payments];

        if (isInitialPaid && !existingBill) {
          const paymentId = getNextPaymentId(nextPayments);
          const nextCycleDue = calculateNextDueDate(
            values.nextDueDate,
            values.billingCycle,
          );
          const nextCycleBill: ClientBillRecord = {
            id: getNextBillId(nextBills),
            clientId,
            leadId: lead.id,
            invoiceNumber: formatInvoiceNumber(nextBills),
            billingCycle: values.billingCycle,
            amountInr: amount,
            paidAmountInr: 0,
            balanceInr: amount,
            billDate: values.billingStartDate,
            dueDate: nextCycleDue,
            status: "PENDING",
            sourcePaymentId: paymentId,
            notes: `Auto-generated next ${values.billingCycle === "YEARLY" ? "yearly" : "monthly"} bill.`,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          nextBills = [nextCycleBill, ...nextBills];
          nextPayments = [
            {
              id: paymentId,
              receiptNumber: formatReceiptNumber(nextPayments),
              generatedBillId: nextCycleBill.id,
              generatedInvoiceNumber: nextCycleBill.invoiceNumber,
              clientId,
              billId: primaryBill.id,
              leadId: lead.id,
              billingCycle: values.billingCycle,
              billTotalInr: amount,
              paidAmountInr: amount,
              totalPaidAfterInr: amount,
              balanceAfterInr: 0,
              paymentDate: values.billingStartDate,
              dueDate: values.nextDueDate,
              nextDueDate: nextCycleDue,
              paymentMethod: "UPI",
              notes: values.notes || "Initial billing payment recorded.",
              createdAt: nowIso,
            },
            ...nextPayments,
          ];
        }

        return {
          ...prev,
          clients: nextClients,
          bills: nextBills,
          payments: nextPayments,
        };
      });

      notifyCrm({
        title: `Client Added · ${lead.businessName}`,
        message: `${values.billingCycle === "YEARLY" ? "Yearly" : "Monthly"} plan (${formatInrAmount(amount)}) · Due ${values.nextDueDate}.`,
        tone: "success",
        category: "client_billing",
        actionLabel: "Open Client Management",
        actionHref: "/admin/clients",
      });
    },
    [updateStore],
  );

  const updateClientBilling = useCallback(
    (clientId: string, values: ClientBillingSetupFormValues) => {
      const nowIso = new Date().toISOString();
      const amount = Math.round(Number(values.billAmountInr));
      const reminderDays = Number.parseInt(values.reminderDaysBefore, 10) || 0;

      updateStore((prev) => ({
        ...prev,
        clients: prev.clients.map((client) =>
          client.id === clientId
            ? {
                ...client,
                billingCycle: values.billingCycle,
                billAmountInr: amount,
                billingStartDate: values.billingStartDate,
                nextDueDate: values.nextDueDate,
                paymentStatus: values.paymentStatus,
                reminderDaysBefore: reminderDays,
                notes: values.notes || undefined,
                updatedAt: nowIso,
              }
            : client,
        ),
      }));

      notifyCrm({
        title: "Client Billing Updated",
        message: `${values.billingCycle === "YEARLY" ? "Yearly" : "Monthly"} plan updated to ${formatInrAmount(amount)}.`,
        tone: "info",
        category: "client_billing",
      });
    },
    [updateStore],
  );

  const createBill = useCallback(
    (clientId: string, values: ClientBillingSetupFormValues) => {
      const nowIso = new Date().toISOString();
      const amount = Math.round(Number(values.billAmountInr));
      const isPaid = values.paymentStatus === "PAID";

      updateStore((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        if (!client) {
          return prev;
        }
        const newBill: ClientBillRecord = {
          id: getNextBillId(prev.bills),
          clientId,
          leadId: client.leadId,
          invoiceNumber: formatInvoiceNumber(prev.bills),
          billingCycle: values.billingCycle,
          amountInr: amount,
          paidAmountInr: isPaid ? amount : 0,
          balanceInr: isPaid ? 0 : amount,
          billDate: values.billingStartDate,
          dueDate: values.nextDueDate,
          paidAt: isPaid ? nowIso : undefined,
          status: isPaid ? "PAID" : values.paymentStatus,
          notes: values.notes || undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        let nextPayments = [...prev.payments];
        if (isPaid) {
          nextPayments = [
            {
              id: getNextPaymentId(nextPayments),
              receiptNumber: formatReceiptNumber(nextPayments),
              generatedBillId: newBill.id,
              generatedInvoiceNumber: newBill.invoiceNumber,
              clientId,
              billId: newBill.id,
              leadId: client.leadId,
              billingCycle: values.billingCycle,
              billTotalInr: amount,
              paidAmountInr: amount,
              totalPaidAfterInr: amount,
              balanceAfterInr: 0,
              paymentDate: values.billingStartDate,
              dueDate: values.nextDueDate,
              nextDueDate: calculateNextDueDate(
                values.nextDueDate,
                values.billingCycle,
              ),
              paymentMethod: "BANK_TRANSFER",
              notes: values.notes || "Paid on bill creation.",
              createdAt: nowIso,
            },
            ...nextPayments,
          ];
        }

        return {
          ...prev,
          bills: [newBill, ...prev.bills],
          payments: nextPayments,
          clients: prev.clients.map((c) =>
            c.id === clientId
              ? {
                  ...c,
                  billingCycle: values.billingCycle,
                  billAmountInr: amount,
                  nextDueDate: values.nextDueDate,
                  paymentStatus: values.paymentStatus,
                  updatedAt: nowIso,
                }
              : c,
          ),
        };
      });

      notifyCrm({
        title: "Bill Created",
        message: `${values.billingCycle === "YEARLY" ? "Yearly" : "Monthly"} bill of ${formatInrAmount(amount)} due ${values.nextDueDate}.`,
        tone: "success",
        category: "client_billing",
        actionLabel: "View Billing",
        actionHref: "/admin/clients/billing",
      });
    },
    [updateStore],
  );

  const recordPayment = useCallback(
    (
      clientId: string,
      values: RecordPaymentFormValues,
    ): ClientPaymentRecord | null => {
      const nowIso = new Date().toISOString();
      const rawAmount = Math.round(Number(values.paidAmountInr));
      let createdPayment: ClientPaymentRecord | null = null;
      let clientName = "";

      updateStore((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        const rawBill = prev.bills.find(
          (b) => b.id === values.billId && b.clientId === clientId,
        );
        if (!client || !rawBill) {
          return prev;
        }
        clientName = client.businessName;
        const targetBill = normalizeBillRecord(rawBill);
        const appliedAmount = Math.min(
          targetBill.balanceInr > 0 ? targetBill.balanceInr : rawAmount,
          rawAmount,
        );
        if (appliedAmount <= 0) {
          return prev;
        }

        const totalPaidAfterInr = Math.min(
          targetBill.amountInr,
          targetBill.paidAmountInr + appliedAmount,
        );
        const balanceAfterInr = Math.max(
          0,
          targetBill.amountInr - totalPaidAfterInr,
        );
        const isFullyPaid = balanceAfterInr === 0;
        const paymentId = getNextPaymentId(prev.payments);
        const receiptNumber = formatReceiptNumber(prev.payments);
        const nextCycleDueDate = calculateNextDueDate(
          targetBill.dueDate,
          targetBill.billingCycle,
        );

        const updatedBill: ClientBillRecord = {
          ...targetBill,
          paidAmountInr: totalPaidAfterInr,
          balanceInr: balanceAfterInr,
          dueDate: isFullyPaid ? targetBill.dueDate : values.dueDate,
          paidAt: isFullyPaid ? nowIso : targetBill.paidAt,
          status: isFullyPaid ? "PAID" : "PARTIAL",
          updatedAt: nowIso,
        };

        let nextBills = prev.bills.map((b) =>
          b.id === updatedBill.id ? updatedBill : b,
        );

        let generatedBillId = updatedBill.id;
        let generatedInvoiceNumber = updatedBill.invoiceNumber;
        let paymentNextDueDate = values.dueDate;

        // When a bill is paid in full, automatically generate the next cycle's bill with due date & balance
        if (isFullyPaid) {
          const nextCycleBill: ClientBillRecord = {
            id: getNextBillId(nextBills),
            clientId: client.id,
            leadId: client.leadId,
            invoiceNumber: formatInvoiceNumber(nextBills),
            billingCycle: client.billingCycle,
            amountInr: client.billAmountInr,
            paidAmountInr: 0,
            balanceInr: client.billAmountInr,
            billDate: values.paymentDate,
            dueDate: nextCycleDueDate,
            status: "PENDING",
            sourcePaymentId: paymentId,
            notes: `Auto-generated after payment ${receiptNumber}.`,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          nextBills = [nextCycleBill, ...nextBills];
          generatedBillId = nextCycleBill.id;
          generatedInvoiceNumber = nextCycleBill.invoiceNumber;
          paymentNextDueDate = nextCycleDueDate;
        }

        const newPayment: ClientPaymentRecord = {
          id: paymentId,
          receiptNumber,
          generatedBillId,
          generatedInvoiceNumber,
          clientId: client.id,
          billId: updatedBill.id,
          leadId: client.leadId,
          billingCycle: updatedBill.billingCycle,
          billTotalInr: updatedBill.amountInr,
          paidAmountInr: appliedAmount,
          totalPaidAfterInr,
          balanceAfterInr,
          paymentDate: values.paymentDate,
          dueDate: updatedBill.dueDate,
          nextDueDate: paymentNextDueDate,
          paymentMethod: values.paymentMethod,
          referenceNo: values.referenceNo || undefined,
          notes: values.notes || undefined,
          createdAt: nowIso,
        };
        createdPayment = newPayment;

        return {
          ...prev,
          bills: nextBills,
          payments: [newPayment, ...prev.payments],
          clients: prev.clients.map((c) =>
            c.id === client.id
              ? {
                  ...c,
                  paymentStatus: isFullyPaid ? "PENDING" : "PARTIAL",
                  nextDueDate: paymentNextDueDate,
                  updatedAt: nowIso,
                }
              : c,
          ),
        };
      });

      if (createdPayment) {
        const pay: ClientPaymentRecord = createdPayment;
        notifyCrm({
          title: `Payment Recorded · ${clientName}`,
          message:
            pay.balanceAfterInr > 0
              ? `Paid ${formatInrAmount(pay.paidAmountInr)} · Balance ${formatInrAmount(pay.balanceAfterInr)} due ${pay.dueDate}.`
              : `Paid ${formatInrAmount(pay.paidAmountInr)} in full · Next bill ${pay.generatedInvoiceNumber} due ${pay.nextDueDate}.`,
          tone: "success",
          category: "client_billing",
          actionLabel: "View Billing",
          actionHref: "/admin/clients/billing",
        });
      }

      return createdPayment;
    },
    [updateStore],
  );

  const markBillPaid = useCallback(
    (billId: string) => {
      const targetBill = effectiveBills.find((b) => b.id === billId);
      if (!targetBill || targetBill.balanceInr <= 0) {
        return;
      }
      recordPayment(targetBill.clientId, {
        billId: targetBill.id,
        paidAmountInr: String(targetBill.balanceInr),
        paymentDate: todayStr,
        dueDate: targetBill.dueDate,
        paymentMethod: "UPI",
        referenceNo: "",
        notes: "Marked paid in full.",
      });
    },
    [effectiveBills, recordPayment, todayStr],
  );

  const acknowledgeNotification = useCallback(
    (notificationId: string) => {
      updateStore((prev) =>
        prev.acknowledgedNotificationIds.includes(notificationId)
          ? prev
          : {
              ...prev,
              acknowledgedNotificationIds: [
                ...prev.acknowledgedNotificationIds,
                notificationId,
              ],
            },
      );
    },
    [updateStore],
  );

  const sendReminderToBell = useCallback((item: ClientNotificationItem) => {
    const cycleLabel = item.billingCycle === "YEARLY" ? "Yearly" : "Monthly";
    notifyCrm({
      title: `${cycleLabel} Billing Reminder · ${item.businessName}`,
      message: `Balance ${formatInrAmount(item.balanceInr)} due on ${item.dueDate}.`,
      tone: item.urgency === "OVERDUE" ? "warning" : "info",
      category: "client_billing",
      actionLabel: "View Alerts",
      actionHref: "/admin/clients/notifications",
    });
  }, []);

  return {
    clients: effectiveClients,
    bills: effectiveBills,
    payments: data.payments,
    notifications,
    todayStr,
    isLoading,
    ensureClientForConvertedLead,
    saveClientBillingFromLead,
    updateClientBilling,
    createBill,
    recordPayment,
    markBillPaid,
    acknowledgeNotification,
    sendReminderToBell,
  };
}
