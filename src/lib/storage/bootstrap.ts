"use client";

import {
  SEED_ACTIVITY_LOGS,
  SEED_APPROVAL_REQUESTS,
  SEED_BILLS,
  SEED_CALLS,
  SEED_CLIENT_ACTIVITY_LOGS,
  SEED_CLIENT_LIFECYCLES,
  SEED_CLIENTS,
  SEED_CONTRACTS,
  SEED_DELETED_LEADS,
  SEED_DEPARTMENT_MEETINGS,
  SEED_DEPARTMENTS,
  SEED_EMPLOYEES,
  SEED_FIELD_VISITS,
  SEED_FOLLOW_UPS,
  SEED_LEADS,
  SEED_NOTIFICATIONS,
  SEED_PAYMENTS,
  SEED_PIPELINE_STORE,
  SEED_QUOTATIONS,
  SEED_RENEWALS,
  SEED_SETTINGS,
  SEED_STAGES,
  SEED_TIMELINE,
  SEED_USERS,
} from "@/data/seed-v3";
import type { ClientWorkspaceStoreData } from "@/features/clients/types/client.types";
import type { LeadManagementStoreData } from "@/features/leads/types/lead.types";
import {
  CODE_BLAZA_CRM_DATA_VERSION,
  CRM_V3_STORAGE_KEYS,
  LEGACY_CRM_STORAGE_KEYS,
} from "./keys";
import {
  isBrowserStorageAvailable,
  removeStorageKey,
  writeStorageJson,
} from "./repository";

let hasBootstrappedInTab = false;

export function buildV3LeadsWorkspaceSeed(): LeadManagementStoreData {
  return {
    leads: SEED_LEADS,
    employees: SEED_EMPLOYEES.map((e) => ({
      id: e.id,
      name: e.name,
      role: e.designation,
      territory: e.department,
      phone: e.phone,
      initials: e.initials,
      active: e.status === "ACTIVE",
    })),
    calls: SEED_CALLS,
    followUps: SEED_FOLLOW_UPS,
    meetings: SEED_DEPARTMENT_MEETINGS.map((m) => ({
      id: m.id,
      leadId: m.leadId,
      employeeId: m.assignedEmployeeId ?? m.requestedBy,
      title: m.title,
      meetingDate: m.scheduledDate,
      meetingTime: m.scheduledTime,
      meetingMode: m.meetingMode,
      location: m.location,
      status:
        m.status === "CANCELLED" || m.status === "REJECTED"
          ? "CANCELLED"
          : m.status === "REPORT_SUBMITTED" || m.status === "MANAGER_REVIEWED"
            ? "COMPLETED"
            : m.status === "RESCHEDULED"
              ? "RESCHEDULED"
              : "SCHEDULED",
      notes: m.notes,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    })),
    timeline: SEED_TIMELINE,
    deletedLeads: SEED_DELETED_LEADS,
  };
}

export function buildV3ClientsWorkspaceSeed(): ClientWorkspaceStoreData {
  return {
    version: 3,
    clients: SEED_CLIENTS,
    contracts: SEED_CONTRACTS,
    stages: SEED_STAGES,
    bills: SEED_BILLS,
    payments: SEED_PAYMENTS,
    renewals: SEED_RENEWALS,
    activityLogs: SEED_CLIENT_ACTIVITY_LOGS,
    acknowledgedNotificationIds: [],
  };
}

export function resetAndSeedCrmV3Storage(): void {
  if (!isBrowserStorageAvailable()) {
    return;
  }

  // Remove obsolete CRM v1/v2 keys without touching unrelated browser storage
  for (const legacyKey of LEGACY_CRM_STORAGE_KEYS) {
    removeStorageKey(legacyKey);
  }

  const leadsSeed = buildV3LeadsWorkspaceSeed();
  const clientsSeed = buildV3ClientsWorkspaceSeed();

  writeStorageJson(CRM_V3_STORAGE_KEYS.users, SEED_USERS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.employees, SEED_EMPLOYEES);
  writeStorageJson(CRM_V3_STORAGE_KEYS.departments, SEED_DEPARTMENTS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.leads, leadsSeed);
  writeStorageJson(CRM_V3_STORAGE_KEYS.deletedLeads, SEED_DELETED_LEADS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.calls, SEED_CALLS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.followUps, SEED_FOLLOW_UPS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.meetings, SEED_DEPARTMENT_MEETINGS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.fieldVisits, SEED_FIELD_VISITS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.approvals, SEED_APPROVAL_REQUESTS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.pipeline, SEED_PIPELINE_STORE);
  writeStorageJson(CRM_V3_STORAGE_KEYS.clients, clientsSeed);
  writeStorageJson(CRM_V3_STORAGE_KEYS.clientLifecycle, SEED_CLIENT_LIFECYCLES);
  writeStorageJson(CRM_V3_STORAGE_KEYS.quotations, SEED_QUOTATIONS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.contracts, SEED_CONTRACTS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.billing, SEED_BILLS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.performance, {
    seededAt: new Date().toISOString(),
  });
  writeStorageJson(CRM_V3_STORAGE_KEYS.notifications, SEED_NOTIFICATIONS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.settings, {
    ...SEED_SETTINGS,
    lastDataResetAt: new Date().toISOString(),
  });
  writeStorageJson(CRM_V3_STORAGE_KEYS.activityLogs, SEED_ACTIVITY_LOGS);
  writeStorageJson(CRM_V3_STORAGE_KEYS.version, CODE_BLAZA_CRM_DATA_VERSION);
}

/**
 * Controlled one-time initialization for v3.0.0.
 * Preserves all user changes on subsequent refreshes.
 */
export function ensureCrmV3Bootstrapped(): { readonly didReset: boolean } {
  if (hasBootstrappedInTab || !isBrowserStorageAvailable()) {
    return { didReset: false };
  }
  hasBootstrappedInTab = true;

  try {
    const rawVersion = window.localStorage.getItem(CRM_V3_STORAGE_KEYS.version);
    const currentVersion = rawVersion ? (JSON.parse(rawVersion) as string) : null;
    if (currentVersion === CODE_BLAZA_CRM_DATA_VERSION) {
      return { didReset: false };
    }
  } catch {
    // Version corrupted; fall through to controlled re-seed
  }

  resetAndSeedCrmV3Storage();
  return { didReset: true };
}
