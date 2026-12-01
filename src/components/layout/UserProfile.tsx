"use client";

import { LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AdminUserSummary } from "@/config/admin-navigation";
import { cn } from "@/lib/utils";

export interface UserProfileProps {
  readonly user: AdminUserSummary;
  readonly collapsed?: boolean;
  readonly onLogout?: () => void;
  readonly className?: string;
}

export function UserProfile({
  user,
  collapsed = false,
  onLogout,
  className,
}: UserProfileProps) {
  if (collapsed) {
    return (
      <div
        className={cn(
          "flex flex-col items-center gap-2 border-t border-border p-3",
          className,
        )}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <div
                tabIndex={0}
                aria-label={`${user.name} (${user.role})`}
                className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            }
          >
            <Avatar className="size-8 border border-border">
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {user.initials}
              </AvatarFallback>
            </Avatar>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            <div className="text-xs">
              <p className="font-medium">{user.name}</p>
              <p className="opacity-80">{user.role}</p>
            </div>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onLogout}
                aria-label="Logout"
                className="text-muted-foreground hover:bg-danger/10 hover:text-danger"
              />
            }
          >
            <LogOut className="size-4" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            Logout
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 border-t border-border p-3",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar className="size-8 shrink-0 border border-border">
          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
            {user.initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {user.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">{user.role}</p>
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onLogout}
        aria-label="Logout"
        title="Logout"
        className="shrink-0 text-muted-foreground hover:bg-danger/10 hover:text-danger"
      >
        <LogOut className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

