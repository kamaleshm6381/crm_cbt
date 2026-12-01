import {
  adminNavSections,
  type AdminNavIconKey,
} from "./admin-navigation";

export type NavIconKey = AdminNavIconKey | "building-2";

export interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: NavIconKey;
  readonly description?: string;
  readonly exact?: boolean;
  readonly children?: readonly NavItem[];
}

export interface NavGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly NavItem[];
}

export const adminNavigationGroups: readonly NavGroup[] = adminNavSections;

export const employeeNavigationGroups: readonly NavGroup[] = [
  {
    id: "workspace",
    label: "My Workspace",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/employee",
        icon: "layout-dashboard",
        description: "Daily pipeline targets and activity summary",
      },
      {
        id: "leads",
        label: "My Leads",
        href: "/employee/leads",
        icon: "users",
        description: "Assigned prospects and qualification queue",
      },
    ],
  },
  {
    id: "activities",
    label: "Daily Activities",
    items: [
      {
        id: "calls",
        label: "Calls",
        href: "/employee/calls",
        icon: "phone",
        description: "Log and review customer calls",
      },
      {
        id: "follow-ups",
        label: "Follow-ups",
        href: "/employee/follow-ups",
        icon: "clock",
        description: "Pending follow-up reminders",
      },
      {
        id: "quotations",
        label: "Quotations",
        href: "/employee/quotations",
        icon: "file-text",
        description: "Prepare and send client quotes",
      },
    ],
  },
] as const;

export const navigationGroups = adminNavigationGroups;
