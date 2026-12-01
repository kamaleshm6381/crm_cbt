import type {
  CALL_OUTCOMES,
  CUSTOMER_STATUSES,
  EMPLOYEE_ROLES,
  FOLLOW_UP_STATUSES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  MEETING_STATUSES,
  PRIORITY_LEVELS,
  QUOTATION_STATUSES,
} from "@/config/constants";
import type { ID, ISODateString } from "./common";

export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type LeadSource = (typeof LEAD_SOURCES)[number];
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];
export type CallOutcome = (typeof CALL_OUTCOMES)[number];
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];
export type MeetingStatus = (typeof MEETING_STATUSES)[number];
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];
export type EmployeeRole = (typeof EMPLOYEE_ROLES)[number];

export interface Employee {
  readonly id: ID;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly role: EmployeeRole;
  readonly territory: string;
  readonly avatarUrl?: string;
  readonly active: boolean;
  readonly monthlyQuota: number;
}

export interface Lead {
  readonly id: ID;
  readonly name: string;
  readonly company: string;
  readonly email: string;
  readonly phone: string;
  readonly status: LeadStatus;
  readonly source: LeadSource;
  readonly priority: PriorityLevel;
  readonly estimatedValue: number;
  readonly assignedToId: ID;
  readonly city: string;
  readonly state: string;
  readonly createdAt: ISODateString;
  readonly updatedAt: ISODateString;
}

export interface Customer {
  readonly id: ID;
  readonly company: string;
  readonly primaryContact: string;
  readonly email: string;
  readonly phone: string;
  readonly status: CustomerStatus;
  readonly industry: string;
  readonly annualContractValue: number;
  readonly accountOwnerId: ID;
  readonly city: string;
  readonly onboardedAt: ISODateString;
}

export interface CallLog {
  readonly id: ID;
  readonly subject: string;
  readonly contactName: string;
  readonly leadId?: ID;
  readonly customerId?: ID;
  readonly ownerId: ID;
  readonly outcome: CallOutcome;
  readonly durationSeconds: number;
  readonly notes: string;
  readonly calledAt: ISODateString;
}

export interface FollowUp {
  readonly id: ID;
  readonly title: string;
  readonly contactName: string;
  readonly leadId?: ID;
  readonly customerId?: ID;
  readonly assignedToId: ID;
  readonly status: FollowUpStatus;
  readonly priority: PriorityLevel;
  readonly dueAt: ISODateString;
  readonly notes?: string;
}

export interface Meeting {
  readonly id: ID;
  readonly title: string;
  readonly contactName: string;
  readonly company: string;
  readonly organizerId: ID;
  readonly status: MeetingStatus;
  readonly location: string;
  readonly startsAt: ISODateString;
  readonly endsAt: ISODateString;
}

export interface QuotationLineItem {
  readonly id: ID;
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
}

export interface Quotation {
  readonly id: ID;
  readonly quoteNumber: string;
  readonly title: string;
  readonly customerName: string;
  readonly leadId?: ID;
  readonly customerId?: ID;
  readonly ownerId: ID;
  readonly status: QuotationStatus;
  readonly items: readonly QuotationLineItem[];
  readonly totalAmount: number;
  readonly validUntil: ISODateString;
  readonly issuedAt: ISODateString;
}

export interface LocationCluster {
  readonly id: ID;
  readonly city: string;
  readonly state: string;
  readonly country: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly activeLeadsCount: number;
  readonly activeCustomersCount: number;
  readonly pipelineValue: number;
}

