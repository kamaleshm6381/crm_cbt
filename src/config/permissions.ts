export const CRM_ROLES = [
  "ADMIN",
  "SALES_MANAGER",
  "LEAD_GENERATOR",
  "TELECALLER",
  "FIELD_EXECUTIVE",
  "DEPARTMENT_EMPLOYEE",
] as const;

export type CrmRole = (typeof CRM_ROLES)[number];

export const CRM_ROLE_LABELS: Record<CrmRole, string> = {
  ADMIN: "Administrator",
  SALES_MANAGER: "Sales Manager",
  LEAD_GENERATOR: "Lead Generator",
  TELECALLER: "Telecaller",
  FIELD_EXECUTIVE: "Field Executive",
  DEPARTMENT_EMPLOYEE: "Department Specialist",
};

export const CRM_ROLE_HOME_ROUTE: Record<CrmRole, string> = {
  ADMIN: "/admin",
  SALES_MANAGER: "/admin",
  LEAD_GENERATOR: "/admin",
  TELECALLER: "/admin",
  FIELD_EXECUTIVE: "/admin",
  DEPARTMENT_EMPLOYEE: "/admin",
};

export const CRM_PERMISSIONS = [
  "VIEW",
  "CREATE",
  "EDIT",
  "DELETE",
  "ASSIGN",
  "EXPORT",
  "APPROVE",
  "RESTORE",
] as const;

export type CrmPermission = (typeof CRM_PERMISSIONS)[number];

export const DATA_VISIBILITY_SCOPES = [
  "ALL",
  "TEAM",
  "ASSIGNED",
  "OWN",
] as const;

export type DataVisibilityScope = (typeof DATA_VISIBILITY_SCOPES)[number];

export const CRM_MODULES = [
  "dashboard",
  "users",
  "departments",
  "employees",
  "leads",
  "location_explorer",
  "calls",
  "follow_ups",
  "meetings",
  "meeting_assignments",
  "approvals",
  "field_operations",
  "sales_pipeline",
  "clients",
  "quotations",
  "billing",
  "renewals",
  "performance",
  "reports",
  "notifications",
  "settings",
] as const;

export type CrmModule = (typeof CRM_MODULES)[number];

export interface ModulePermissionRule {
  readonly scope: DataVisibilityScope;
  readonly permissions: readonly CrmPermission[];
}

export type RolePermissionMatrix = Record<
  CrmRole,
  Partial<Record<CrmModule, ModulePermissionRule>>
>;

const ALL_PERMS: readonly CrmPermission[] = [
  "VIEW",
  "CREATE",
  "EDIT",
  "DELETE",
  "ASSIGN",
  "EXPORT",
  "APPROVE",
  "RESTORE",
];

