import { hasModuleAccess, type CrmModule, type CrmRole } from "./permissions";

export type AdminNavIconKey =
  | "layout-dashboard"
  | "users"
  | "user-plus"
  | "phone-call"
  | "calendar-clock"
  | "calendar"
  | "check-circle-2"
  | "user-x"
  | "phone-off"
  | "rotate-ccw"
  | "building-2"
  | "receipt"
  | "bell-ring"
  | "map-pin"
  | "user-cog"
  | "phone"
  | "clock"
  | "kanban"
  | "file-text"
  | "folder-kanban"
  | "bar-chart-3"
  | "bell"
  | "settings";

export interface AdminNavItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: AdminNavIconKey;
  readonly module?: CrmModule;
  readonly exact?: boolean;
  readonly children?: readonly AdminNavItem[];
}

export interface AdminNavSection {
  readonly id: string;
  readonly label: string;
  readonly items: readonly AdminNavItem[];
}

export interface AdminUserSummary {
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly initials: string;
}

export const adminBrand = {
  name: "SCREW CRM",
  tagline: "by Code Blaza Technology",
} as const;

export const adminProfilePlaceholder: AdminUserSummary = {
  name: "Vikramaditya Rao",
  email: "admin@codeblaza.in",
  role: "Administrator",
  initials: "VR",
};

export const adminNavSections: readonly AdminNavSection[] = [
  {
    id: "main-menu",
    label: "WORKSPACE",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/admin",
        icon: "layout-dashboard",
        module: "dashboard",
        exact: true,
      },
      {
        id: "user-management",
        label: "Users & Employees",
        href: "/admin/users",
        icon: "user-cog",
        module: "users",
      },
      {
        id: "departments",
        label: "Departments",
        href: "/admin/departments",
        icon: "building-2",
        module: "departments",
      },
    ],
  },
  {
    id: "sales-operations",
    label: "SALES & OPERATIONS",
    items: [
      {
        id: "sales-lead-management",
        label: "Leads",
        href: "/admin/leads",
        icon: "user-plus",
        module: "leads",
        children: [
          {
            id: "all-leads",
            label: "All Leads",
            href: "/admin/leads",
            icon: "users",
            module: "leads",
            exact: true,
          },
          {
            id: "converted-leads",
            label: "Converted Leads",
            href: "/admin/leads/converted",
            icon: "check-circle-2",
            module: "leads",
          },
          {
            id: "future-leads",
            label: "Future Leads",
            href: "/admin/leads/future",
            icon: "calendar-clock",
            module: "leads",
          },
          {
            id: "not-interested",
            label: "Not Interested",
            href: "/admin/leads/not-interested",
            icon: "user-x",
            module: "leads",
          },
          {
            id: "invalid-leads",
            label: "Invalid Leads",
            href: "/admin/leads/invalid",
            icon: "phone-off",
            module: "leads",
          },
          {
            id: "deleted-leads",
            label: "Deleted History",
            href: "/admin/leads/deleted",
            icon: "rotate-ccw",
            module: "leads",
          },
        ],
      },
      {
        id: "call-management",
        label: "Calls",
        href: "/admin/call-management",
        icon: "phone-call",
        module: "calls",
        children: [
          {
            id: "call-queue",
            label: "New Leads Queue",
            href: "/admin/call-management",
            icon: "phone-call",
            module: "calls",
            exact: true,
          },
          {
            id: "call-history",
            label: "Call History",
            href: "/admin/call-history",
            icon: "phone",
            module: "calls",
          },
        ],
      },
      {
        id: "follow-ups",
        label: "Follow-ups",
        href: "/admin/follow-ups",
        icon: "clock",
        module: "follow_ups",
      },
      {
        id: "meetings",
        label: "Meetings",
        href: "/admin/meetings",
        icon: "calendar",
        module: "meetings",
      },
      {
        id: "meeting-assignments",
        label: "Meeting Assignment Center",
        href: "/admin/meeting-assignments",
        icon: "calendar-clock",
        module: "meeting_assignments",
      },
      {
        id: "approvals",
        label: "Manager Approvals",
        href: "/admin/approvals",
        icon: "check-circle-2",
        module: "approvals",
      },
      {
        id: "field-operations",
        label: "Field Operations",
        href: "/admin/field-operations",
        icon: "map-pin",
        module: "field_operations",
      },
      {
        id: "sales-pipeline",
        label: "Sales Pipeline",
        href: "/admin/sales-pipeline",
        icon: "kanban",
        module: "sales_pipeline",
      },
      {
        id: "location-explorer",
        label: "Location Explorer",
        href: "/admin/location-explorer",
        icon: "map-pin",
        module: "location_explorer",
      },
    ],
  },
  {
    id: "clients-revenue",
    label: "CLIENTS & REVENUE",
    items: [
      {
        id: "clients",
        label: "Clients",
        href: "/admin/clients",
        icon: "building-2",
        module: "clients",
        exact: true,
      },
      {
        id: "confirmed-lifecycle",
        label: "Confirmed Lifecycle",
        href: "/admin/clients/confirmed",
        icon: "check-circle-2",
        module: "clients",
      },
      {
        id: "quotations",
        label: "Quotations",
        href: "/admin/quotations",
        icon: "file-text",
        module: "quotations",
      },
      {
        id: "billing",
        label: "Billing & Invoices",
        href: "/admin/clients/billing",
        icon: "receipt",
        module: "billing",
      },
      {
        id: "renewals",
        label: "Renewals",
        href: "/admin/renewals",
        icon: "rotate-ccw",
        module: "renewals",
      },
      {
        id: "client-alerts",
        label: "Due Alerts",
        href: "/admin/clients/notifications",
        icon: "bell-ring",
        module: "renewals",
      },
    ],
  },
  {
    id: "analytics-system",
    label: "ANALYTICS & SYSTEM",
    items: [
      {
        id: "performance",
        label: "Performance",
        href: "/admin/performance",
        icon: "bar-chart-3",
        module: "performance",
      },
      {
        id: "reports",
        label: "Reports",
        href: "/admin/reports",
        icon: "folder-kanban",
        module: "reports",
      },
      {
        id: "notifications",
        label: "Notifications",
        href: "/admin/notifications",
        icon: "bell",
        module: "notifications",
      },
      {
        id: "settings",
        label: "Settings",
        href: "/admin/settings",
        icon: "settings",
        module: "settings",
      },
    ],
  },
] as const;

