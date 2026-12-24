export const CLIENT_LIFECYCLE_MILESTONE_KEYS = [
  "CLIENT_CONFIRMED",
  "REQUIREMENT_RECEIVED",
  "QUOTATION_SENT",
  "TERMS_SIGNED",
  "INVOICE_GENERATED",
  "PAYMENT_HISTORY",
  "FINAL_DEPLOYMENT",
] as const;

export type ClientLifecycleMilestoneKey =
  (typeof CLIENT_LIFECYCLE_MILESTONE_KEYS)[number];

export const CLIENT_LIFECYCLE_STATUSES = [
  "CONFIRMED",
  "QUOTATION_PENDING",
  "QUOTATION_SENT",
  "TERMS_PENDING",
  "TERMS_SIGNED",
  "INVOICE_PENDING",
  "INVOICED",
  "PAYMENT_PENDING",
  "PARTIALLY_PAID",
  "FULLY_PAID",
  "DEPLOYMENT_PENDING",
  "DEPLOYMENT_IN_PROGRESS",
  "DEPLOYED",
  "ON_HOLD",
  "CANCELLED",
] as const;

export type ClientLifecycleStatus =
  (typeof CLIENT_LIFECYCLE_STATUSES)[number];

export const LIFECYCLE_PAYMENT_STATUSES = [
  "UNPAID",
  "PARTIALLY_PAID",
  "FULLY_PAID",
  "OVERDUE",
  "REFUNDED",
] as const;

export type LifecyclePaymentStatus =
  (typeof LIFECYCLE_PAYMENT_STATUSES)[number];

export const REQUIREMENT_STATUSES = [
  "NOT_RECEIVED",
  "RECEIVED",
  "UNDER_REVIEW",
  "CLARIFICATION_REQUIRED",
  "APPROVED",
  "ON_HOLD",
] as const;

export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];

export const DEPLOYMENT_STATUSES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "READY_FOR_DEPLOYMENT",
  "DEPLOYED",
  "DEPLOYMENT_FAILED",
  "ON_HOLD",
] as const;

export type DeploymentStatus = (typeof DEPLOYMENT_STATUSES)[number];

export type MilestoneCompletionStatus = "PENDING" | "COMPLETED" | "OVERRIDDEN";

export interface MilestoneStepRecord {
  readonly key: ClientLifecycleMilestoneKey;
  readonly date?: string;
  readonly status: MilestoneCompletionStatus;
  readonly responsibleEmployeeId?: string;
  readonly responsibleEmployeeName?: string;
  readonly updatedAt?: string;
  readonly notes?: string;
  readonly documentRef?: string;
  readonly overrideReason?: string;
}

export interface ClientRequirementDetails {
  readonly requirementReceivedDate?: string;
  readonly requirementSubmittedBy?: string;
  readonly requirementAssignedTo?: string;
  readonly requirementSummary?: string;
  readonly detailedRequirements?: string;
  readonly requiredServices?: string;
  readonly technicalRequirements?: string;
  readonly expectedDeliveryDate?: string;
  readonly priority: "Low" | "Medium" | "High" | "Urgent";
  readonly requirementStatus: RequirementStatus;
  readonly supportingDocRefs?: string;
  readonly updatedBy?: string;
  readonly updatedAt?: string;
}

export interface ClientDeploymentDetails {
  readonly plannedDeploymentDate?: string;
  readonly actualDeploymentDate?: string;
  readonly deploymentStatus: DeploymentStatus;
  readonly deployedVersion?: string;
  readonly deploymentEnvironment?: string;
  readonly deploymentNotes?: string;
  readonly responsibleEmployeeId?: string;
  readonly responsibleEmployeeName?: string;
  readonly verifiedBy?: string;
  readonly verificationDate?: string;
}

export interface ClientLifecycleAuditEntry {
  readonly id: string;
  readonly clientId: string;
  readonly fieldChanged: string;
  readonly previousValue: string;
  readonly newValue: string;
  readonly updatedBy: string;
  readonly updatedAt: string;
  readonly reason: string;
}

export interface ClientLifecycleRecord {
  readonly id: string;
  readonly clientId: string;
  readonly leadId: string;
  readonly clientName: string;
  readonly leadCreatorId?: string;
  readonly salesEmployeeId?: string;
  readonly confirmedDate: string;
  readonly lifecycleStatus: ClientLifecycleStatus;
  readonly milestones: Record<ClientLifecycleMilestoneKey, MilestoneStepRecord>;
  readonly requirement: ClientRequirementDetails;
  readonly deployment: ClientDeploymentDetails;
  readonly lastUpdatedBy: string;
  readonly lastUpdatedAt: string;
  readonly auditHistory: readonly ClientLifecycleAuditEntry[];
  readonly softDeleted?: boolean;
}

export interface ClientPaymentSummary {
  readonly totalInvoiceAmountInr: number;
  readonly totalPaidAmountInr: number;
  readonly outstandingBalanceInr: number;
  readonly paymentStatus: LifecyclePaymentStatus;
  readonly transactionCount: number;
}