export const ROLE_PERMISSION_MATRIX: RolePermissionMatrix = {
  ADMIN: {
    dashboard: { scope: "ALL", permissions: ALL_PERMS },
    users: { scope: "ALL", permissions: ALL_PERMS },
    departments: { scope: "ALL", permissions: ALL_PERMS },
    employees: { scope: "ALL", permissions: ALL_PERMS },
    leads: { scope: "ALL", permissions: ALL_PERMS },
    location_explorer: { scope: "ALL", permissions: ALL_PERMS },
    calls: { scope: "ALL", permissions: ALL_PERMS },
    follow_ups: { scope: "ALL", permissions: ALL_PERMS },
    meetings: { scope: "ALL", permissions: ALL_PERMS },
    meeting_assignments: { scope: "ALL", permissions: ALL_PERMS },
    approvals: { scope: "ALL", permissions: ALL_PERMS },
    field_operations: { scope: "ALL", permissions: ALL_PERMS },
    sales_pipeline: { scope: "ALL", permissions: ALL_PERMS },
    clients: { scope: "ALL", permissions: ALL_PERMS },
    quotations: { scope: "ALL", permissions: ALL_PERMS },
    billing: { scope: "ALL", permissions: ALL_PERMS },
    renewals: { scope: "ALL", permissions: ALL_PERMS },
    performance: { scope: "ALL", permissions: ALL_PERMS },
    reports: { scope: "ALL", permissions: ALL_PERMS },
    notifications: { scope: "ALL", permissions: ALL_PERMS },
    settings: { scope: "ALL", permissions: ALL_PERMS },
  },
  SALES_MANAGER: {
    dashboard: { scope: "TEAM", permissions: ["VIEW", "EXPORT"] },
    employees: { scope: "TEAM", permissions: ["VIEW", "EDIT"] },
    leads: {
      scope: "TEAM",
      permissions: ["VIEW", "CREATE", "EDIT", "ASSIGN", "EXPORT", "APPROVE", "RESTORE"],
    },
    location_explorer: { scope: "TEAM", permissions: ["VIEW", "CREATE"] },
    calls: { scope: "TEAM", permissions: ["VIEW", "CREATE", "EDIT", "EXPORT"] },
    follow_ups: { scope: "TEAM", permissions: ["VIEW", "CREATE", "EDIT", "ASSIGN"] },
    meetings: { scope: "TEAM", permissions: ["VIEW", "CREATE", "EDIT", "ASSIGN", "APPROVE"] },
    meeting_assignments: { scope: "TEAM", permissions: ["VIEW", "CREATE", "EDIT", "ASSIGN", "APPROVE"] },
    approvals: { scope: "TEAM", permissions: ["VIEW", "EDIT", "APPROVE"] },
    field_operations: {
      scope: "TEAM",
      permissions: ["VIEW", "CREATE", "EDIT", "ASSIGN", "APPROVE"],
    },
    sales_pipeline: {
      scope: "TEAM",
      permissions: ["VIEW", "EDIT", "APPROVE", "EXPORT"],
    },
    clients: { scope: "TEAM", permissions: ["VIEW", "CREATE", "EDIT", "ASSIGN", "APPROVE"] },
    quotations: { scope: "TEAM", permissions: ["VIEW", "CREATE", "EDIT", "APPROVE"] },
    billing: { scope: "TEAM", permissions: ["VIEW", "EXPORT"] },
    renewals: { scope: "TEAM", permissions: ["VIEW", "EDIT"] },
    performance: { scope: "TEAM", permissions: ["VIEW", "EDIT", "EXPORT"] },
    reports: { scope: "TEAM", permissions: ["VIEW", "EXPORT"] },
    notifications: { scope: "TEAM", permissions: ["VIEW", "EDIT"] },
  },
  // RULE 3: Lead Generator can create leads only and view own submitted lead progress (read-only)
  LEAD_GENERATOR: {
    dashboard: { scope: "OWN", permissions: ["VIEW"] },
    leads: { scope: "OWN", permissions: ["VIEW", "CREATE"] },
    location_explorer: { scope: "OWN", permissions: ["VIEW", "CREATE"] },
    performance: { scope: "OWN", permissions: ["VIEW"] },
    notifications: { scope: "OWN", permissions: ["VIEW", "EDIT"] },
  },
  // RULE 4 & 5: Telecaller can call, update operational statuses, schedule follow-ups & meetings (cannot assign meeting employee or approve conversions)
  TELECALLER: {
    dashboard: { scope: "ASSIGNED", permissions: ["VIEW"] },
    leads: { scope: "ASSIGNED", permissions: ["VIEW", "EDIT"] },
    calls: { scope: "ASSIGNED", permissions: ["VIEW", "CREATE", "EDIT"] },
    follow_ups: { scope: "ASSIGNED", permissions: ["VIEW", "CREATE", "EDIT"] },
    meetings: { scope: "ASSIGNED", permissions: ["VIEW", "CREATE"] },
    field_operations: { scope: "ASSIGNED", permissions: ["VIEW", "CREATE"] },
    sales_pipeline: { scope: "ASSIGNED", permissions: ["VIEW", "EDIT"] },
    clients: { scope: "ASSIGNED", permissions: ["VIEW"] },
    quotations: { scope: "ASSIGNED", permissions: ["VIEW", "CREATE"] },
    performance: { scope: "OWN", permissions: ["VIEW"] },
    notifications: { scope: "OWN", permissions: ["VIEW", "EDIT"] },
  },
  // RULE 9: Field Executive performs only assigned field operations
  FIELD_EXECUTIVE: {
    dashboard: { scope: "ASSIGNED", permissions: ["VIEW"] },
    leads: { scope: "ASSIGNED", permissions: ["VIEW"] },
    field_operations: { scope: "ASSIGNED", permissions: ["VIEW", "EDIT"] },
    performance: { scope: "OWN", permissions: ["VIEW"] },
    notifications: { scope: "OWN", permissions: ["VIEW", "EDIT"] },
  },
  // RULE 7: Department Meeting Employee accesses assigned meetings & submits meeting reports only
  DEPARTMENT_EMPLOYEE: {
    dashboard: { scope: "ASSIGNED", permissions: ["VIEW"] },
    meetings: { scope: "ASSIGNED", permissions: ["VIEW", "EDIT"] },
    performance: { scope: "OWN", permissions: ["VIEW"] },
    notifications: { scope: "OWN", permissions: ["VIEW", "EDIT"] },
  },
};