export function getVisibleAdminNavSections(
  role?: CrmRole,
): readonly AdminNavSection[] {
  if (!role) {
    return adminNavSections;
  }
  return adminNavSections
    .map((section) => {
      const items = section.items
        .filter((item) => !item.module || hasModuleAccess(role, item.module))
        .map((item) => {
          if (!item.children) {
            return item;
          }
          const visibleChildren = item.children.filter(
            (child) => !child.module || hasModuleAccess(role, child.module),
          );
          return { ...item, children: visibleChildren };
        });
      return { ...section, items };
    })
    .filter((section) => section.items.length > 0);
}

export function flattenNavItems(items: readonly AdminNavItem[]): AdminNavItem[] {
  return items.flatMap((item) =>
    item.children ? [item, ...flattenNavItems(item.children)] : [item],
  );
}

export const adminNavItems: readonly AdminNavItem[] = adminNavSections.flatMap(
  (section) => flattenNavItems(section.items),
);

export interface AdminBreadcrumbSegment {
  readonly label: string;
  readonly href?: string;
}

export interface AdminRouteMeta {
  readonly title: string;
  readonly breadcrumbs: readonly AdminBreadcrumbSegment[];
}

export function isAdminNavItemActive(
  item: Pick<AdminNavItem, "href" | "exact" | "children">,
  pathname: string,
): boolean {
  if (item.children && item.children.length > 0) {
    return item.children.some((child) => isAdminNavItemActive(child, pathname));
  }
  if (!item.href) {
    return false;
  }
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function getAdminRouteMeta(pathname: string): AdminRouteMeta {
  for (const section of adminNavSections) {
    for (const item of section.items) {
      if (item.children) {
        const matchedChild = item.children.find((child) =>
          child.href ? isAdminNavItemActive(child, pathname) : false,
        );
        if (matchedChild) {
          return {
            title: matchedChild.label,
            breadcrumbs: [
              { label: "Screw CRM", href: "/admin" },
              { label: item.label, href: item.href },
              { label: matchedChild.label },
            ],
          };
        }
      }

      if (item.href && isAdminNavItemActive(item, pathname)) {
        if (item.href === "/admin") {
          return {
            title: item.label,
            breadcrumbs: [
              { label: "Screw CRM", href: "/admin" },
              { label: item.label },
            ],
          };
        }

        const remainder = pathname.slice(item.href.length).replace(/^\/+/, "");
        if (!remainder) {
          return {
            title: item.label,
            breadcrumbs: [
              { label: "Screw CRM", href: "/admin" },
              { label: item.label },
            ],
          };
        }

        return {
          title: item.label,
          breadcrumbs: [
            { label: "Screw CRM", href: "/admin" },
            { label: item.label, href: item.href },
            { label: "Details" },
          ],
        };
      }
    }
  }

  return {
    title: "Screw CRM",
    breadcrumbs: [{ label: "Screw CRM", href: "/admin" }],
  };
}
