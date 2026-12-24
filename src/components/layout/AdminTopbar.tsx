"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Building2,
  ChevronDown,
  Compass,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
  Users,
  X,
} from "lucide-react";
import { SearchInput } from "@/components/common/search-input";
import { StatusBadge } from "@/components/common/status-badge";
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
  adminNavItems,
  adminProfilePlaceholder,
  type AdminUserSummary,
} from "@/config/admin-navigation";
import { leadManagementLeads } from "@/data/leads";
import type { ClientWorkspaceStoreData } from "@/features/clients/types/client.types";
import type { LeadManagementStoreData } from "@/features/leads/types/lead.types";
import { cn } from "@/lib/utils";
import {
  CLIENTS_WORKSPACE_KEY,
  LEADS_WORKSPACE_KEY,
} from "@/lib/workspace-keys";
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

const subscribeToScroll = (onStoreChange: () => void) => {
  window.addEventListener("scroll", onStoreChange, { passive: true });
  return () => window.removeEventListener("scroll", onStoreChange);
};

const getIsScrolledSnapshot = () => window.scrollY > 4;
const getIsScrolledServerSnapshot = () => false;

interface QuickSearchEntry {
  readonly id: string;
  readonly kind: "Page" | "Lead" | "Client";
  readonly title: string;
  readonly subtitle: string;
  readonly badge?: string;
  readonly href: string;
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
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const isScrolled = useSyncExternalStore(
    subscribeToScroll,
    getIsScrolledSnapshot,
    getIsScrolledServerSnapshot,
  );

  const notifications = useNotificationStore((state) => state.notifications);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllRead = useNotificationStore((state) => state.markAllRead);
  const clearNotifications = useNotificationStore(
    (state) => state.clearNotifications,
  );

  const liveUnreadCount = notifications.filter((item) => !item.read).length;
  const unreadCount = unreadNotifications ?? liveUnreadCount;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const input = searchContainerRef.current?.querySelector("input");
        input?.focus();
        setSearchOpen(true);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const searchResults = useMemo<readonly QuickSearchEntry[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return [];
    }

    const results: QuickSearchEntry[] = [];

    for (const navItem of adminNavItems) {
      if (navItem.children && navItem.children.length > 0) {
        continue;
      }
      if (navItem.label.toLowerCase().includes(q)) {
        results.push({
          id: `nav-${navItem.id}`,
          kind: "Page",
          title: navItem.label,
          subtitle: navItem.href,
          href: navItem.href,
        });
      }
    }

    const leadsStore =
      queryClient.getQueryData<LeadManagementStoreData>(LEADS_WORKSPACE_KEY);
    const leadsList = leadsStore?.leads ?? leadManagementLeads;
    for (const lead of leadsList) {
      const hay = [
        lead.id,
        lead.businessName,
        lead.contactPerson,
        lead.phone,
        lead.town,
      ]
        .join(" ")
        .toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `lead-${lead.id}`,
          kind: "Lead",
          title: lead.businessName,
          subtitle: `${lead.id} · ${lead.contactPerson} · ${lead.phone}`,
          badge: lead.status,
          href: `/admin/leads?leadId=${lead.id}`,
        });
      }
      if (results.length >= 10) {
        break;
      }
    }

    const clientsStore = queryClient.getQueryData<ClientWorkspaceStoreData>(
      CLIENTS_WORKSPACE_KEY,
    );
    const clientsList = clientsStore?.clients ?? [];
    for (const client of clientsList) {
      const hay = [
        client.id,
        client.businessName,
        client.contactPerson,
        client.phone,
      ]
        .join(" ")
        .toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `client-${client.id}`,
          kind: "Client",
          title: client.businessName,
          subtitle: `${client.id} · ${client.contactPerson} · ${client.phone}`,
          badge: client.paymentStatus,
          href: `/admin/clients/${client.id}`,
        });
      }
      if (results.length >= 14) {
        break;
      }
    }

    return results.slice(0, 8);
  }, [queryClient, searchQuery]);

  const navigateSearchResult = (href: string) => {
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setSearchQuery("");
    router.push(href as Route);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-30 bg-background pt-3 pb-2.5 transition-[margin-left,padding-left] duration-200 ease-in-out after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-4 after:h-4 after:bg-gradient-to-b after:from-background after:via-background/80 after:to-transparent after:transition-opacity after:duration-200",
        isScrolled ? "after:opacity-100" : "after:opacity-0",
        sidebarCollapsed
          ? "md:-ml-[5.75rem] md:pl-[5.75rem]"
          : "md:-ml-[17.5rem] md:pl-[17.5rem]",
        className,
      )}
    >
      <div className="mx-auto flex h-11 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation menu"
            className="size-10 shrink-0 rounded-full border border-border/50 bg-surface text-foreground shadow-card hover:bg-surface-subtle md:hidden"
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
            className="hidden size-10 shrink-0 rounded-full border border-border/50 bg-surface text-muted-foreground shadow-card hover:bg-surface-subtle hover:text-foreground md:inline-flex"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>

        <div className="flex items-center gap-2.5">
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
                  className="relative size-10 rounded-full border border-border/50 bg-surface text-muted-foreground shadow-card hover:bg-surface-subtle hover:text-foreground"
                />
              }
            >
              <Bell className="size-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 size-2 rounded-full bg-primary ring-2 ring-surface"
                />
              ) : null}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 rounded-2xl">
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
                  No recent updates yet. Actions in Leads and Client Management
                  will appear here.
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
                  onClick={() =>
                    router.push("/admin/clients/notifications" as Route)
                  }
                  className="text-xs font-medium text-primary"
                >
                  Renewal &amp; Due Alerts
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
                  className="h-10 gap-2 rounded-full border border-border/50 bg-surface pl-1.5 pr-2.5 shadow-card hover:bg-surface-subtle"
                />
              }
            >
              <Avatar className="size-7 border border-border/60">
                <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                  {user.initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left lg:block">
                <p className="text-xs leading-none font-medium text-foreground">
                  {user.name}
                </p>
                <p className="mt-0.5 text-[10px] leading-none text-muted-foreground">
                  {user.role}
                </p>
              </div>
              <ChevronDown
                className="hidden size-3.5 text-muted-foreground sm:block"
                aria-hidden="true"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-2xl">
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
    </header>
  );
}
