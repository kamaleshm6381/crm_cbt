import { leadManagementLeads } from "@/data/leads";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import {
  formatLeadLocation,
  getLocalDateInputValue,
} from "@/features/leads/utils/lead-helpers";
import type {
  BillingCycle,
  ClientActivityLogRecord,
  ClientBillRecord,
  ClientContractRecord,
  ClientRecord,
  ClientRenewalRecord,
  ClientWorkspaceStoreData,
  PaymentScheduleStageRecord,
} from "../types/client.types";
import {
  addMonthsIso,
  addYearsIso,
  calculateNextDueDate,
  getDefaultReminderDays,
  getNextBillId,
  getNextClientId,
  getNextContractId,
  normalizeBillRecord,
} from "./client-finance.utils";

export * from "./client-finance.utils";

export const CLIENT_STORE_VERSION = 2;

export function buildDefaultClientFromLead(
  lead: LeadRecord,
  existingClients: readonly ClientRecord[],
): ClientRecord {
  const today = getLocalDateInputValue();
  const nowIso = new Date().toISOString();
  const cycle: BillingCycle = "MONTHLY";
  const contractEnd = addYearsIso(today, 1);

  return {
    id: getNextClientId(existingClients),
    leadId: lead.id,
    businessName: lead.businessName,
    businessCategory: lead.businessCategory,
    contactPerson: lead.contactPerson || "Owner / Manager",
    phone: lead.phone,
    alternatePhone: lead.alternatePhone,
    district: lead.district,
    town: lead.town,
    area: lead.area,
    state: lead.state,
    pincode: lead.pincode,
    fullAddress: lead.fullAddress,
    googleMapsUrl: lead.googleMapsUrl,
    websiteUrl: lead.websiteUrl,
    instagramUrl: lead.instagramUrl,
    source: lead.source,
    locationLabel: formatLeadLocation(lead),
    requiredService: lead.requiredService,
    priority: lead.priority,
    assignedEmployeeId: lead.assignedEmployeeId,
    billingCycle: cycle,
    billAmountInr: 45000,
    billingStartDate: today,
    contractEndDate: contractEnd,
    nextDueDate: calculateNextDueDate(today, cycle),
    nextRenewalDate: contractEnd,
    autoRenewalEnabled: true,
    yearlyRenewalAmountInr: 45000,
    paymentStatus: "PENDING",
    status: "ACTIVE",
    reminderDaysBefore: getDefaultReminderDays(cycle),
    paymentTerms: "On Receipt / Milestone Schedule",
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

  const clients: ClientRecord[] = [];
  const contracts: ClientContractRecord[] = [];
  const stages: PaymentScheduleStageRecord[] = [];
  const bills: ClientBillRecord[] = [];
  const renewals: ClientRenewalRecord[] = [];
  const activityLogs: ClientActivityLogRecord[] = [];

  convertedLeads.forEach((lead, index) => {
    const startDate = "2026-10-01";
    const endDate = "2027-10-01";
    const renewalDue = "2026-12-18"; // triggers 15-day renewal alert vs Dec 3, 2026
    const clientId = `CL-${2001 + index}`;
    const contractId = `CTR-${3001 + index}`;
    const quotationNumber = `QT-2026-${101 + index}`;
    const totalAmount = 410000;
    const renewalAmount = 120000;

    const client: ClientRecord = {
      id: clientId,
      leadId: lead.id,
      businessName: lead.businessName,
      businessCategory: lead.businessCategory,
      contactPerson: lead.contactPerson || "Owner / Manager",
      phone: lead.phone,
      alternatePhone: lead.alternatePhone,
      district: lead.district,
      town: lead.town,
      area: lead.area,
      state: lead.state,
      pincode: lead.pincode,
      fullAddress: lead.fullAddress,
      googleMapsUrl: lead.googleMapsUrl,
      websiteUrl: lead.websiteUrl,
      instagramUrl: lead.instagramUrl,
      source: lead.source,
      locationLabel: formatLeadLocation(lead),
      requiredService: lead.requiredService,
      priority: lead.priority,
      assignedEmployeeId: lead.assignedEmployeeId,
      activeContractId: contractId,
      billingCycle: "YEARLY",
      billAmountInr: totalAmount,
      billingStartDate: startDate,
      contractEndDate: endDate,
      nextDueDate: addMonthsIso(startDate, 2),
      nextRenewalDate: renewalDue,
      autoRenewalEnabled: true,
      yearlyRenewalAmountInr: renewalAmount,
      paymentStatus: "PARTIAL",
      status: "ACTIVE",
      reminderDaysBefore: 30,
      paymentTerms: "40% Advance, 30% Implementation, 30% Go-Live",
      notes: lead.description,
      convertedAt: lead.updatedAt,
      createdAt: lead.updatedAt,
      updatedAt: lead.updatedAt,
    };

    const contract: ClientContractRecord = {
      id: contractId,
      clientId,
      leadId: lead.id,
      quotationNumber,
      title: `${lead.requiredService} — Enterprise Agreement`,
      serviceDetails:
        lead.description ||
        `${lead.requiredService} full onboarding, workflow setup & annual support.`,
      lineItems: [
        {
          id: `LI-${index + 1}-1`,
          description: `${lead.requiredService} (25-Seat Annual Platform)`,
          quantity: 1,
          unitPriceInr: 290000,
          totalInr: 290000,
        },
        {
          id: `LI-${index + 1}-2`,
          description: "Implementation, Data Migration & Rep Training",
          quantity: 1,
          unitPriceInr: 120000,
          totalInr: 120000,
        },
      ],
      totalQuotationAmountInr: totalAmount,
      authorizedAdjustmentInr: 0,
      paymentPlanType: "CUSTOM_SCHEDULE",
      billingCycle: "YEARLY",
      startDate,
      endDate,
      nextRenewalDate: renewalDue,
      autoRenewalEnabled: true,
      yearlyRenewalAmountInr: renewalAmount,
      renewalCycleNumber: 1,
      paymentTerms: "40% Advance, 30% Implementation, 30% Final Delivery",
      status: "ACTIVE",
      notes: "Converted from lead with approved enterprise quotation.",
      createdAt: lead.updatedAt,
      updatedAt: lead.updatedAt,
    };

    const advanceAmt = 164000;
    const midAmt = 123000;
    const finalAmt = 123000;

    const stageDefs = [
      {
        id: `STG-${4001 + index * 3}`,
        sequence: 1,
        title: "Advance Payment (40%)",
        invoiceType: "ADVANCE" as const,
        amountInr: advanceAmt,
        paidAmountInr: advanceAmt,
        balanceInr: 0,
        dueDate: startDate,
        status: "PAID" as const,
        invNo: `INV-2026-${String(index * 3 + 1).padStart(3, "0")}`,
      },
      {
        id: `STG-${4002 + index * 3}`,
        sequence: 2,
        title: "Development & CRM Setup (30%)",
        invoiceType: "MILESTONE" as const,
        amountInr: midAmt,
        paidAmountInr: 0,
        balanceInr: midAmt,
        dueDate: "2026-11-25",
        status: "OVERDUE" as const,
        invNo: `INV-2026-${String(index * 3 + 2).padStart(3, "0")}`,
      },
      {
        id: `STG-${4003 + index * 3}`,
        sequence: 3,
        title: "Testing & Final Go-Live (30%)",
        invoiceType: "FINAL" as const,
        amountInr: finalAmt,
        paidAmountInr: 0,
        balanceInr: finalAmt,
        dueDate: "2026-12-20",
        status: "PENDING" as const,
        invNo: `INV-2026-${String(index * 3 + 3).padStart(3, "0")}`,
      },
    ];

    let runningPrevPaid = 0;
    stageDefs.forEach((st) => {
      stages.push({
        id: st.id,
        contractId,
        clientId,
        sequence: st.sequence,
        title: st.title,
        invoiceType: st.invoiceType,
        amountInr: st.amountInr,
        paidAmountInr: st.paidAmountInr,
        balanceInr: st.balanceInr,
        dueDate: st.dueDate,
        status: st.status,
        createdAt: lead.updatedAt,
        updatedAt: lead.updatedAt,
      });

      bills.push({
        id: getNextBillId(bills),
        clientId,
        contractId,
        stageId: st.id,
        leadId: lead.id,
        invoiceNumber: st.invNo,
        invoiceType: st.invoiceType,
        title: st.title,
        serviceDescription: contract.title,
        paymentTerms: contract.paymentTerms,
        quotationTotalInr: totalAmount,
        previouslyPaidInr: runningPrevPaid,
        billingCycle: "YEARLY",
        amountInr: st.amountInr,
        paidAmountInr: st.paidAmountInr,
        balanceInr: st.balanceInr,
        billDate: startDate,
        dueDate: st.dueDate,
        paidAt: st.paidAmountInr > 0 ? startDate : undefined,
        status: st.status,
        notes: `${st.title} — ${contract.quotationNumber}`,
        createdAt: lead.updatedAt,
        updatedAt: lead.updatedAt,
      });

      runningPrevPaid += st.paidAmountInr;
    });

    renewals.push({
      id: `REN-${8001 + index}`,
      clientId,
      contractId,
      cycleNumber: 1,
      startDate,
      expiryDate: endDate,
      renewalDueDate: renewalDue,
      renewalAmountInr: renewalAmount,
      status: "UPCOMING",
      notes: "Annual SaaS license & SLA renewal cycle.",
      createdAt: lead.updatedAt,
    });

    activityLogs.push(
      {
        id: `ACT-${9001 + index * 2}`,
        clientId,
        contractId,
        type: "CLIENT_CONVERTED",
        title: "Lead Converted to Client",
        summary: `Transferred full profile from lead ${lead.id} (${lead.businessName}).`,
        actorName: "Aarav Mehta",
        timestamp: lead.updatedAt,
      },
      {
        id: `ACT-${9002 + index * 2}`,
        clientId,
        contractId,
        type: "CONTRACT_CREATED",
        title: `Contract ${quotationNumber} Activated`,
        summary: `Approved quotation ₹4,10,000 with 3 custom milestone stages.`,
        actorName: "Aarav Mehta",
        timestamp: lead.updatedAt,
      },
    );

    clients.push(client);
    contracts.push(contract);
  });

  // Include initial receipt for the paid advance stage on seed client(s)
  const seedPayments = clients.map((client, idx) => {
    const firstBill = bills.find(
      (b) => b.clientId === client.id && b.paidAmountInr > 0,
    );
    return {
      id: `PAY-${7001 + idx}`,
      receiptNumber: `RCPT-2026-${String(idx + 1).padStart(3, "0")}`,
      generatedBillId: firstBill?.id ?? `BILL-${6001 + idx}`,
      generatedInvoiceNumber: firstBill?.invoiceNumber ?? `INV-2026-001`,
      clientId: client.id,
      contractId: client.activeContractId ?? `CTR-${3001 + idx}`,
      stageId: firstBill?.stageId,
      billId: firstBill?.id ?? `BILL-${6001 + idx}`,
      leadId: client.leadId,
      description: firstBill?.title ?? "Advance Payment (40%)",
      billingCycle: client.billingCycle,
      billTotalInr: firstBill?.amountInr ?? 164000,
      paidAmountInr: firstBill?.paidAmountInr ?? 164000,
      totalPaidAfterInr: firstBill?.paidAmountInr ?? 164000,
      balanceAfterInr: 0,
      paymentDate: "2026-10-03",
      dueDate: firstBill?.dueDate ?? "2026-10-01",
      nextDueDate: "2026-11-25",
      paymentMethod: "BANK_TRANSFER" as const,
      status: "PAID" as const,
      referenceNo: `NEFT-99420${idx + 1}`,
      notes: "Kickoff advance received against approved quotation.",
      createdAt: client.createdAt,
      updatedAt: client.createdAt,
    };
  });

  return {
    version: CLIENT_STORE_VERSION,
    clients,
    contracts,
    stages,
    bills,
    payments: seedPayments,
    renewals,
    activityLogs,
    acknowledgedNotificationIds: [],
  };
}

/**
 * Safely upgrades any older v1 localStorage workspace data without data loss.
 */
export function normalizeClientWorkspaceStore(
  value: unknown,
): ClientWorkspaceStoreData | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const candidate = value as Partial<ClientWorkspaceStoreData>;
  if (!Array.isArray(candidate.clients) || !Array.isArray(candidate.bills)) {
    return null;
  }

  const today = getLocalDateInputValue();

  const clients: ClientRecord[] = candidate.clients.map((raw) => {
    const c = raw as Partial<ClientRecord>;
    const start = c.billingStartDate || today;
    const end = c.contractEndDate || addYearsIso(start, 1);
    return {
      id: c.id || "CL-2001",
      leadId: c.leadId || "",
      businessName: c.businessName || "Client",
      businessCategory: c.businessCategory || "Business",
      contactPerson: c.contactPerson || "Owner",
      phone: c.phone || "",
      alternatePhone: c.alternatePhone,
      email: c.email,
      district: c.district || "",
      town: c.town || "",
      area: c.area || "",
      state: c.state,
      pincode: c.pincode,
      fullAddress: c.fullAddress,
      googleMapsUrl: c.googleMapsUrl,
      websiteUrl: c.websiteUrl,
      instagramUrl: c.instagramUrl,
      source: c.source || "CRM Lead",
      locationLabel: c.locationLabel || "",
      requiredService: c.requiredService || "CRM Services",
      priority: c.priority || "Medium",
      assignedEmployeeId: c.assignedEmployeeId,
      activeContractId: c.activeContractId || `CTR-${c.id || "2001"}`,
      billingCycle: c.billingCycle || "MONTHLY",
      billAmountInr: c.billAmountInr ?? 0,
      billingStartDate: start,
      contractEndDate: end,
      nextDueDate: c.nextDueDate || calculateNextDueDate(start, c.billingCycle || "MONTHLY"),
      nextRenewalDate: c.nextRenewalDate || end,
      autoRenewalEnabled:
        typeof c.autoRenewalEnabled === "boolean" ? c.autoRenewalEnabled : true,
      yearlyRenewalAmountInr: c.yearlyRenewalAmountInr ?? c.billAmountInr ?? 0,
      paymentStatus: c.paymentStatus || "PENDING",
      status: c.status || "ACTIVE",
      reminderDaysBefore: c.reminderDaysBefore ?? 30,
      paymentTerms: c.paymentTerms || "Due on due date",
      notes: c.notes,
      convertedAt: c.convertedAt || today,
      createdAt: c.createdAt || today,
      updatedAt: c.updatedAt || today,
    };
  });

  const existingContracts = Array.isArray(candidate.contracts)
    ? candidate.contracts
    : [];

  const contracts: ClientContractRecord[] =
    existingContracts.length > 0
      ? existingContracts
      : clients.map((c, idx) => ({
          id: c.activeContractId || getNextContractId(existingContracts),
          clientId: c.id,
          leadId: c.leadId,
          quotationNumber: `QT-2026-${String(idx + 101).padStart(3, "0")}`,
          title: c.requiredService,
          serviceDetails: c.notes || c.requiredService,
          lineItems: [
            {
              id: `LI-${c.id}-1`,
              description: c.requiredService,
              quantity: 1,
              unitPriceInr: c.billAmountInr,
              totalInr: c.billAmountInr,
            },
          ],
          totalQuotationAmountInr: c.billAmountInr,
          authorizedAdjustmentInr: 0,
          paymentPlanType:
            c.billingCycle === "MONTHLY"
              ? "MONTHLY_INSTALLMENT"
              : "IMMEDIATE_FULL",
          billingCycle: c.billingCycle,
          startDate: c.billingStartDate,
          endDate: c.contractEndDate,
          nextRenewalDate: c.nextRenewalDate,
          autoRenewalEnabled: c.autoRenewalEnabled,
          yearlyRenewalAmountInr: c.yearlyRenewalAmountInr,
          renewalCycleNumber: 1,
          paymentTerms: c.paymentTerms,
          status: "ACTIVE",
          notes: c.notes,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        }));

  const bills = candidate.bills.map(normalizeBillRecord);

  const stages: PaymentScheduleStageRecord[] = Array.isArray(candidate.stages)
    ? candidate.stages
    : bills.map((b, i) => ({
        id: b.stageId || `STG-${4001 + i}`,
        contractId: b.contractId,
        clientId: b.clientId,
        sequence: i + 1,
        title: b.title,
        invoiceType: b.invoiceType,
        amountInr: b.amountInr,
        paidAmountInr: b.paidAmountInr,
        balanceInr: b.balanceInr,
        dueDate: b.dueDate,
        status: b.status,
        notes: b.notes,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
      }));

  const payments = Array.isArray(candidate.payments)
    ? candidate.payments.map((raw) => ({
        ...raw,
        contractId: raw.contractId || `CTR-${raw.clientId}`,
        description: raw.description || `Payment ${raw.receiptNumber}`,
        status:
          raw.status ||
          (raw.balanceAfterInr > 0 ? ("PARTIAL" as const) : ("PAID" as const)),
        updatedAt: raw.updatedAt || raw.createdAt,
      }))
    : [];

  const renewals: ClientRenewalRecord[] = Array.isArray(candidate.renewals)
    ? candidate.renewals
    : clients
        .filter((c) => c.autoRenewalEnabled)
        .map((c, idx) => ({
          id: `REN-${8001 + idx}`,
          clientId: c.id,
          contractId: c.activeContractId || `CTR-${c.id}`,
          cycleNumber: 1,
          startDate: c.billingStartDate,
          expiryDate: c.contractEndDate,
          renewalDueDate: c.nextRenewalDate,
          renewalAmountInr: c.yearlyRenewalAmountInr,
          status: "UPCOMING",
          createdAt: c.createdAt,
        }));

  const activityLogs: ClientActivityLogRecord[] = Array.isArray(
    candidate.activityLogs,
  )
    ? candidate.activityLogs
    : [];

  return {
    version: CLIENT_STORE_VERSION,
    clients,
    contracts,
    stages,
    bills,
    payments,
    renewals,
    activityLogs,
    acknowledgedNotificationIds: Array.isArray(
      candidate.acknowledgedNotificationIds,
    )
      ? candidate.acknowledgedNotificationIds
      : [],
  };
}
