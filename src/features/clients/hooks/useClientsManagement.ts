"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { getLocalDateInputValue } from "@/features/leads/utils/lead-helpers";
import { CLIENTS_WORKSPACE_KEY } from "@/lib/workspace-keys";
import { notifyCrm } from "@/stores/notification-store";
import type {
  ClientBillingSetupFormValues,
  CompleteRenewalFormValues,
  ContractAdjustmentFormValues,
  ContractConversionFormValues,
  EditPaymentFormValues,
  RecordPaymentFormValues,
} from "../schemas/client.schema";
import type {
  BillPaymentStatus,
  ClientActivityLogRecord,
  ClientBillRecord,
  ClientContractRecord,
  ClientFinancialOverview,
  ClientNotificationItem,
  ClientPaymentRecord,
  ClientRecord,
  ClientRenewalRecord,
  ClientWorkspaceStoreData,
  PaymentScheduleStageRecord,
  QuotationLineItem,
  RenewalCycleStatus,
  ScheduleStageDraftInput,
} from "../types/client.types";
import {
  addYearsIso,
  buildDefaultClientFromLead,
  buildScheduleDrafts,
  calculateNextDueDate,
  computeClientFinancialOverview,
  computeClientNotifications,
  computeEffectiveBillStatus,
  formatInrAmount,
  formatInvoiceNumber,
  formatQuotationNumber,
  formatReceiptNumber,
  getInitialClientWorkspaceData,
  getNextActivityId,
  getNextBillId,
  getNextClientId,
  getNextContractId,
  getNextPaymentId,
  getNextRenewalId,
  getNextStageId,
  normalizeBillRecord,
  normalizeClientWorkspaceStore,
  validateStageDraftTotal,
} from "../utils/client.utils";

import {
  buildV3ClientsWorkspaceSeed,
  ensureCrmV3Bootstrapped,
} from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";

export const CLIENTS_LOCAL_STORAGE_KEY = CRM_V3_STORAGE_KEYS.clients;

const emptySubscribe = () => () => {};