export function hasModuleAccess(role: CrmRole, module: CrmModule): boolean {
  const rule = ROLE_PERMISSION_MATRIX[role]?.[module];
  return Boolean(rule && rule.permissions.includes("VIEW"));
}

export function hasPermission(
  role: CrmRole,
  module: CrmModule,
  permission: CrmPermission,
): boolean {
  const rule = ROLE_PERMISSION_MATRIX[role]?.[module];
  return Boolean(rule && rule.permissions.includes(permission));
}

export function getDataVisibilityScope(
  role: CrmRole,
  module: CrmModule,
): DataVisibilityScope {
  return ROLE_PERMISSION_MATRIX[role]?.[module]?.scope ?? "OWN";
}

export const ROUTE_MODULE_MAP: ReadonlyArray<{
  readonly prefix: string;
  readonly module: CrmModule;
}> = [
  { prefix: "/admin/users", module: "users" },
  { prefix: "/admin/departments", module: "departments" },
  { prefix: "/admin/employees", module: "employees" },
  { prefix: "/admin/location-explorer", module: "location_explorer" },
  { prefix: "/admin/call-management", module: "calls" },
  { prefix: "/admin/call-history", module: "calls" },
  { prefix: "/admin/follow-ups", module: "follow_ups" },
  { prefix: "/admin/meeting-assignments", module: "meeting_assignments" },
  { prefix: "/admin/meetings", module: "meetings" },
  { prefix: "/admin/approvals", module: "approvals" },
  { prefix: "/admin/field-operations", module: "field_operations" },
  { prefix: "/admin/sales-pipeline", module: "sales_pipeline" },
  { prefix: "/admin/clients/billing", module: "billing" },
  { prefix: "/admin/clients/notifications", module: "renewals" },
  { prefix: "/admin/clients", module: "clients" },
  { prefix: "/admin/quotations", module: "quotations" },
  { prefix: "/admin/renewals", module: "renewals" },
  { prefix: "/admin/performance", module: "performance" },
  { prefix: "/admin/reports", module: "reports" },
  { prefix: "/admin/notifications", module: "notifications" },
  { prefix: "/admin/settings", module: "settings" },
  { prefix: "/admin/leads", module: "leads" },
  { prefix: "/admin", module: "dashboard" },
];

export function resolveModuleForRoute(pathname: string): CrmModule | null {
  for (const entry of ROUTE_MODULE_MAP) {
    if (
      pathname === entry.prefix ||
      pathname.startsWith(`${entry.prefix}/`)
    ) {
      return entry.module;
    }
  }
  return null;
}

export function canAccessRoute(role: CrmRole, pathname: string): boolean {
  const mod = resolveModuleForRoute(pathname);
  if (!mod) {
    return role === "ADMIN";
  }
  return hasModuleAccess(role, mod);
}
