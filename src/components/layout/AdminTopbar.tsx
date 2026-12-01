"use client";

import { Fragment, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";
import { SearchInput } from "@/components/common/search-input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  adminProfilePlaceholder,
  getAdminRouteMeta,
  type AdminUserSummary,
} from "@/config/admin-navigation";
import { cn } from "@/lib/utils";
import { useNotificationStore } from "@/stores/notification-store";

export interface AdminTopbarProps {
  readonly sidebarCollapsed: boolean;
  readonly onToggleSidebar: () => void;
  readonly onOpenMobileSidebar: () => void;
  readonly user?: AdminUserSummary;
  readonly unreadNotifications?: number;
  readonly onLogout?: () => void;
  readonly className?: string;
}

function formatNotificationTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AdminTopbar({
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileSidebar,
  user = adminProfilePlaceholder,
  unreadNotifications,
  onLogout,
  className,
}: AdminTopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const notifications = useNotificationStore((state) => state.notifications);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllRead = useNotificationStore((state) => state.markAllRead);
  const clearNotifications = useNotificationStore(
    (state) => state.clearNotifications,
  );

  const liveUnreadCount = notifications.filter((item) => !item.read).length;
  const unreadCount = unreadNotifications ?? liveUnreadCount;

  const routeMeta = getAdminRouteMeta(pathname);

  return (
    <header
      className={cn(
        "sticky top-0 z-20 border-b border-border bg-surface",
        className,
      )}
    >
      <div className="flex h-14 items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation menu"
            className="shrink-0 text-foreground md:hidden"
          >
            <Menu className="size-4" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleSidebar}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            className="hidden shrink-0 text-muted-foreground hover:text-foreground md:inline-flex"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden="true" />
            )}
          </Button>

          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex"
            >
              {routeMeta.breadcrumbs.map((crumb, index) => {
                const isLast = index === routeMeta.breadcrumbs.length - 1;
                return (
                  <Fragment key={`${crumb.label}-${index}`}>
                    {index > 0 ? (
                      <ChevronRight
                        className="size-3 shrink-0 text-muted-foreground/70"
                        aria-hidden="true"
                      />
                    ) : null}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href as Route}
                        className="truncate transition-colors hover:text-foreground"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={cn(
                          "truncate",
                          isLast && "font-medium text-foreground",
                        )}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </Fragment>
                );
              })}
            </nav>
            <p className="truncate font-heading text-sm font-semibold text-foreground sm:text-base">
              {routeMeta.title}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SearchInput
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="Search CRM..."
            ariaLabel="Global search"
            className="hidden w-48 sm:flex lg:w-64"
          />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={mobileSearchOpen ? "Close search" : "Open search"}
            aria-expanded={mobileSearchOpen}
            className="text-muted-foreground hover:text-foreground sm:hidden"
          >
            {mobileSearchOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Search className="size-4" aria-hidden="true" />
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={
                    unreadCount > 0
                      ? `Notifications (${unreadCount} unread)`
                      : "Notifications"
                  }
                  className="relative text-muted-foreground hover:text-foreground"
                />
              }
            >
              <Bell className="size-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-surface"
                />
              ) : null}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex items-center justify-between gap-2">
                  <span>Activity Notifications</span>
                  <div className="flex items-center gap-1.5">
                    {unreadCount > 0 ? (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-primary">
                        {unreadCount} new
                      </span>
                    ) : null}
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />

              {notifications.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-muted-foreground">
                  No recent CRUD or call updates yet. Actions in Leads and
                  Location Explorer will appear here.
                </div>
              ) : (
                <div className="max-h-72 divide-y divide-border overflow-y-auto">
                  {notifications.slice(0, 8).map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => {
                        markAsRead(item.id);
                        if (item.actionHref) {
                          router.push(item.actionHref as Route);
                        }
                      }}
                      className={cn(
                        "flex cursor-pointer flex-col items-start gap-1 rounded-none px-3 py-2.5",
                        !item.read && "bg-accent/35",
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          {!item.read ? (
                            <span
                              className="size-1.5 shrink-0 rounded-full bg-primary"
                              aria-hidden="true"
                            />
                          ) : null}
                          <span className="truncate">{item.title}</span>
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                          {formatNotificationTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[11px] text-muted-foreground">
                        {item.message}
                      </p>
                    </DropdownMenuItem>
                  ))}
                </div>
              )}

              <DropdownMenuSeparator />
              <div className="flex items-center justify-between px-2 py-1">
                <DropdownMenuItem
                  onClick={() => router.push("/admin/leads" as Route)}
                  className="text-xs font-medium text-primary"
                >
                  Open Lead Management
                </DropdownMenuItem>
                {notifications.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearNotifications}
                    className="px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    Clear all
                  </button>
                ) : null}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  aria-label="Open admin profile menu"
                  className="h-9 gap-2 px-1.5 hover:bg-surface-subtle sm:px-2"
                />
              }
            >
              <Avatar className="size-7 border border-border">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {user.initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left lg:block">
                <p className="text-xs leading-none font-medium text-foreground">
                  {user.name}
                </p>
                <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">
                  {user.role}
                </p>
              </div>
              <ChevronDown
                className="hidden size-3.5 text-muted-foreground sm:block"
                aria-hidden="true"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <p className="text-sm font-medium text-foreground">
                    {user.name}
                  </p>
                  <p className="text-xs font-normal text-muted-foreground">
                    {user.email}
                  </p>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => router.push("/admin/settings" as Route)}
              >
                <User className="size-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push("/admin/settings" as Route)}
              >
                <Settings className="size-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onLogout}>
                <LogOut className="size-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {mobileSearchOpen ? (
        <div className="border-t border-border bg-surface px-4 py-2.5 sm:hidden">
          <SearchInput
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="Search CRM..."
            ariaLabel="Global search"
            className="w-full"
          />
        </div>
      ) : null}
    </header>
  );
}

