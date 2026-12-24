import type {
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import {
  CLIENT_LIFECYCLE_MILESTONE_KEYS,
  type ClientDeploymentDetails,
  type ClientLifecycleAuditEntry,
  type ClientLifecycleMilestoneKey,
  type ClientLifecycleRecord,
  type ClientLifecycleStatus,
  type ClientPaymentSummary,
  type ClientRequirementDetails,
  type MilestoneStepRecord,
} from "../types/lifecycle.types";

export const MILESTONE_LABELS: Record<ClientLifecycleMilestoneKey, string> = {
  CLIENT_CONFIRMED: "1. Client Confirmed Date",
  REQUIREMENT_RECEIVED: "2. Requirement Received Date",
  QUOTATION_SENT: "3. Quotation Sent Date",
  TERMS_SIGNED: "4. Terms & Conditions Signed Date",
  INVOICE_GENERATED: "5. Invoice Generated Date",
  PAYMENT_HISTORY: "6. Payment History",
  FINAL_DEPLOYMENT: "7. Final Deployment Date",
};

export function createInitialLifecycleRecord(params: {
  readonly client: ClientRecord;
  readonly leadCreatorId?: string;
  readonly actorName: string;
  readonly confirmedDate?: string;
}): ClientLifecycleRecord {
  const now = new Date().toISOString();
  const confirmedDate = params.confirmedDate ?? now.slice(0, 10);

  const milestones: Record<ClientLifecycleMilestoneKey, MilestoneStepRecord> = {
    CLIENT_CONFIRMED: {
      key: "CLIENT_CONFIRMED",
      date: confirmedDate,
      status: "COMPLETED",
      responsibleEmployeeId: params.client.assignedEmployeeId,
      responsibleEmployeeName: params.actorName,
      updatedAt: now,
      notes: "Lead conversion approved by Sales Manager.",
    },
    REQUIREMENT_RECEIVED: { key: "REQUIREMENT_RECEIVED", status: "PENDING" },
    QUOTATION_SENT: { key: "QUOTATION_SENT", status: "PENDING" },
    TERMS_SIGNED: { key: "TERMS_SIGNED", status: "PENDING" },
    INVOICE_GENERATED: { key: "INVOICE_GENERATED", status: "PENDING" },
    PAYMENT_HISTORY: { key: "PAYMENT_HISTORY", status: "PENDING" },
    FINAL_DEPLOYMENT: { key: "FINAL_DEPLOYMENT", status: "PENDING" },
  };

  return {
    id: `LC-${params.client.id}`,
    clientId: params.client.id,
    leadId: params.client.leadId,
    clientName: params.client.businessName,
    leadCreatorId: params.leadCreatorId,
    salesEmployeeId: params.client.assignedEmployeeId,
    confirmedDate,
    lifecycleStatus: "CONFIRMED",
    milestones,
    requirement: {
      priority:
        (params.client.priority as ClientRequirementDetails["priority"]) ||
        "Medium",
      requirementStatus: "NOT_RECEIVED",
      requiredServices: params.client.requiredService,
    },
    deployment: {
      deploymentStatus: "NOT_STARTED",
    },
    lastUpdatedBy: params.actorName,
    lastUpdatedAt: now,
    auditHistory: [
      {
        id: `AUD-${Date.now()}`,
        clientId: params.client.id,
        fieldChanged: "LIFECYCLE_INITIALIZED",
        previousValue: "NONE",
        newValue: `CONFIRMED (${confirmedDate})`,
        updatedBy: params.actorName,
        updatedAt: now,
        reason: "Client conversion approved and lifecycle initialized.",
      },
    ],
  };
}

export function validateMilestoneUpdate(params: {
  readonly record: ClientLifecycleRecord;
  readonly milestoneKey: ClientLifecycleMilestoneKey;
  readonly allowOverride?: boolean;
  readonly overrideReason?: string;
}): { readonly ok: boolean; readonly error?: string } {
  const idx = CLIENT_LIFECYCLE_MILESTONE_KEYS.indexOf(params.milestoneKey);
  if (idx <= 0) {
    return { ok: true };
  }

  const prevKey = CLIENT_LIFECYCLE_MILESTONE_KEYS[idx - 1]!;
  const prevStep = params.record.milestones[prevKey];
  if (prevStep.status === "PENDING") {
    if (params.allowOverride) {
      if (!params.overrideReason || params.overrideReason.trim().length < 4) {
        return {
          ok: false,
          error: "Enter an override reason (4+ chars) to bypass previous milestone.",
        };
      }
      return { ok: true };
    }
    return {
      ok: false,
      error: `Complete "${MILESTONE_LABELS[prevKey]}" before marking "${MILESTONE_LABELS[params.milestoneKey]}" completed (or record an authorized override).`,
    };
  }
  return { ok: true };
}

export function updateMilestoneStep(params: {
  readonly records: readonly ClientLifecycleRecord[];
  readonly clientId: string;
  readonly milestoneKey: ClientLifecycleMilestoneKey;
  readonly date: string;
  readonly notes?: string;
  readonly documentRef?: string;
  readonly actorName: string;
  readonly actorId?: string;
  readonly allowOverride?: boolean;
  readonly overrideReason?: string;
  readonly nextLifecycleStatus?: ClientLifecycleStatus;
}): {
  readonly ok: boolean;
  readonly error?: string;
  readonly records: readonly ClientLifecycleRecord[];
} {
  const target = params.records.find((r) => r.clientId === params.clientId);
  if (!target) {
    return { ok: false, error: "Client lifecycle record not found.", records: params.records };
  }

  const check = validateMilestoneUpdate({
    record: target,
    milestoneKey: params.milestoneKey,
    allowOverride: params.allowOverride,
    overrideReason: params.overrideReason,
  });
  if (!check.ok) {
    return { ok: false, error: check.error, records: params.records };
  }

  const now = new Date().toISOString();
  const prevStep = target.milestones[params.milestoneKey];
  const updatedStep: MilestoneStepRecord = {
    key: params.milestoneKey,
    date: params.date,
    status: params.allowOverride ? "OVERRIDDEN" : "COMPLETED",
    responsibleEmployeeId: params.actorId ?? prevStep.responsibleEmployeeId,
    responsibleEmployeeName: params.actorName,
    updatedAt: now,
    notes: params.notes?.trim() || prevStep.notes,
    documentRef: params.documentRef?.trim() || prevStep.documentRef,
    overrideReason: params.allowOverride ? params.overrideReason?.trim() : undefined,
  };

  const auditEntry: ClientLifecycleAuditEntry = {
    id: `AUD-${Date.now()}`,
    clientId: target.clientId,
    fieldChanged: `MILESTONE.${params.milestoneKey}`,
    previousValue: prevStep.date ?? "PENDING",
    newValue: `${params.date} (${updatedStep.status})`,
    updatedBy: params.actorName,
    updatedAt: now,
    reason:
      params.overrideReason?.trim() ||
      params.notes?.trim() ||
      `Updated ${MILESTONE_LABELS[params.milestoneKey]}`,
  };

  const nextStatus: ClientLifecycleStatus =
    params.nextLifecycleStatus ??
    (params.milestoneKey === "QUOTATION_SENT"
      ? "QUOTATION_SENT"
      : params.milestoneKey === "TERMS_SIGNED"
        ? "TERMS_SIGNED"
        : params.milestoneKey === "INVOICE_GENERATED"
          ? "INVOICED"
          : target.lifecycleStatus);

  const nextRecords = params.records.map((r) =>
    r.clientId === target.clientId
      ? {
          ...r,
          lifecycleStatus: nextStatus,
          milestones: {
            ...r.milestones,
            [params.milestoneKey]: updatedStep,
          },
          lastUpdatedBy: params.actorName,
          lastUpdatedAt: now,
          auditHistory: [auditEntry, ...r.auditHistory],
        }
      : r,
  );

  return { ok: true, records: nextRecords };
}

export function updateClientRequirement(params: {
  readonly records: readonly ClientLifecycleRecord[];
  readonly clientId: string;
  readonly requirement: ClientRequirementDetails;
  readonly actorName: string;
  readonly actorId?: string;
  readonly reason: string;
}): readonly ClientLifecycleRecord[] {
  const now = new Date().toISOString();
  return params.records.map((r) => {
    if (r.clientId !== params.clientId) return r;
    const prevDate = r.requirement.requirementReceivedDate ?? "PENDING";
    const newDate = params.requirement.requirementReceivedDate;
    const updatedMilestone: MilestoneStepRecord = newDate
      ? {
          key: "REQUIREMENT_RECEIVED",
          date: newDate,
          status: "COMPLETED",
          responsibleEmployeeId: params.actorId ?? r.salesEmployeeId,
          responsibleEmployeeName: params.actorName,
          updatedAt: now,
          notes: params.requirement.requirementSummary,
          documentRef: params.requirement.supportingDocRefs,
        }
      : r.milestones.REQUIREMENT_RECEIVED;

    const audit: ClientLifecycleAuditEntry = {
      id: `AUD-${Date.now()}`,
      clientId: r.clientId,
      fieldChanged: "REQUIREMENT_RECEIVED",
      previousValue: `${prevDate} (${r.requirement.requirementStatus})`,
      newValue: `${newDate ?? "PENDING"} (${params.requirement.requirementStatus})`,
      updatedBy: params.actorName,
      updatedAt: now,
      reason: params.reason || "Requirement tracking updated",
    };

    return {
      ...r,
      milestones: {
        ...r.milestones,
        REQUIREMENT_RECEIVED: updatedMilestone,
      },
      requirement: {
        ...params.requirement,
        updatedBy: params.actorName,
        updatedAt: now,
      },
      lastUpdatedBy: params.actorName,
      lastUpdatedAt: now,
      auditHistory: [audit, ...r.auditHistory],
    };
  });
}

export function updateClientDeployment(params: {
  readonly records: readonly ClientLifecycleRecord[];
  readonly clientId: string;
  readonly deployment: ClientDeploymentDetails;
  readonly actorName: string;
  readonly reason: string;
  readonly allowOverride?: boolean;
}): {
  readonly ok: boolean;
  readonly error?: string;
  readonly records: readonly ClientLifecycleRecord[];
} {
  const target = params.records.find((r) => r.clientId === params.clientId);
  if (!target) {
    return { ok: false, error: "Client lifecycle not found.", records: params.records };
  }

  if (
    params.deployment.deploymentStatus === "DEPLOYED" &&
    !params.deployment.actualDeploymentDate
  ) {
    return {
      ok: false,
      error: "Actual Deployment Date is required when marking DEPLOYED.",
      records: params.records,
    };
  }

  const now = new Date().toISOString();
  const prevStatus = target.deployment.deploymentStatus;
  const isDeployed = params.deployment.deploymentStatus === "DEPLOYED";

  const nextMilestone: MilestoneStepRecord = isDeployed
    ? {
        key: "FINAL_DEPLOYMENT",
        date: params.deployment.actualDeploymentDate,
        status: params.allowOverride ? "OVERRIDDEN" : "COMPLETED",
        responsibleEmployeeId: params.deployment.responsibleEmployeeId,
        responsibleEmployeeName:
          params.deployment.responsibleEmployeeName ?? params.actorName,
        updatedAt: now,
        notes: params.deployment.deploymentNotes,
      }
    : target.milestones.FINAL_DEPLOYMENT;

  const audit: ClientLifecycleAuditEntry = {
    id: `AUD-${Date.now()}`,
    clientId: target.clientId,
    fieldChanged: "DEPLOYMENT",
    previousValue: `${prevStatus} (${target.deployment.actualDeploymentDate ?? "Pending"})`,
    newValue: `${params.deployment.deploymentStatus} (${params.deployment.actualDeploymentDate ?? "Pending"})`,
    updatedBy: params.actorName,
    updatedAt: now,
    reason: params.reason || "Deployment tracking updated",
  };

  const nextLifecycleStatus: ClientLifecycleStatus = isDeployed
    ? "DEPLOYED"
    : params.deployment.deploymentStatus === "IN_PROGRESS"
      ? "DEPLOYMENT_IN_PROGRESS"
      : params.deployment.deploymentStatus === "ON_HOLD"
        ? "ON_HOLD"
        : target.lifecycleStatus;

  const nextRecords = params.records.map((r) =>
    r.clientId === target.clientId
      ? {
          ...r,
          lifecycleStatus: nextLifecycleStatus,
          milestones: {
            ...r.milestones,
            FINAL_DEPLOYMENT: nextMilestone,
          },
          deployment: params.deployment,
          lastUpdatedBy: params.actorName,
          lastUpdatedAt: now,
          auditHistory: [audit, ...r.auditHistory],
        }
      : r,
  );

  return { ok: true, records: nextRecords };
}

export function computeClientPaymentSummary(
  clientId: string,
  bills: readonly ClientBillRecord[],
  payments: readonly ClientPaymentRecord[],
): ClientPaymentSummary {
  const validBills = bills.filter(
    (b) => b.clientId === clientId && !b.isPreservedHistorical,
  );
  const validPayments = payments.filter((p) => p.clientId === clientId);

  const totalInvoiceAmountInr = validBills.reduce(
    (sum, b) => sum + b.amountInr,
    0,
  );
  const totalPaidAmountInr = validPayments.reduce(
    (sum, p) => sum + p.paidAmountInr,
    0,
  );
  const outstandingBalanceInr = Math.max(
    0,
    totalInvoiceAmountInr - totalPaidAmountInr,
  );

  const hasOverdue = validBills.some(
    (b) => b.status === "OVERDUE" && b.balanceInr > 0,
  );

  const paymentStatus: ClientPaymentSummary["paymentStatus"] =
    totalInvoiceAmountInr > 0 && totalPaidAmountInr >= totalInvoiceAmountInr
      ? "FULLY_PAID"
      : hasOverdue
        ? "OVERDUE"
        : totalPaidAmountInr > 0
          ? "PARTIALLY_PAID"
          : "UNPAID";

  return {
    totalInvoiceAmountInr,
    totalPaidAmountInr,
    outstandingBalanceInr,
    paymentStatus,
    transactionCount: validPayments.length,
  };
}

export function isDuplicatePaymentReference(
  payments: readonly ClientPaymentRecord[],
  referenceNo: string,
  excludePaymentId?: string,
): boolean {
  const trimmed = referenceNo.trim().toLowerCase();
  if (!trimmed) return false;
  return payments.some(
    (p) =>
      p.id !== excludePaymentId &&
      (p.referenceNo ?? "").trim().toLowerCase() === trimmed,
  );
}
