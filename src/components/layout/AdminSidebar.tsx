"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  adminBrand,
  adminNavSections,
  adminProfilePlaceholder,
  isAdminNavItemActive,
  type AdminUserSummary,
} from "@/config/admin-navigation";
import { cn } from "@/lib/utils";
import { SidebarItem } from "./SidebarItem";
import { UserProfile } from "./UserProfile";

export function AdminBrand({ collapsed = false }: { readonly collapsed?: boolean }) {
  return (
    <Link
      href={"/admin" as Route}
      className={cn(
        "flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed && "justify-center px-0",
      )}
    >
      <div
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold tracking-tight text-primary-foreground"
      >
        CB
      </div>
      {!collapsed ? (
        <div className="min-w-0 leading-tight">
          <span className="block truncate font-heading text-sm font-bold tracking-wide text-foreground">
            {adminBrand.name}
          </span>
          <span className="block truncate text-[11px] font-medium text-muted-foreground">
            {adminBrand.tagline}
          </span>
        </div>
      ) : null}
    </Link>
  );
}

export interface AdminNavListProps {
  readonly collapsed?: boolean;
  readonly onNavigate?: () => void;
}

export function AdminNavList({
  collapsed = false,
  onNavigate,
}: AdminNavListProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
    >
      {adminNavSections.map((section, index) => (
        <div key={section.id} className="space-y-1">
          {!collapsed ? (
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {section.label}
            </p>
          ) : index > 0 ? (
            <div className="mx-auto my-2 h-px w-6 bg-border" />
          ) : null}

          <div className="space-y-0.5">
            {section.items.map((item) => (
              <SidebarItem
                key={item.id}
                item={item}
                isActive={isAdminNavItemActive(item, pathname)}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export interface AdminSidebarProps {
  readonly collapsed?: boolean;
  readonly user?: AdminUserSummary;
  readonly onLogout?: () => void;
  readonly className?: string;
}

export function AdminSidebar({
  collapsed = false,
  user = adminProfilePlaceholder,
  onLogout,
  className,
}: AdminSidebarProps) {
  return (
    <aside
      aria-label="Admin sidebar"
      className={cn(
        "hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col border-r border-border bg-background transition-[width] duration-200 ease-in-out",
        collapsed ? "md:w-16" : "md:w-64",
        className,
      )}
    >
      <AdminBrand collapsed={collapsed} />
      <AdminNavList collapsed={collapsed} />
      <UserProfile user={user} collapsed={collapsed} onLogout={onLogout} />
    </aside>
  );
}

