"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  Copy,
  MoreHorizontal,
  Phone,
  PhoneCall,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import {
  ActionDropdown,
  type ActionDropdownItem,
} from "@/components/common/action-dropdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInitials } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const PROFILE_ACCENT_CLASSES = [
  "border-primary/25 bg-primary/10 text-primary",
  "border-info/25 bg-info/10 text-info",
  "border-success/25 bg-success/10 text-success",
  "border-warning/30 bg-warning/15 text-amber-700 dark:text-warning",
] as const;

export function getEntityAccentClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PROFILE_ACCENT_CLASSES[hash % PROFILE_ACCENT_CLASSES.length]!;
}

export interface EntityDetailsDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly children: ReactNode;
  readonly className?: string;
}

export function EntityDetailsDialog({
  open,
  onOpenChange,
  children,
  className,
}: EntityDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex h-[88vh] max-h-[820px] w-full flex-col gap-0 overflow-hidden rounded-2xl border border-border/80 bg-surface p-0 shadow-floating sm:max-w-5xl",
          className,
        )}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}

export interface EntityDetailsHeaderProps {
  readonly avatarSeed: string;
  readonly avatarText: string;
  readonly badges?: ReactNode;
  readonly title: ReactNode;
  readonly subtitle?: ReactNode;
  readonly actions?: ReactNode;
  readonly className?: string;
}

export function EntityDetailsHeader({
  avatarSeed,
  avatarText,
  badges,
  title,
  subtitle,
  actions,
  className,
}: EntityDetailsHeaderProps) {
  return (
    <DialogHeader
      className={cn(
        "shrink-0 border-b border-border bg-surface px-6 pt-5 pb-4 pr-14",
        className,
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <div
            aria-hidden="true"
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-2xl border font-heading text-sm font-bold tracking-tight shadow-2xs",
              getEntityAccentClass(avatarSeed),
            )}
          >
            {getInitials(avatarText)}
          </div>

          <div className="min-w-0 flex-1">
            {badges ? (
              <div className="flex flex-wrap items-center gap-2">{badges}</div>
            ) : null}

            <DialogTitle className="mt-1.5 truncate font-heading text-xl font-semibold tracking-tight text-foreground">
              {title}
            </DialogTitle>

            {subtitle ? (
              <DialogDescription
                render={<div />}
                className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground"
              >
                {subtitle}
              </DialogDescription>
            ) : (
              <DialogDescription className="sr-only">
                Detailed profile and activity records
              </DialogDescription>
            )}
          </div>
        </div>

        {actions ? (
          <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
            {actions}
          </div>
        ) : null}
      </div>
    </DialogHeader>
  );
}

export interface EntityTabItem<TTab extends string = string> {
  readonly id: TTab;
  readonly label: string;
  readonly icon?: ReactNode;
  readonly count?: number;
}

export interface EntityDetailsTabsProps<TTab extends string = string> {
  readonly tabs: ReadonlyArray<EntityTabItem<TTab>>;
  readonly activeTab: TTab;
  readonly onTabChange: (tab: TTab) => void;
  readonly ariaLabel?: string;
}

export function EntityDetailsTabs<TTab extends string = string>({
  tabs,
  activeTab,
  onTabChange,
  ariaLabel = "Details sections",
}: EntityDetailsTabsProps<TTab>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border bg-surface-subtle/40 px-6 py-2"
    >
      {tabs.map((tab) => {
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all outline-none",
              selected
                ? "bg-surface text-primary shadow-card ring-1 ring-border/70"
                : "text-muted-foreground hover:bg-surface/60 hover:text-foreground",
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                  selected
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function EntityDetailsBody({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto bg-background/60 px-6 py-5",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface EntitySectionCardProps {
  readonly title: string;
  readonly icon: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}

export function EntitySectionCard({
  title,
  icon,
  action,
  children,
  className,
}: EntitySectionCardProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-4 shadow-card sm:p-5",
        className,
      )}
    >
      <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </span>
          <h3 className="font-heading text-xs font-semibold tracking-wider text-foreground uppercase">
            {title}
          </h3>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface EntityDetailFieldProps {
  readonly label: string;
  readonly value: ReactNode;
  readonly className?: string;
}

export function EntityDetailField({
  label,
  value,
  className,
}: EntityDetailFieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

export interface EntityDetailsActionMenuProps {
  readonly label?: string;
  readonly onEdit?: () => void;
  readonly onLogCall?: () => void;
  readonly onChangeStatus?: () => void;
  readonly statusActionLabel?: string;
  readonly onAssignEmployee?: () => void;
  readonly onDelete?: () => void;
  readonly deleteLabel?: string;
}

export function EntityDetailsActionMenu({
  label,
  onEdit,
  onLogCall,
  onChangeStatus,
  statusActionLabel = "Change Status",
  onAssignEmployee,
  onDelete,
  deleteLabel = "Delete",
}: EntityDetailsActionMenuProps) {
  const actions: ActionDropdownItem[] = [];

  if (onLogCall) {
    actions.push({
      id: "log-call",
      label: "Log Call",
      icon: <PhoneCall className="size-4" />,
      onClick: onLogCall,
    });
  }
  if (onChangeStatus) {
    actions.push({
      id: "change-status",
      label: statusActionLabel,
      icon: <RefreshCw className="size-4" />,
      onClick: onChangeStatus,
    });
  }
  if (onAssignEmployee) {
    actions.push({
      id: "assign-employee",
      label: "Assign Employee",
      icon: <UserCheck className="size-4" />,
      onClick: onAssignEmployee,
    });
  }

  if (!onEdit && actions.length === 0 && !onDelete) {
    return null;
  }

  return (
    <ActionDropdown
      label={label}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteLabel={deleteLabel}
      actions={actions}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="More actions"
          className="size-9 rounded-xl bg-surface text-muted-foreground shadow-2xs hover:text-foreground"
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </Button>
      }
    />
  );
}

export function CopyablePhoneLink({
  phone,
  showIcon = true,
  size = "default",
}: {
  readonly phone: string;
  readonly showIcon?: boolean;
  readonly size?: "sm" | "default";
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    if (!navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(phone).then(() => {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    });
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      <a
        href={`tel:${phone}`}
        className={cn(
          "inline-flex items-center gap-1.5 font-mono transition-colors hover:text-primary",
          size === "sm"
            ? "text-xs font-medium text-muted-foreground"
            : "text-sm font-semibold text-foreground",
        )}
      >
        {showIcon ? (
          <Phone
            className={cn(
              size === "sm"
                ? "size-3 text-muted-foreground/80"
                : "size-3.5 text-primary",
            )}
          />
        ) : null}
        <span>{phone}</span>
      </a>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={handleCopy}
        aria-label={`Copy phone ${phone}`}
        className="size-6 rounded-md text-muted-foreground hover:text-foreground"
      >
        {copied ? (
          <Check className="size-3 text-success" />
        ) : (
          <Copy className="size-3" />
        )}
      </Button>
    </span>
  );
}
