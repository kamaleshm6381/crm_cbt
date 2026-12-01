export type AdminNavIconKey =
  | "layout-dashboard"
  | "users"
  | "user-plus"
  | "phone-call"
  | "calendar-clock"
  | "calendar"
  | "user-x"
  | "phone-off"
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
  name: "CODE BAZA CRM",
  tagline: "Admin Workspace",
} as const;

export const adminProfilePlaceholder: AdminUserSummary = {
  name: "Aarav Mehta",
  email: "admin@codebazacrm.com",
  role: "Administrator",
  initials: "AM",
};

export const adminNavSections: readonly AdminNavSection[] = [
  {
    id: "main-menu",
    label: "MAIN MENU",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/admin",
        icon: "layout-dashboard",
        exact: true,
      },
      {
        id: "sales-lead-management",
        label: "Sales & Lead Management",
        href: "/admin/leads",
        icon: "users",
        children: [
          {
            id: "all-leads",
            label: "All Leads",
            href: "/admin/leads",
            icon: "users",
            exact: true,
          },
          {
            id: "new-leads",
            label: "New Lead",
            href: "/admin/leads/new",
            icon: "user-plus",
            exact: true,
          },
          {
            id: "call-management",
            label: "Call Management",
            href: "/admin/call-management",
            icon: "phone-call",
          },
          {
            id: "follow-up-management",
            label: "Follow-up Management",
            href: "/admin/follow-ups",
            icon: "clock",
          },
          {
            id: "meeting-scheduled",
            label: "Meeting Scheduled",
            href: "/admin/meetings",
            icon: "calendar",
          },
          {
            id: "not-interested",
            label: "Not Interested",
            href: "/admin/leads/not-interested",
            icon: "user-x",
          },
          {
            id: "invalid-leads",
            label: "Invalid Leads",
            href: "/admin/leads/invalid",
            icon: "phone-off",
          },
        ],
      },
      {
        id: "client-management",
        label: "Client Management",
        href: "/admin/clients",
        icon: "building-2",
        children: [
          {
            id: "all-clients",
            label: "All Clients",
            href: "/admin/clients",
            icon: "users",
            exact: true,
          },
          {
            id: "client-billing",
            label: "Billing & Invoices",
            href: "/admin/clients/billing",
            icon: "receipt",
          },
          {
            id: "client-notifications",
            label: "Monthly & Yearly Alerts",
            href: "/admin/clients/notifications",
            icon: "bell-ring",
          },
        ],
      },
      {
        id: "location-explorer",
        label: "Location Explorer",
        href: "/admin/location-explorer",
        icon: "map-pin",
      },
      {
        id: "employees",
        label: "Employee Management",
        href: "/admin/employees",
        icon: "user-cog",
      },
      {
        id: "sales-pipeline",
        label: "Sales Pipeline",
        href: "/admin/sales-pipeline",
        icon: "kanban",
      },
      {
        id: "quotations",
        label: "Deals & Quotations",
        href: "/admin/quotations",
        icon: "file-text",
      },
      {
        id: "projects",
        label: "Projects & Tasks",
        href: "/admin/projects",
        icon: "folder-kanban",
      },
      {
        id: "reports",
        label: "Reports & Analytics",
        href: "/admin/reports",
        icon: "bar-chart-3",
      },
    ],
  },
  {
    id: "general",
    label: "GENERAL",
    items: [
      {
        id: "notifications",
        label: "Notifications",
        href: "/admin/notifications",
        icon: "bell",
      },
      {
        id: "settings",
        label: "Settings",
        href: "/admin/settings",
        icon: "settings",
      },
    ],
  },
] as const;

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
              { label: "Admin", href: "/admin" },
              { label: item.label, href: "/admin/leads" },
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
              { label: "Admin", href: "/admin" },
              { label: item.label },
            ],
          };
        }

        const remainder = pathname.slice(item.href.length).replace(/^\/+/, "");
        if (!remainder) {
          return {
            title: item.label,
            breadcrumbs: [
              { label: "Admin", href: "/admin" },
              { label: item.label },
            ],
          };
        }

        return {
          title: item.label,
          breadcrumbs: [
            { label: "Admin", href: "/admin" },
            { label: item.label, href: item.href },
            { label: "Details" },
          ],
        };
      }
    }
  }

  if (
    pathname === "/admin/call-history" ||
    pathname.startsWith("/admin/call-history/")
  ) {
    return {
      title: "Call Management",
      breadcrumbs: [
        { label: "Admin", href: "/admin" },
        { label: "Sales & Lead Management", href: "/admin/leads" },
        { label: "Call Management" },
      ],
    };
  }

  return {
    title: "Admin",
    breadcrumbs: [{ label: "Admin", href: "/admin" }],
  };
}

