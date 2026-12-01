"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BellRing,
  Building2,
  Calendar,
  CalendarClock,
  ChevronDown,
  Clock,
  FileText,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  MapPin,
  Phone,
  PhoneCall,
  PhoneOff,
  Receipt,
  Settings,
  UserCog,
  UserPlus,
  Users,
  UserX,
  type LucideIcon,
} from "lucide-react";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  isAdminNavItemActive,
  type AdminNavIconKey,
  type AdminNavItem,
} from "@/config/admin-navigation";
import { cn } from "@/lib/utils";

const adminIconMap: Record<AdminNavIconKey, LucideIcon> = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  "user-plus": UserPlus,
  "phone-call": PhoneCall,
  "calendar-clock": CalendarClock,
  calendar: Calendar,
  "user-x": UserX,
  "phone-off": PhoneOff,
  "building-2": Building2,
  receipt: Receipt,
  "bell-ring": BellRing,
  "map-pin": MapPin,
  "user-cog": UserCog,
  phone: Phone,
  clock: Clock,
  kanban: Kanban,
  "file-text": FileText,
  "folder-kanban": FolderKanban,
  "bar-chart-3": BarChart3,
  bell: Bell,
  settings: Settings,
};

export interface SidebarItemProps {
  readonly item: AdminNavItem;
  readonly isActive: boolean;
  readonly collapsed?: boolean;
  readonly onNavigate?: () => void;
}

export function SidebarItem({
  item,
  isActive,
  collapsed = false,
  onNavigate,
}: SidebarItemProps) {
  const pathname = usePathname();
  const Icon = adminIconMap[item.icon];
  const hasChildren = Boolean(item.children && item.children.length > 0);

  const isAnyChildActive = useMemo(() => {
    if (!item.children || item.children.length === 0) {
      return false;
    }
    return item.children.some((child) => isAdminNavItemActive(child, pathname));
  }, [item.children, pathname]);

  const [userToggledOpen, setUserToggledOpen] = useState<boolean | null>(null);
  const isOpen = userToggledOpen !== null ? userToggledOpen : isAnyChildActive;

  // Expandable parent menu item
  if (hasChildren && item.children) {
    if (collapsed) {
      return (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={item.label}
                className={cn(
                  "group relative flex size-9 w-full items-center justify-center rounded-lg text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isAnyChildActive
                    ? "bg-accent font-medium text-primary"
                    : "text-foreground/80 hover:bg-surface-subtle hover:text-foreground",
                )}
              />
            }
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 transition-colors",
                isAnyChildActive
                  ? "text-primary"
                  : "text-muted-foreground group-hover:text-foreground",
              )}
            />
            <span className="sr-only">{item.label}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="right"
            align="start"
            sideOffset={12}
            className="w-56 p-1.5"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2 py-1 text-xs font-semibold text-foreground">
                {item.label}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {item.children.map((child) => {
              const isChildActive = isAdminNavItemActive(child, pathname);
              const ChildIcon = adminIconMap[child.icon];

              return (
                <DropdownMenuItem
                  key={child.id}
                  onClick={onNavigate}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs transition-colors",
                    isChildActive
                      ? "bg-accent font-medium text-primary"
                      : "text-foreground/80 hover:bg-surface-subtle hover:text-foreground",
                  )}
                  render={
                    <Link href={(child.href ?? "/admin") as Route}>
                      <ChildIcon
                        aria-hidden="true"
                        className={cn(
                          "size-3.5 shrink-0",
                          isChildActive
                            ? "text-primary"
                            : "text-muted-foreground",
                        )}
                      />
                      <span>{child.label}</span>
                    </Link>
                  }
                />
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    return (
      <div className="space-y-1">
        <button
          type="button"
          onClick={() =>
            setUserToggledOpen((prev) => {
              const current = prev !== null ? prev : isAnyChildActive;
              return !current;
            })
          }
          aria-expanded={isOpen}
          className={cn(
            "group relative flex h-9 w-full items-center justify-between rounded-lg px-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring select-none",
            isAnyChildActive
              ? "bg-accent/40 font-medium text-foreground"
              : "font-normal text-foreground/80 hover:bg-surface-subtle hover:text-foreground",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <Icon
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 transition-colors",
                isAnyChildActive
                  ? "text-primary"
                  : "text-muted-foreground group-hover:text-foreground",
              )}
            />
            <span className="truncate">{item.label}</span>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-in-out",
              isOpen && "rotate-180 text-foreground",
            )}
          />
        </button>

        {/* Smooth Expand/Collapse Container */}
        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-200 ease-in-out",
            isOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none",
          )}
        >
          <div className="overflow-hidden">
            <div className="ml-3.5 mt-0.5 space-y-0.5 border-l border-border/80 pl-2.5">
              {item.children.map((child) => {
                const isChildActive = isAdminNavItemActive(child, pathname);
                const ChildIcon = adminIconMap[child.icon];

                return (
                  <Link
                    key={child.id}
                    href={(child.href ?? "/admin") as Route}
                    onClick={onNavigate}
                    aria-current={isChildActive ? "page" : undefined}
                    className={cn(
                      "group relative flex h-8 items-center gap-2.5 rounded-md px-2 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isChildActive
                        ? "bg-accent font-medium text-primary shadow-xs"
                        : "font-normal text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
                    )}
                  >
                    <ChildIcon
                      aria-hidden="true"
                      className={cn(
                        "size-3.5 shrink-0 transition-colors",
                        isChildActive
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                    />
                    <span className="truncate">{child.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Standard flat navigation item
  const linkElement = (
    <Link
      href={(item.href ?? "/admin") as Route}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed && "justify-center px-0",
        isActive
          ? "bg-accent font-medium text-primary"
          : "font-normal text-foreground/80 hover:bg-surface-subtle hover:text-foreground",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "size-4 shrink-0 transition-colors",
          isActive
            ? "text-primary"
            : "text-muted-foreground group-hover:text-foreground",
        )}
      />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="truncate">{item.label}</span>
      )}
    </Link>
  );

  if (!collapsed) {
    return linkElement;
  }

  return (
    <Tooltip>
      <TooltipTrigger render={linkElement} />
      <TooltipContent side="right" sideOffset={8}>
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}

