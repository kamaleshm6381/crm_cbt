"use client";

import { Suspense } from "react";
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
        "flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed && "justify-center px-0",
      )}
    >
      <div
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6C5DD3] to-[#8F7FF8] text-xs font-bold tracking-tight text-white shadow-[0_6px_18px_rgba(108,93,211,0.45)]"
      >
        CB
      </div>
      {!collapsed ? (
        <div className="min-w-0 leading-tight">
          <span className="block truncate font-heading text-sm font-bold tracking-wide text-white">
            {adminBrand.name}
          </span>
          <span className="block truncate text-[11px] font-medium text-white/60">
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

function AdminNavListContent({
  collapsed = false,
  onNavigate,
}: AdminNavListProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className={cn(
        "no-scrollbar flex-1 overflow-y-auto px-3",
        collapsed ? "space-y-4 px-2.5 py-4" : "space-y-3.5 py-3",
      )}
    >
      {adminNavSections.map((section, index) => (
        <div
          key={section.id}
          className={cn(collapsed ? "space-y-2.5" : "space-y-1.5")}
        >
          {!collapsed ? (
            <p className="px-3 pb-1 text-[10px] font-semibold tracking-[0.14em] text-white/45 uppercase">
              {section.label}
            </p>
          ) : index > 0 ? (
            <div className="mx-auto my-2.5 h-px w-7 bg-white/15" />
          ) : null}

          <div className={cn(collapsed ? "space-y-2.5" : "space-y-1")}>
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

export function AdminNavList(props: AdminNavListProps) {
  return (
    <Suspense
      fallback={
        <nav
          aria-label="Admin navigation"
          className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto px-3 py-3"
        />
      }
    >
      <AdminNavListContent {...props} />
    </Suspense>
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
        "hidden md:fixed md:inset-y-3 md:left-3 md:z-40 md:flex md:flex-col overflow-hidden rounded-[26px] border border-white/10 bg-sidebar text-sidebar-foreground shadow-[0_22px_54px_-14px_rgba(17,20,45,0.34)] transition-[width] duration-200 ease-in-out",
        collapsed ? "md:w-[4.5rem]" : "md:w-64",
        className,
      )}
    >
      <AdminBrand collapsed={collapsed} />
      <AdminNavList collapsed={collapsed} />
      <UserProfile user={user} collapsed={collapsed} onLogout={onLogout} />
    </aside>
  );
}

