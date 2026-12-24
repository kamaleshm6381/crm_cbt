"use client";

import { Fragment, type ReactElement, type ReactNode } from "react";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface ActionDropdownItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: ReactNode;
  readonly onClick: () => void;
  readonly variant?: "default" | "danger" | "destructive";
  readonly disabled?: boolean;
  readonly shortcut?: string;
  readonly separatorBefore?: boolean;
}

export interface ActionDropdownProps {
  readonly actions?: readonly ActionDropdownItem[];
  readonly onView?: () => void;
  readonly onEdit?: () => void;
  readonly onDelete?: () => void;
  readonly viewLabel?: string;
  readonly editLabel?: string;
  readonly deleteLabel?: string;
  readonly label?: string;
  readonly align?: "start" | "center" | "end";
  readonly trigger?: ReactElement;
  readonly triggerLabel?: string;
  readonly disabled?: boolean;
  readonly className?: string;
}

export function ActionDropdown({
  actions = [],
  onView,
  onEdit,
  onDelete,
  viewLabel = "View",
  editLabel = "Edit",
  deleteLabel = "Delete",
  label,
  align = "end",
  trigger,
  triggerLabel = "Open actions",
  disabled = false,
  className,
}: ActionDropdownProps) {
  const presetBeforeDelete: ActionDropdownItem[] = [];
  if (onView) {
    presetBeforeDelete.push({
      id: "view",
      label: viewLabel,
      icon: <Eye className="size-4" />,
      onClick: onView,
    });
  }
  if (onEdit) {
    presetBeforeDelete.push({
      id: "edit",
      label: editLabel,
      icon: <Pencil className="size-4" />,
      onClick: onEdit,
    });
  }

  const resolvedActions: ActionDropdownItem[] = [
    ...presetBeforeDelete,
    ...actions,
    ...(onDelete
      ? [
          {
            id: "delete",
            label: deleteLabel,
            icon: <Trash2 className="size-4" />,
            variant: "danger" as const,
            separatorBefore: presetBeforeDelete.length > 0 || actions.length > 0,
            onClick: onDelete,
          },
        ]
      : []),
  ];

  const defaultTrigger = (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={disabled}
      className={cn("text-muted-foreground hover:text-foreground", className)}
    >
      <MoreHorizontal className="size-4" aria-hidden="true" />
      <span className="sr-only">{triggerLabel}</span>
    </Button>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        render={trigger ?? defaultTrigger}
      />
      <DropdownMenuContent align={align} className="min-w-44">
        {label ? (
          <DropdownMenuGroup>
            <DropdownMenuLabel>{label}</DropdownMenuLabel>
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        ) : null}
        {resolvedActions.map((item) => (
          <Fragment key={item.id}>
            {item.separatorBefore ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem
              disabled={item.disabled}
              variant={
                item.variant === "danger" || item.variant === "destructive"
                  ? "destructive"
                  : "default"
              }
              onClick={(e) => {
                e.stopPropagation();
                item.onClick();
              }}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.shortcut ? (
                <DropdownMenuShortcut>{item.shortcut}</DropdownMenuShortcut>
              ) : null}
            </DropdownMenuItem>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
