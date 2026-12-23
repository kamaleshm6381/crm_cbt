"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  CheckCircle2,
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
  RotateCcw,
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
  "check-circle-2": CheckCircle2,
  "user-x": UserX,
  "phone-off": PhoneOff,
  "rotate-ccw": RotateCcw,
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
  const [isHovered, setIsHovered] = useState(false);
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [flyoutPinned, setFlyoutPinned] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  useEffect(() => clearHoverTimer, []);

  const openExpandedOnHover = () => {
    clearHoverTimer();
    setIsHovered(true);
  };

  const closeExpandedOnLeave = () => {
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      setIsHovered(false);
    }, 100);
  };

  const openFlyoutOnHover = () => {
    clearHoverTimer();
    setFlyoutOpen(true);
  };

  const closeFlyoutOnLeave = () => {
    clearHoverTimer();
    if (flyoutPinned) {
      return;
    }
    hoverTimerRef.current = window.setTimeout(() => {
      setFlyoutOpen(false);
    }, 180);
  };

  const isOpen =
    isHovered ||
    (userToggledOpen !== null ? userToggledOpen : isAnyChildActive);

  // Expandable parent menu item
  if (hasChildren && item.children) {
    if (collapsed) {
      return (
        <DropdownMenu
          modal={false}
          open={flyoutOpen}
          onOpenChange={(nextOpen, eventDetails) => {
            if (!nextOpen && eventDetails.reason === "trigger-press") {
              setFlyoutPinned(true);
              setFlyoutOpen(true);
              return;
            }
            if (nextOpen && eventDetails.reason === "trigger-press") {
              setFlyoutPinned(true);
            }
            if (!nextOpen) {
              setFlyoutPinned(false);
            }
            setFlyoutOpen(nextOpen);
          }}
        >
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={item.label}
                onMouseEnter={openFlyoutOnHover}
                onMouseLeave={closeFlyoutOnLeave}
                className={cn(
                  "group relative mx-auto flex size-10 items-center justify-center rounded-xl text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isAnyChildActive || flyoutOpen
                    ? "bg-white font-semibold text-[#11142D] shadow-sm"
                    : "text-white/70 hover:bg-white/10 hover:text-white",
                )}
              />
            }
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 transition-colors",
                isAnyChildActive || flyoutOpen
                  ? "text-[#11142D]"
                  : "text-white/70 group-hover:text-white",
              )}
            />
            <span className="sr-only">{item.label}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="right"
            align="start"
            sideOffset={24}
            onMouseEnter={openFlyoutOnHover}
            onMouseLeave={closeFlyoutOnLeave}
            className="w-56 animate-none p-1.5"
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
                  onClick={() => {
                    setFlyoutPinned(false);
                    setFlyoutOpen(false);
                    onNavigate?.();
                  }}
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
      <div
        className="space-y-1"
        onMouseEnter={openExpandedOnHover}
        onMouseLeave={closeExpandedOnLeave}
      >
        <button
          type="button"
          onClick={() =>
            setUserToggledOpen((prev) => {
              if (isHovered && prev !== true) {
                return true;
              }
              const current = prev !== null ? prev : isAnyChildActive;
              return !current;
            })
          }
          aria-expanded={isOpen}
          className={cn(
            "group relative flex h-9 w-full items-center justify-between gap-2 rounded-xl px-3 text-sm transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring select-none",
            isAnyChildActive
              ? "bg-white/12 font-semibold text-white"
              : "font-medium text-white/75 hover:bg-white/10 hover:text-white",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <Icon
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 transition-colors",
                isAnyChildActive
                  ? "text-[#A79BFF]"
                  : "text-white/65 group-hover:text-white",
              )}
            />
            <span className="truncate">{item.label}</span>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 text-white/55 transition-transform duration-200 ease-in-out",
              isOpen && "rotate-180 text-white",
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
            <div className="mt-0.5 ml-5 space-y-0.5 border-l border-white/15 pl-2.5">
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
                      "group relative flex h-7.5 items-center gap-2.5 rounded-lg px-2.5 text-xs transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isChildActive
                        ? "bg-white font-semibold text-[#11142D] shadow-sm"
                        : "font-normal text-white/70 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <ChildIcon
                      aria-hidden="true"
                      className={cn(
                        "size-3.5 shrink-0 transition-colors",
                        isChildActive
                          ? "text-[#6C5DD3]"
                          : "text-white/55 group-hover:text-white",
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
        "group relative flex h-9 items-center gap-3 rounded-xl px-3 text-sm transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed && "mx-auto size-10 justify-center rounded-xl px-0",
        isActive
          ? "bg-white font-semibold text-[#11142D] shadow-sm"
          : "font-medium text-white/75 hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "size-4 shrink-0 transition-colors",
          isActive
            ? "text-[#6C5DD3]"
            : "text-white/65 group-hover:text-white",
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