function readStoredClientsData(): ClientWorkspaceStoreData | null {
  if (typeof window === "undefined") {
    return null;
  }
  ensureCrmV3Bootstrapped();
  try {
    const raw = window.localStorage.getItem(CLIENTS_LOCAL_STORAGE_KEY);
    if (!raw) {
      return buildV3ClientsWorkspaceSeed();
    }
    const parsed: unknown = JSON.parse(raw);
    return normalizeClientWorkspaceStore(parsed) ?? buildV3ClientsWorkspaceSeed();
  } catch {
    return buildV3ClientsWorkspaceSeed();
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
  contracts: readonly ClientContractRecord[],
  todayStr: string,
): {
  readonly paymentStatus: BillPaymentStatus;
  readonly nextDueDate: string;
} {
  const activeContractIds = new Set(
    contracts
      .filter((c) => c.clientId === client.id && c.status !== "HISTORICAL")
      .map((c) => c.id),
  );
  const clientBills = bills.filter(
    (b) =>
      b.clientId === client.id &&
      !b.isPreservedHistorical &&
      (activeContractIds.size === 0 || activeContractIds.has(b.contractId)),
  );
  const openBills = clientBills
    .filter((b) => b.balanceInr > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  if (openBills.length > 0) {
    const hasOverdue = openBills.some((b) => b.dueDate < todayStr);
    const hasPartial = clientBills.some((b) => b.paidAmountInr > 0);
    const primaryOpen = openBills[0]!;
    return {
      paymentStatus: hasOverdue
        ? "OVERDUE"
        : hasPartial
          ? "PARTIAL"
          : computeEffectiveBillStatus(primaryOpen, todayStr),
      nextDueDate: primaryOpen.dueDate,
    };
  }

  return {
    paymentStatus: clientBills.length > 0 ? "PAID" : client.paymentStatus,
    nextDueDate: client.nextDueDate,
  };
}

function deriveRenewalStatus(
  renewal: ClientRenewalRecord,
  todayStr: string,
): RenewalCycleStatus {
  if (renewal.status === "RENEWED" || renewal.status === "SKIPPED") {
    return renewal.status;
  }
  if (renewal.renewalDueDate < todayStr) {
    return "OVERDUE";
  }
  if (renewal.renewalDueDate === todayStr) {
    return "DUE";
  }
  return "UPCOMING";
}

export function useClientsManagement() {
  const queryClient = useQueryClient();

  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () => getLocalDateInputValue(),
    () => "2026-12-03",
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

  const effectiveStages = useMemo(
    () =>
      data.stages.map((stage) => {
        const balanceInr = Math.max(0, stage.amountInr - stage.paidAmountInr);
        return {
          ...stage,
          balanceInr,
          status: computeEffectiveBillStatus(
            {
              amountInr: stage.amountInr,
              paidAmountInr: stage.paidAmountInr,
              dueDate: stage.dueDate,
              status: stage.status,
            },
            todayStr,
          ),
        };
      }),
    [data.stages, todayStr],
  );

  const effectiveRenewals = useMemo(
    () =>
      data.renewals.map((renewal) => ({
        ...renewal,
        status: deriveRenewalStatus(renewal, todayStr),
      })),
    [data.renewals, todayStr],
  );

  const effectiveClients = useMemo(
    () =>
      data.clients.map((client) => {
        const summary = deriveClientFinancialSummary(
          client,
          effectiveBills,
          data.contracts,
          todayStr,
        );
        return {
          ...client,
          paymentStatus: summary.paymentStatus,
          nextDueDate: summary.nextDueDate,
        };
      }),
    [data.clients, data.contracts, effectiveBills, todayStr],
  );

  const notifications = useMemo(
    () =>
      computeClientNotifications({
        clients: effectiveClients,
        bills: effectiveBills,
        renewals: effectiveRenewals,
        todayStr,
        acknowledgedIds: data.acknowledgedNotificationIds,
      }),
    [
      data.acknowledgedNotificationIds,
      effectiveBills,
      effectiveClients,
      effectiveRenewals,
      todayStr,
    ],
  );

  const getClientOverview = useCallback(
    (clientId: string): ClientFinancialOverview | null => {
      const client = effectiveClients.find((c) => c.id === clientId);
      if (!client) return null;
      return computeClientFinancialOverview({
        client,
        contracts: data.contracts,
        bills: effectiveBills,
        payments: data.payments,
        renewals: effectiveRenewals,
        todayStr,
      });
    },
    [
      data.contracts,
      data.payments,
      effectiveBills,
      effectiveClients,
      effectiveRenewals,
      todayStr,
    ],
  );

  /**
   * Auto-creates a complete client + quotation + stage + invoice if user closes
   * conversion setup without submitting custom values.
   */
  const ensureClientForConvertedLead = useCallback(
    (lead: LeadRecord) => {
      updateStore((prev) => {
        if (prev.clients.some((c) => c.leadId === lead.id)) {
          return prev;
        }
        const nowIso = new Date().toISOString();
        const nextClient = buildDefaultClientFromLead(lead, prev.clients);
        const contractId = getNextContractId(prev.contracts);
        const quotationNumber = formatQuotationNumber(prev.contracts);
        const total = nextClient.billAmountInr;

        const clientWithContract: ClientRecord = {
          ...nextClient,
          activeContractId: contractId,
        };

        const contract: ClientContractRecord = {
          id: contractId,
          clientId: clientWithContract.id,
          leadId: lead.id,
          quotationNumber,
          title: lead.requiredService,
          serviceDetails: lead.description || lead.requiredService,
          lineItems: [
            {
              id: `LI-${contractId}-1`,
              description: lead.requiredService,
              quantity: 1,
              unitPriceInr: total,
              totalInr: total,
            },
          ],
          totalQuotationAmountInr: total,
          authorizedAdjustmentInr: 0,
          paymentPlanType: "MONTHLY_INSTALLMENT",
          installmentMonths: 3,
          billingCycle: nextClient.billingCycle,
          startDate: nextClient.billingStartDate,
          endDate: nextClient.contractEndDate,
          nextRenewalDate: nextClient.nextRenewalDate,
          autoRenewalEnabled: true,
          yearlyRenewalAmountInr: total,
          renewalCycleNumber: 1,
          paymentTerms: nextClient.paymentTerms,
          status: "ACTIVE",
          notes: nextClient.notes,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const stageId = getNextStageId(prev.stages);
        const stage: PaymentScheduleStageRecord = {
          id: stageId,
          contractId,
          clientId: clientWithContract.id,
          sequence: 1,
          title: "Initial Quotation Payment",
          invoiceType: "INITIAL_QUOTATION",
          amountInr: total,
          paidAmountInr: 0,
          balanceInr: total,
          dueDate: nextClient.nextDueDate,
          status: "PENDING",
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const nextBill: ClientBillRecord = {
          id: getNextBillId(prev.bills),
          clientId: clientWithContract.id,
          contractId,
          stageId,
          leadId: lead.id,
          invoiceNumber: formatInvoiceNumber(prev.bills),
          invoiceType: "INITIAL_QUOTATION",
          title: stage.title,
          serviceDescription: contract.title,
          paymentTerms: contract.paymentTerms,
          quotationTotalInr: total,
          previouslyPaidInr: 0,
          billingCycle: nextClient.billingCycle,
          amountInr: total,
          paidAmountInr: 0,
          balanceInr: total,
          billDate: nextClient.billingStartDate,
          dueDate: nextClient.nextDueDate,
          status: "PENDING",
          notes: nextClient.notes,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const renewal: ClientRenewalRecord = {
          id: getNextRenewalId(prev.renewals),
          clientId: clientWithContract.id,
          contractId,
          cycleNumber: 1,
          startDate: nextClient.billingStartDate,
          expiryDate: nextClient.contractEndDate,
          renewalDueDate: nextClient.nextRenewalDate,
          renewalAmountInr: total,
          status: "UPCOMING",
          createdAt: nowIso,
        };

        const log: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId: clientWithContract.id,
          contractId,
          type: "CLIENT_CONVERTED",
          title: "Lead Converted to Client",
          summary: `Lead ${lead.id} (${lead.businessName}) transferred into Client Management.`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };

        return {
          ...prev,
          clients: [clientWithContract, ...prev.clients],
          contracts: [contract, ...prev.contracts],
          stages: [stage, ...prev.stages],
          bills: [nextBill, ...prev.bills],
          renewals: [renewal, ...prev.renewals],
          activityLogs: [log, ...prev.activityLogs],
        };
      });
    },
    [updateStore],
  );

  /**
   * Full Lead Conversion / New Contract Creation with Option A / B / C schedules,
   * quotation line items, contract dates, invoices, optional immediate payment & yearly renewal.
   */
  const createContractWithSchedule = useCallback(
    (params: {
      readonly lead?: LeadRecord | null;
      readonly clientId?: string | null;
      readonly values: ContractConversionFormValues;
      readonly lineItems: readonly QuotationLineItem[];
      readonly stagesDraft: readonly ScheduleStageDraftInput[];
      readonly archivePreviousContract?: boolean;
    }): { readonly ok: boolean; readonly error?: string; readonly clientId?: string } => {
      const totalQuotation = Math.round(Number(params.values.totalQuotationAmountInr));
      const { isExact, differenceInr } = validateStageDraftTotal(
        params.stagesDraft,
        totalQuotation,
      );

      if (!isExact) {
        return {
          ok: false,
          error: `Schedule stages total must match quotation (${formatInrAmount(totalQuotation)}). Difference: ${formatInrAmount(differenceInr)}.`,
        };
      }

      if (params.stagesDraft.length === 0) {
        return {
          ok: false,
          error: "At least one payment schedule stage is required.",
        };
      }

      const nowIso = new Date().toISOString();
      const billingCycle =
        params.values.paymentPlanType === "MONTHLY_INSTALLMENT"
          ? "MONTHLY"
          : "YEARLY";
      const renewalAmount =
        Math.round(Number(params.values.yearlyRenewalAmountInr)) || totalQuotation;
      const isImmediateFullPaid =
        params.values.paymentPlanType === "IMMEDIATE_FULL" &&
        params.values.immediatePaid;

      let resolvedClientId = params.clientId ?? "";
      let resolvedName = params.lead?.businessName ?? "Client";

      updateStore((prev) => {
        const existingClient = params.clientId
          ? prev.clients.find((c) => c.id === params.clientId)
          : params.lead
            ? prev.clients.find((c) => c.leadId === params.lead!.id)
            : undefined;

        const clientId = existingClient?.id ?? getNextClientId(prev.clients);
        resolvedClientId = clientId;
        resolvedName = existingClient?.businessName ?? params.lead?.businessName ?? "Client";

        const contractId = getNextContractId(prev.contracts);
        const firstDue = params.stagesDraft[0]!.dueDate;

        const updatedContracts = params.archivePreviousContract
          ? prev.contracts.map((c) =>
              c.clientId === clientId && c.status === "ACTIVE"
                ? { ...c, status: "HISTORICAL" as const, updatedAt: nowIso }
                : c,
            )
          : [...prev.contracts];

        const cleanLineItems: QuotationLineItem[] =
          params.lineItems.length > 0
            ? params.lineItems.map((li) => ({
                ...li,
                totalInr: Math.round(li.quantity * li.unitPriceInr),
              }))
            : [
                {
                  id: `LI-${contractId}-1`,
                  description: params.values.contractTitle,
                  quantity: 1,
                  unitPriceInr: totalQuotation,
                  totalInr: totalQuotation,
                },
              ];

        const newContract: ClientContractRecord = {
          id: contractId,
          clientId,
          leadId: existingClient?.leadId ?? params.lead?.id ?? "",
          quotationNumber: params.values.quotationNumber,
          title: params.values.contractTitle,
          serviceDetails: params.values.serviceDetails,
          lineItems: cleanLineItems,
          totalQuotationAmountInr: totalQuotation,
          authorizedAdjustmentInr: 0,
          paymentPlanType: params.values.paymentPlanType,
          installmentMonths:
            params.values.paymentPlanType === "MONTHLY_INSTALLMENT"
              ? Number.parseInt(params.values.installmentMonths, 10) || 1
              : undefined,
          billingCycle,
          startDate: params.values.startDate,
          endDate: params.values.endDate,
          nextRenewalDate: params.values.autoRenewalEnabled
            ? params.values.nextRenewalDate
            : undefined,
          autoRenewalEnabled: params.values.autoRenewalEnabled,
          yearlyRenewalAmountInr: renewalAmount,
          renewalCycleNumber: 1,
          paymentTerms: params.values.paymentTerms,
          status: "ACTIVE",
          notes: params.values.notes || undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const workingStages = [...prev.stages];
        const newStages: PaymentScheduleStageRecord[] = [];
        const workingBills = [...prev.bills];
        const newBills: ClientBillRecord[] = [];
        const workingPayments = [...prev.payments];
        const newPayments: ClientPaymentRecord[] = [];

        params.stagesDraft.forEach((draft, idx) => {
          const stAmount = Math.round(draft.amountInr);
          const stageId = getNextStageId([...newStages, ...workingStages]);
          const stagePaid = idx === 0 && isImmediateFullPaid ? stAmount : 0;
          const stageBal = stAmount - stagePaid;
          const stageStatus: BillPaymentStatus =
            stageBal === 0 ? "PAID" : draft.dueDate < todayStr ? "OVERDUE" : "PENDING";

          const stage: PaymentScheduleStageRecord = {
            id: stageId,
            contractId,
            clientId,
            sequence: idx + 1,
            title: draft.title,
            invoiceType: draft.invoiceType,
            amountInr: stAmount,
            paidAmountInr: stagePaid,
            balanceInr: stageBal,
            dueDate: draft.dueDate,
            status: stageStatus,
            notes: draft.notes,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          newStages.push(stage);

          const billId = getNextBillId([...newBills, ...workingBills]);
          const invoiceNumber = formatInvoiceNumber([...newBills, ...workingBills]);
          const bill: ClientBillRecord = {
            id: billId,
            clientId,
            contractId,
            stageId,
            leadId: existingClient?.leadId ?? params.lead?.id ?? "",
            invoiceNumber,
            invoiceType: draft.invoiceType,
            title: draft.title,
            serviceDescription: params.values.serviceDetails,
            paymentTerms: params.values.paymentTerms,
            quotationTotalInr: totalQuotation,
            previouslyPaidInr: 0,
            billingCycle,
            amountInr: stAmount,
            paidAmountInr: stagePaid,
            balanceInr: stageBal,
            billDate: params.values.startDate,
            dueDate: draft.dueDate,
            paidAt: isImmediateFullPaid && idx === 0 ? nowIso : undefined,
            status: stageStatus,
            notes: draft.notes || `${params.values.quotationNumber} · ${draft.title}`,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          newBills.push(bill);

          if (idx === 0 && isImmediateFullPaid) {
            const paymentId = getNextPaymentId([...newPayments, ...workingPayments]);
            const receiptNumber = formatReceiptNumber([...newPayments, ...workingPayments]);
            newPayments.push({
              id: paymentId,
              receiptNumber,
              generatedBillId: bill.id,
              generatedInvoiceNumber: bill.invoiceNumber,
              clientId,
              contractId,
              stageId,
              billId: bill.id,
              leadId: existingClient?.leadId ?? params.lead?.id ?? "",
              description: `${draft.title} (${params.values.quotationNumber})`,
              billingCycle,
              billTotalInr: stAmount,
              paidAmountInr: stAmount,
              totalPaidAfterInr: stAmount,
              balanceAfterInr: 0,
              paymentDate: params.values.startDate,
              dueDate: draft.dueDate,
              nextDueDate: params.values.autoRenewalEnabled
                ? params.values.nextRenewalDate
                : draft.dueDate,
              paymentMethod: params.values.immediatePaymentMethod,
              status: "PAID",
              referenceNo: params.values.immediateReferenceNo || undefined,
              notes: "Immediate full payment collected at contract conversion.",
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          }
        });

        const baseLead = params.lead;
        const nextClient: ClientRecord = existingClient
          ? {
              ...existingClient,
              activeContractId: contractId,
              billingCycle,
              billAmountInr: totalQuotation,
              billingStartDate: params.values.startDate,
              contractEndDate: params.values.endDate,
              nextDueDate: isImmediateFullPaid ? params.values.nextRenewalDate : firstDue,
              nextRenewalDate: params.values.nextRenewalDate,
              autoRenewalEnabled: params.values.autoRenewalEnabled,
              yearlyRenewalAmountInr: renewalAmount,
              paymentStatus: isImmediateFullPaid ? "PAID" : "PENDING",
              paymentTerms: params.values.paymentTerms,
              notes: params.values.notes || existingClient.notes,
              updatedAt: nowIso,
            }
          : {
              ...buildDefaultClientFromLead(baseLead!, prev.clients),
              id: clientId,
              activeContractId: contractId,
              billingCycle,
              billAmountInr: totalQuotation,
              billingStartDate: params.values.startDate,
              contractEndDate: params.values.endDate,
              nextDueDate: isImmediateFullPaid ? params.values.nextRenewalDate : firstDue,
              nextRenewalDate: params.values.nextRenewalDate,
              autoRenewalEnabled: params.values.autoRenewalEnabled,
              yearlyRenewalAmountInr: renewalAmount,
              paymentStatus: isImmediateFullPaid ? "PAID" : "PENDING",
              reminderDaysBefore: params.values.autoRenewalEnabled ? 30 : 7,
              paymentTerms: params.values.paymentTerms,
              requiredService: params.values.contractTitle,
              notes: params.values.notes || baseLead?.description,
              convertedAt: nowIso,
              createdAt: nowIso,
              updatedAt: nowIso,
            };

        const nextClients = existingClient
          ? prev.clients.map((c) => (c.id === clientId ? nextClient : c))
          : [nextClient, ...prev.clients];

        const nextRenewals = params.values.autoRenewalEnabled
          ? [
              {
                id: getNextRenewalId(prev.renewals),
                clientId,
                contractId,
                cycleNumber: 1,
                startDate: params.values.startDate,
                expiryDate: params.values.endDate,
                renewalDueDate: params.values.nextRenewalDate,
                renewalAmountInr: renewalAmount,
                status: "UPCOMING" as const,
                notes: "Auto-scheduled annual contract renewal.",
                createdAt: nowIso,
              },
              ...prev.renewals,
            ]
          : prev.renewals;

        const newLogs: ClientActivityLogRecord[] = [];
        const logsPool = [...prev.activityLogs];
        if (!existingClient && baseLead) {
          const convLog: ClientActivityLogRecord = {
            id: getNextActivityId(logsPool),
            clientId,
            contractId,
            type: "CLIENT_CONVERTED",
            title: "Lead Converted to Client",
            summary: `Full lead profile (${baseLead.id} · ${baseLead.businessName}) moved to Client Management.`,
            actorName: "Aarav Mehta",
            timestamp: nowIso,
          };
          newLogs.push(convLog);
          logsPool.push(convLog);
        }

        const contractLog: ClientActivityLogRecord = {
          id: getNextActivityId(logsPool),
          clientId,
          contractId,
          type: "CONTRACT_CREATED",
          title: `${params.values.quotationNumber} Created (${formatInrAmount(totalQuotation)})`,
          summary: `${newStages.length} stage(s) generated · ${params.values.paymentTerms}.`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };
        newLogs.push(contractLog);

        return {
          ...prev,
          clients: nextClients,
          contracts: [newContract, ...updatedContracts],
          stages: [...newStages, ...prev.stages],
          bills: [...newBills, ...prev.bills],
          payments: [...newPayments, ...prev.payments],
          renewals: nextRenewals,
          activityLogs: [...newLogs, ...prev.activityLogs],
        };
      });

      notifyCrm({
        title: `Client Contract Saved · ${resolvedName}`,
        message: `${params.values.quotationNumber} · ${formatInrAmount(totalQuotation)} (${params.stagesDraft.length} stage${params.stagesDraft.length === 1 ? "" : "s"}).`,
        tone: "success",
        category: "client_billing",
        actionLabel: "Open Client Profile",
        actionHref: `/admin/clients/${resolvedClientId}`,
      });

      return { ok: true, clientId: resolvedClientId };
    },
    [todayStr, updateStore],
  );

  /**
   * Modify unpaid/future payment schedule stages with audit trail while preserving
   * completed payments & previously issued invoices.
   */
  const reviseContractSchedule = useCallback(
    (params: {
      readonly clientId: string;
      readonly contractId: string;
      readonly revisedStages: readonly ScheduleStageDraftInput[];
      readonly reason: string;
    }): { readonly ok: boolean; readonly error?: string } => {
      const nowIso = new Date().toISOString();
      let errorMsg: string | undefined;
      let clientName = "";
      let quotationNo = "";

      updateStore((prev) => {
        const client = prev.clients.find((c) => c.id === params.clientId);
        const contract = prev.contracts.find(
          (c) => c.id === params.contractId && c.clientId === params.clientId,
        );
        if (!client || !contract) {
          errorMsg = "Contract not found.";
          return prev;
        }
        clientName = client.businessName;
        quotationNo = contract.quotationNumber;

        const targetTotal =
          contract.totalQuotationAmountInr + contract.authorizedAdjustmentInr;
        const { isExact, differenceInr } = validateStageDraftTotal(
          params.revisedStages,
          targetTotal,
        );
        if (!isExact) {
          errorMsg = `Stage total must equal ${formatInrAmount(targetTotal)} (off by ${formatInrAmount(differenceInr)}).`;
          return prev;
        }

        const existingStages = prev.stages.filter(
          (s) => s.contractId === contract.id,
        );
        const stageMap = new Map(existingStages.map((s) => [s.id, s]));

        for (const paidStage of existingStages.filter((s) => s.paidAmountInr > 0)) {
          const matching = params.revisedStages.find((d) => d.id === paidStage.id);
          if (!matching || Math.round(matching.amountInr) < paidStage.paidAmountInr) {
            errorMsg = `Stage "${paidStage.title}" already has ${formatInrAmount(paidStage.paidAmountInr)} collected and cannot be removed or reduced below paid amount.`;
            return prev;
          }
        }

        const totalPaidSoFar = existingStages.reduce(
          (s, st) => s + st.paidAmountInr,
          0,
        );

        const nextContractStages: PaymentScheduleStageRecord[] = [];
        const workingStages = prev.stages.filter(
          (s) => s.contractId !== contract.id,
        );
        const billsPool = [...prev.bills];
        const preservedOrUpdatedBills = billsPool.map((b) => {
          if (b.contractId !== contract.id) {
            return b;
          }
          // Preserve all paid or historical bills untouched; mark removed/stale unpaid bills as preserved historical
          if (b.paidAmountInr > 0) {
            return b;
          }
          return {
            ...b,
            isPreservedHistorical: true,
            notes: `${b.notes ? `${b.notes} · ` : ""}Preserved prior to schedule edit (${params.reason}).`,
            updatedAt: nowIso,
          };
        });

        const newlyGeneratedBills: ClientBillRecord[] = [];

        params.revisedStages.forEach((draft, idx) => {
          const prevStage = draft.id ? stageMap.get(draft.id) : undefined;
          const paidAmt = prevStage?.paidAmountInr ?? 0;
          const amountInr = Math.round(draft.amountInr);
          const balanceInr = Math.max(0, amountInr - paidAmt);
          const status = computeEffectiveBillStatus(
            {
              amountInr,
              paidAmountInr: paidAmt,
              dueDate: draft.dueDate,
              status: balanceInr === 0 ? "PAID" : "PENDING",
            },
            todayStr,
          );

          const stageId =
            prevStage?.id ??
            getNextStageId([...nextContractStages, ...workingStages]);

          nextContractStages.push({
            id: stageId,
            contractId: contract.id,
            clientId: client.id,
            sequence: idx + 1,
            title: draft.title,
            invoiceType: draft.invoiceType,
            amountInr,
            paidAmountInr: paidAmt,
            balanceInr,
            dueDate: draft.dueDate,
            status,
            notes: draft.notes,
            createdAt: prevStage?.createdAt ?? nowIso,
            updatedAt: nowIso,
          });

          // Issue fresh non-overwritten invoice for any stage with remaining balance (or unbilled)
          if (balanceInr > 0) {
            const billId = getNextBillId([
              ...newlyGeneratedBills,
              ...preservedOrUpdatedBills,
            ]);
            const invNo = formatInvoiceNumber([
              ...newlyGeneratedBills,
              ...preservedOrUpdatedBills,
            ]);
            newlyGeneratedBills.push({
              id: billId,
              clientId: client.id,
              contractId: contract.id,
              stageId,
              leadId: client.leadId,
              invoiceNumber: invNo,
              invoiceType: draft.invoiceType,
              title: draft.title,
              serviceDescription: contract.title,
              paymentTerms: contract.paymentTerms,
              quotationTotalInr: targetTotal,
              previouslyPaidInr: totalPaidSoFar,
              billingCycle: contract.billingCycle,
              amountInr: balanceInr,
              paidAmountInr: 0,
              balanceInr,
              billDate: todayStr,
              dueDate: draft.dueDate,
              status: draft.dueDate < todayStr ? "OVERDUE" : "PENDING",
              notes: `Revised stage ${idx + 1}: ${draft.title} (${params.reason})`,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          }
        });

        const auditLog: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId: client.id,
          contractId: contract.id,
          type: "SCHEDULE_MODIFIED",
          title: `Payment Schedule Revised · ${contract.quotationNumber}`,
          summary: `${existingStages.length} -> ${nextContractStages.length} stage(s). Reason: ${params.reason}`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
          metadata: JSON.stringify({
            beforeCount: existingStages.length,
            afterCount: nextContractStages.length,
            reason: params.reason,
          }),
        };

        return {
          ...prev,
          stages: [...nextContractStages, ...workingStages],
          bills: [...newlyGeneratedBills, ...preservedOrUpdatedBills],
          activityLogs: [auditLog, ...prev.activityLogs],
        };
      });

      if (!errorMsg) {
        notifyCrm({
          title: `Schedule Updated · ${clientName}`,
          message: `${quotationNo} payment schedule revised while preserving prior invoices.`,
          tone: "info",
          category: "client_billing",
        });
      }

      return errorMsg ? { ok: false, error: errorMsg } : { ok: true };
    },
    [todayStr, updateStore],
  );

  /**
   * Authorized contract quotation adjustment (prevents exceeding agreed amount without explicit reason).
   */
  const applyContractAdjustment = useCallback(
    (
      clientId: string,
      contractId: string,
      values: ContractAdjustmentFormValues,
    ): { readonly ok: boolean; readonly error?: string } => {
      const delta = Math.round(Number(values.adjustmentAmountInr));
      const nowIso = new Date().toISOString();
      let err: string | undefined;

      updateStore((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        const contract = prev.contracts.find(
          (c) => c.id === contractId && c.clientId === clientId,
        );
        if (!client || !contract) {
          err = "Contract not found.";
          return prev;
        }
        const paidOnContract = prev.payments
          .filter((p) => p.contractId === contractId)
          .reduce((s, p) => s + p.paidAmountInr, 0);
        const newEffectiveTotal =
          contract.totalQuotationAmountInr +
          contract.authorizedAdjustmentInr +
          delta;
        if (newEffectiveTotal < paidOnContract) {
          err = `Adjusted total (${formatInrAmount(newEffectiveTotal)}) cannot be less than collected payments (${formatInrAmount(paidOnContract)}).`;
          return prev;
        }

        const updatedContract: ClientContractRecord = {
          ...contract,
          authorizedAdjustmentInr: contract.authorizedAdjustmentInr + delta,
          adjustmentReason: values.reason,
          updatedAt: nowIso,
        };

        const extraStages: PaymentScheduleStageRecord[] = [];
        const extraBills: ClientBillRecord[] = [];

        if (delta > 0) {
          const stId = getNextStageId(prev.stages);
          const due = client.nextDueDate || todayStr;
          extraStages.push({
            id: stId,
            contractId,
            clientId,
            sequence:
              prev.stages.filter((s) => s.contractId === contractId).length + 1,
            title: "Authorized Scope Adjustment",
            invoiceType: "MILESTONE",
            amountInr: delta,
            paidAmountInr: 0,
            balanceInr: delta,
            dueDate: due,
            status: "PENDING",
            notes: values.reason,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          extraBills.push({
            id: getNextBillId(prev.bills),
            clientId,
            contractId,
            stageId: stId,
            leadId: client.leadId,
            invoiceNumber: formatInvoiceNumber(prev.bills),
            invoiceType: "MILESTONE",
            title: "Authorized Scope Adjustment",
            serviceDescription: `${contract.title} — ${values.reason}`,
            paymentTerms: contract.paymentTerms,
            quotationTotalInr: newEffectiveTotal,
            previouslyPaidInr: paidOnContract,
            billingCycle: contract.billingCycle,
            amountInr: delta,
            paidAmountInr: 0,
            balanceInr: delta,
            billDate: todayStr,
            dueDate: due,
            status: "PENDING",
            notes: values.reason,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }

        const log: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId,
          contractId,
          type: "QUOTATION_ADJUSTED",
          title: `Authorized Adjustment (${delta > 0 ? "+" : ""}${formatInrAmount(delta)})`,
          summary: `New effective contract total: ${formatInrAmount(newEffectiveTotal)}. Reason: ${values.reason}`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };

        return {
          ...prev,
          contracts: prev.contracts.map((c) =>
            c.id === contractId ? updatedContract : c,
          ),
          stages: [...extraStages, ...prev.stages],
          bills: [...extraBills, ...prev.bills],
          activityLogs: [log, ...prev.activityLogs],
        };
      });

      if (!err) {
        notifyCrm({
          title: "Authorized Adjustment Saved",
          message: `Contract updated by ${formatInrAmount(delta)}.`,
          tone: "info",
          category: "client_billing",
        });
      }

      return err ? { ok: false, error: err } : { ok: true };
    },
    [todayStr, updateStore],
  );

  /**
   * Records a full or partial payment against an invoice/stage with overpayment
   * and duplicate transaction guards.
   */
  const recordPayment = useCallback(
    (
      clientId: string,
      values: RecordPaymentFormValues,
    ): ClientPaymentRecord | null => {
      const nowIso = new Date().toISOString();
      const rawAmount = Math.round(Number(values.paidAmountInr));
      let createdPayment: ClientPaymentRecord | null = null;
      let clientName = "";
      let rejectedReason: string | null = null;

      updateStore((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        const rawBill = prev.bills.find(
          (b) => b.id === values.billId && b.clientId === clientId,
        );
        if (!client || !rawBill) {
          rejectedReason = "Selected invoice not found.";
          return prev;
        }
        clientName = client.businessName;
        const targetBill = normalizeBillRecord(rawBill);

        if (rawAmount <= 0 || rawAmount > targetBill.balanceInr) {
          rejectedReason = `Payment amount exceeds remaining invoice balance (${formatInrAmount(targetBill.balanceInr)}).`;
          return prev;
        }

        // Duplicate transaction guard: same client + bill + amount + date + ref
        const trimmedRef = values.referenceNo.trim();
        const isDuplicate = prev.payments.some(
          (p) =>
            p.clientId === clientId &&
            p.billId === targetBill.id &&
            p.paidAmountInr === rawAmount &&
            p.paymentDate === values.paymentDate &&
            ((trimmedRef.length > 0 && p.referenceNo === trimmedRef) ||
              (trimmedRef.length === 0 &&
                Date.now() - new Date(p.createdAt).getTime() < 5000)),
        );
        if (isDuplicate) {
          rejectedReason = "Duplicate payment detected with matching invoice, amount, and reference.";
          return prev;
        }

        // Overpayment guard against total agreed contract amount
        const contract = prev.contracts.find(
          (c) => c.id === targetBill.contractId,
        );
        if (contract) {
          const maxAllowed =
            contract.totalQuotationAmountInr + contract.authorizedAdjustmentInr;
          const alreadyCollectedOnContract = prev.payments
            .filter((p) => p.contractId === contract.id)
            .reduce((s, p) => s + p.paidAmountInr, 0);
          if (alreadyCollectedOnContract + rawAmount > maxAllowed) {
            rejectedReason = `Payment would exceed agreed quotation total (${formatInrAmount(maxAllowed)}). Use an authorized adjustment first.`;
            return prev;
          }
        }

        const totalPaidAfterInr = Math.min(
          targetBill.amountInr,
          targetBill.paidAmountInr + rawAmount,
        );
        const balanceAfterInr = Math.max(
          0,
          targetBill.amountInr - totalPaidAfterInr,
        );
        const isFullyPaid = balanceAfterInr === 0;
        const paymentId = getNextPaymentId(prev.payments);
        const receiptNumber = formatReceiptNumber(prev.payments);

        const updatedBill: ClientBillRecord = {
          ...targetBill,
          paidAmountInr: totalPaidAfterInr,
          balanceInr: balanceAfterInr,
          dueDate: isFullyPaid ? targetBill.dueDate : values.dueDate,
          paidAt: isFullyPaid ? nowIso : targetBill.paidAt,
          status: isFullyPaid ? "PAID" : "PARTIAL",
          updatedAt: nowIso,
        };

        const nextBills = prev.bills.map((b) =>
          b.id === updatedBill.id ? updatedBill : b,
        );

        const nextStages = prev.stages.map((st) => {
          if (st.id !== targetBill.stageId) return st;
          const nextStagePaid = Math.min(
            st.amountInr,
            st.paidAmountInr + rawAmount,
          );
          const nextStageBalance = Math.max(0, st.amountInr - nextStagePaid);
          return {
            ...st,
            paidAmountInr: nextStagePaid,
            balanceInr: nextStageBalance,
            dueDate: isFullyPaid ? st.dueDate : values.dueDate,
            status: nextStageBalance === 0 ? ("PAID" as const) : ("PARTIAL" as const),
            updatedAt: nowIso,
          };
        });

        const nextOpenBill = nextBills
          .filter(
            (b) =>
              b.clientId === client.id &&
              !b.isPreservedHistorical &&
              b.balanceInr > 0,
          )
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

        const paymentNextDueDate =
          nextOpenBill?.dueDate ??
          client.nextRenewalDate ??
          targetBill.dueDate;

        const newPayment: ClientPaymentRecord = {
          id: paymentId,
          receiptNumber,
          generatedBillId: updatedBill.id,
          generatedInvoiceNumber: updatedBill.invoiceNumber,
          clientId: client.id,
          contractId: targetBill.contractId,
          stageId: targetBill.stageId,
          billId: updatedBill.id,
          leadId: client.leadId,
          description: updatedBill.title,
          billingCycle: updatedBill.billingCycle,
          billTotalInr: updatedBill.amountInr,
          paidAmountInr: rawAmount,
          totalPaidAfterInr,
          balanceAfterInr,
          paymentDate: values.paymentDate,
          dueDate: updatedBill.dueDate,
          nextDueDate: paymentNextDueDate,
          paymentMethod: values.paymentMethod,
          status: isFullyPaid ? "PAID" : "PARTIAL",
          referenceNo: trimmedRef || undefined,
          notes: values.notes || undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        createdPayment = newPayment;

        const payLog: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId: client.id,
          contractId: targetBill.contractId,
          type: "PAYMENT_RECORDED",
          title: `Payment Recorded · ${receiptNumber} (${formatInrAmount(rawAmount)})`,
          summary: `${updatedBill.invoiceNumber} · Balance after: ${formatInrAmount(balanceAfterInr)} · ${values.paymentMethod}.`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };

        return {
          ...prev,
          bills: nextBills,
          stages: nextStages,
          payments: [newPayment, ...prev.payments],
          activityLogs: [payLog, ...prev.activityLogs],
        };
      });

      if (rejectedReason) {
        notifyCrm({
          title: "Payment Rejected",
          message: rejectedReason,
          tone: "warning",
          category: "client_billing",
        });
        return null;
      }

      if (createdPayment) {
        const pay: ClientPaymentRecord = createdPayment;
        notifyCrm({
          title: `Payment Recorded · ${clientName}`,
          message:
            pay.balanceAfterInr > 0
              ? `Paid ${formatInrAmount(pay.paidAmountInr)} · Remaining ${formatInrAmount(pay.balanceAfterInr)} due ${pay.dueDate}.`
              : `Paid ${formatInrAmount(pay.paidAmountInr)} in full · Receipt ${pay.receiptNumber}.`,
          tone: "success",
          category: "client_billing",
          actionLabel: "Open Billing",
          actionHref: "/admin/clients/billing",
        });
      }

      return createdPayment;
    },
    [updateStore],
  );

  const editPayment = useCallback(
    (paymentId: string, values: EditPaymentFormValues) => {
      const nowIso = new Date().toISOString();
      updateStore((prev) => {
        const target = prev.payments.find((p) => p.id === paymentId);
        if (!target) return prev;

        const updated: ClientPaymentRecord = {
          ...target,
          paymentDate: values.paymentDate,
          paymentMethod: values.paymentMethod,
          referenceNo: values.referenceNo.trim() || undefined,
          description: values.description,
          notes: values.notes || undefined,
          isEdited: true,
          editedAt: nowIso,
          editReason: values.editReason,
          updatedAt: nowIso,
        };

        const log: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId: target.clientId,
          contractId: target.contractId,
          type: "PAYMENT_EDITED",
          title: `Payment Updated · ${target.receiptNumber}`,
          summary: `Edited metadata (${values.paymentMethod}, ${values.paymentDate}). Reason: ${values.editReason}`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };

        return {
          ...prev,
          payments: prev.payments.map((p) => (p.id === paymentId ? updated : p)),
          activityLogs: [log, ...prev.activityLogs],
        };
      });

      notifyCrm({
        title: "Payment Details Updated",
        message: "Transaction metadata updated with audit entry.",
        tone: "info",
        category: "client_billing",
      });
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
        referenceNo: `AUTO-${Date.now().toString().slice(-6)}`,
        notes: "Marked paid in full.",
      });
    },
    [effectiveBills, recordPayment, todayStr],
  );

  const toggleAutoRenewal = useCallback(
    (clientId: string, enabled: boolean) => {
      const nowIso = new Date().toISOString();
      updateStore((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        if (!client) return prev;
        const log: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId,
          contractId: client.activeContractId,
          type: "RENEWAL_TOGGLED",
          title: `Yearly Auto-Renewal ${enabled ? "Enabled" : "Disabled"}`,
          summary: `Automatic expiry & renewal tracking turned ${enabled ? "ON" : "OFF"}.`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };

        return {
          ...prev,
          clients: prev.clients.map((c) =>
            c.id === clientId
              ? { ...c, autoRenewalEnabled: enabled, updatedAt: nowIso }
              : c,
          ),
          contracts: prev.contracts.map((ct) =>
            ct.id === client.activeContractId
              ? { ...ct, autoRenewalEnabled: enabled, updatedAt: nowIso }
              : ct,
          ),
          activityLogs: [log, ...prev.activityLogs],
        };
      });

      notifyCrm({
        title: `Auto-Renewal ${enabled ? "Enabled" : "Disabled"}`,
        message: `Yearly renewal alerts ${enabled ? "activated" : "paused"} for this client.`,
        tone: "info",
        category: "client_billing",
      });
    },
    [updateStore],
  );

  const completeRenewal = useCallback(
    (clientId: string, values: CompleteRenewalFormValues) => {
      const nowIso = new Date().toISOString();
      const amount = Math.round(Number(values.renewalAmountInr));
      const isPaid = values.paymentStatus === "PAID";
      let clientName = "";
      let nextCycleNo = 2;

      updateStore((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        if (!client) return prev;
        clientName = client.businessName;

        const contractId =
          client.activeContractId ??
          prev.contracts.find((c) => c.clientId === clientId)?.id ??
          getNextContractId(prev.contracts);
        const contract = prev.contracts.find((c) => c.id === contractId);

        const openRenewals = prev.renewals
          .filter((r) => r.clientId === clientId && r.status !== "RENEWED")
          .sort((a, b) => a.cycleNumber - b.cycleNumber);
        const currentRenewal = openRenewals[0];
        nextCycleNo = (currentRenewal?.cycleNumber ?? contract?.renewalCycleNumber ?? 1) + 1;

        const renewalBillId = getNextBillId(prev.bills);
        const renewalInvoiceNo = formatInvoiceNumber(prev.bills);
        const renewalBill: ClientBillRecord = {
          id: renewalBillId,
          clientId,
          contractId,
          leadId: client.leadId,
          invoiceNumber: renewalInvoiceNo,
          invoiceType: "RENEWAL",
          title: `Year ${nextCycleNo} Annual Renewal`,
          serviceDescription: contract?.title ?? client.requiredService,
          paymentTerms: "Annual Renewal Cycle",
          quotationTotalInr: amount,
          previouslyPaidInr: 0,
          billingCycle: "YEARLY",
          amountInr: amount,
          paidAmountInr: isPaid ? amount : 0,
          balanceInr: isPaid ? 0 : amount,
          billDate: values.renewalStartDate,
          dueDate: values.renewalStartDate,
          paidAt: isPaid ? nowIso : undefined,
          status: isPaid ? "PAID" : "PENDING",
          notes: values.notes || `Renewal cycle #${nextCycleNo}`,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const updatedRenewals = prev.renewals.map((r) =>
          currentRenewal && r.id === currentRenewal.id
            ? {
                ...r,
                status: "RENEWED" as const,
                renewedAt: nowIso,
                billId: renewalBillId,
                invoiceNumber: renewalInvoiceNo,
              }
            : r,
        );

        const nextCycleDue = addYearsIso(values.newExpiryDate, 1);
        const nextCycleRenewal: ClientRenewalRecord = {
          id: getNextRenewalId(updatedRenewals),
          clientId,
          contractId,
          cycleNumber: nextCycleNo,
          startDate: values.renewalStartDate,
          expiryDate: values.newExpiryDate,
          renewalDueDate: values.newExpiryDate,
          renewalAmountInr: amount,
          status: "UPCOMING",
          notes: `Scheduled Cycle #${nextCycleNo}`,
          createdAt: nowIso,
        };

        const extraPayments: ClientPaymentRecord[] = [];
        if (isPaid) {
          extraPayments.push({
            id: getNextPaymentId(prev.payments),
            receiptNumber: formatReceiptNumber(prev.payments),
            generatedBillId: renewalBillId,
            generatedInvoiceNumber: renewalInvoiceNo,
            clientId,
            contractId,
            billId: renewalBillId,
            leadId: client.leadId,
            description: `Yearly Renewal Cycle #${nextCycleNo}`,
            billingCycle: "YEARLY",
            billTotalInr: amount,
            paidAmountInr: amount,
            totalPaidAfterInr: amount,
            balanceAfterInr: 0,
            paymentDate: values.renewalStartDate,
            dueDate: values.renewalStartDate,
            nextDueDate: values.newExpiryDate,
            paymentMethod: values.paymentMethod,
            status: "PAID",
            referenceNo: values.referenceNo || undefined,
            notes: values.notes || `Cycle #${nextCycleNo} renewal payment`,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }

        const log: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId,
          contractId,
          type: "RENEWAL_COMPLETED",
          title: `Yearly Renewal Completed · Cycle #${nextCycleNo}`,
          summary: `New expiry ${values.newExpiryDate} · Invoice ${renewalInvoiceNo} (${formatInrAmount(amount)}).`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };

        return {
          ...prev,
          clients: prev.clients.map((c) =>
            c.id === clientId
              ? {
                  ...c,
                  contractEndDate: values.newExpiryDate,
                  nextRenewalDate: values.newExpiryDate,
                  yearlyRenewalAmountInr: amount,
                  updatedAt: nowIso,
                }
              : c,
          ),
          contracts: prev.contracts.map((ct) =>
            ct.id === contractId
              ? {
                  ...ct,
                  endDate: values.newExpiryDate,
                  nextRenewalDate: values.newExpiryDate || nextCycleDue,
                  yearlyRenewalAmountInr: amount,
                  renewalCycleNumber: nextCycleNo,
                  updatedAt: nowIso,
                }
              : ct,
          ),
          bills: [renewalBill, ...prev.bills],
          payments: [...extraPayments, ...prev.payments],
          renewals: [nextCycleRenewal, ...updatedRenewals],
          activityLogs: [log, ...prev.activityLogs],
        };
      });

      notifyCrm({
        title: `Renewal Processed · ${clientName}`,
        message: `Cycle #${nextCycleNo} active until ${values.newExpiryDate}.`,
        tone: "success",
        category: "client_billing",
      });
    },
    [updateStore],
  );

  // Backwards-compatible helpers used by legacy billing edit/create dialogs
  const saveClientBillingFromLead = useCallback(
    (lead: LeadRecord, values: ClientBillingSetupFormValues) => {
      const amount = Math.round(Number(values.billAmountInr));
      const drafts = buildScheduleDrafts({
        planType:
          values.billingCycle === "MONTHLY"
            ? "MONTHLY_INSTALLMENT"
            : "IMMEDIATE_FULL",
        totalAmountInr: amount,
        startDate: values.billingStartDate,
        months: 1,
      });
      createContractWithSchedule({
        lead,
        values: {
          quotationNumber: `QT-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`,
          contractTitle: lead.requiredService,
          serviceDetails: lead.description || lead.requiredService,
          totalQuotationAmountInr: String(amount),
          startDate: values.billingStartDate,
          endDate: calculateNextDueDate(values.billingStartDate, "YEARLY"),
          paymentTerms: "As per billing agreement",
          paymentPlanType:
            values.billingCycle === "MONTHLY"
              ? "MONTHLY_INSTALLMENT"
              : "IMMEDIATE_FULL",
          installmentMonths: "1",
          immediatePaid: values.paymentStatus === "PAID",
          immediatePaymentMethod: "UPI",
          immediateReferenceNo: "",
          autoRenewalEnabled: true,
          yearlyRenewalAmountInr: String(amount),
          nextRenewalDate: values.nextDueDate,
          notes: values.notes,
        },
        lineItems: [
          {
            id: `LI-${Date.now()}`,
            description: lead.requiredService,
            quantity: 1,
            unitPriceInr: amount,
            totalInr: amount,
          },
        ],
        stagesDraft: drafts.map((d) => ({ ...d, dueDate: values.nextDueDate })),
      });
    },
    [createContractWithSchedule],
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
        message: `${values.billingCycle === "YEARLY" ? "Yearly" : "Monthly"} settings updated.`,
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
        if (!client) return prev;
        const contractId =
          client.activeContractId ?? `CTR-${client.id}`;
        const newBillId = getNextBillId(prev.bills);
        const invNo = formatInvoiceNumber(prev.bills);
        const newBill: ClientBillRecord = {
          id: newBillId,
          clientId,
          contractId,
          leadId: client.leadId,
          invoiceNumber: invNo,
          invoiceType: "MILESTONE",
          title: `${values.billingCycle === "YEARLY" ? "Annual" : "Monthly"} Service Invoice`,
          serviceDescription: client.requiredService,
          paymentTerms: client.paymentTerms,
          quotationTotalInr: amount,
          previouslyPaidInr: 0,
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

        const extraPayments: ClientPaymentRecord[] = isPaid
          ? [
              {
                id: getNextPaymentId(prev.payments),
                receiptNumber: formatReceiptNumber(prev.payments),
                generatedBillId: newBillId,
                generatedInvoiceNumber: invNo,
                clientId,
                contractId,
                billId: newBillId,
                leadId: client.leadId,
                description: newBill.title,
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
                status: "PAID",
                notes: values.notes || "Paid on invoice creation.",
                createdAt: nowIso,
                updatedAt: nowIso,
              },
            ]
          : [];

        const log: ClientActivityLogRecord = {
          id: getNextActivityId(prev.activityLogs),
          clientId,
          contractId,
          type: "INVOICE_GENERATED",
          title: `Invoice Generated · ${invNo}`,
          summary: `Issued ${formatInrAmount(amount)} due ${values.nextDueDate}.`,
          actorName: "Aarav Mehta",
          timestamp: nowIso,
        };

        return {
          ...prev,
          bills: [newBill, ...prev.bills],
          payments: [...extraPayments, ...prev.payments],
          activityLogs: [log, ...prev.activityLogs],
        };
      });

      notifyCrm({
        title: "Invoice Created",
        message: `${formatInrAmount(amount)} due ${values.nextDueDate}.`,
        tone: "success",
        category: "client_billing",
        actionLabel: "View Billing",
        actionHref: "/admin/clients/billing",
      });
    },
    [updateStore],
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
    const label =
      item.kind === "RENEWAL_EXPIRY"
        ? "Yearly Renewal Reminder"
        : item.billingCycle === "YEARLY"
          ? "Annual Payment Due"
          : "Installment Payment Due";
    notifyCrm({
      title: `${label} · ${item.businessName}`,
      message: `${item.title} · Balance ${formatInrAmount(item.balanceInr)} due ${item.dueDate}.`,
      tone: item.urgency === "OVERDUE" ? "warning" : "info",
      category: "client_billing",
      actionLabel: "View Alerts",
      actionHref: "/admin/clients/notifications",
    });
  }, []);

  return {
    clients: effectiveClients,
    contracts: data.contracts,
    stages: effectiveStages,
    bills: effectiveBills,
    payments: data.payments,
    renewals: effectiveRenewals,
    activityLogs: data.activityLogs,
    notifications,
    todayStr,
    isLoading,
    getClientOverview,
    ensureClientForConvertedLead,
    createContractWithSchedule,
    reviseContractSchedule,
    applyContractAdjustment,
    saveClientBillingFromLead,
    updateClientBilling,
    createBill,
    recordPayment,
    editPayment,
    markBillPaid,
    toggleAutoRenewal,
    completeRenewal,
    acknowledgeNotification,
    sendReminderToBell,
  };
}
