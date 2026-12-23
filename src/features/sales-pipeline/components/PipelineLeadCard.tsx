"use client";

import type { DragEvent } from "react";
import {
  CalendarClock,
  GripVertical,
  IndianRupee,
  MoreHorizontal,
  Phone,
  PhoneCall,
  RefreshCw,
  User,
  UserCheck,
} from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import { Badge } from "@/components/ui/badge";
import { LeadPriorityBadge } from "@/features/leads/components/LeadStatusBadge";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { PipelineEnrichedOpportunity } from "../types/pipeline.types";
import { formatInrCurrency } from "../utils/pipeline.utils";

export interface PipelineLeadCardProps {
  readonly opportunity: PipelineEnrichedOpportunity;
  readonly isDragging?: boolean;
  readonly onDragStart: (
    event: DragEvent<HTMLDivElement>,
    opportunity: PipelineEnrichedOpportunity,
  ) => void;
  readonly onDragEnd: () => void;
  readonly onViewDetails: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onEditDealValue: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onLogCall: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onChangeStatus: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onAssignEmployee: (opportunity: PipelineEnrichedOpportunity) => void;
}

export function PipelineLeadCard({
  opportunity,
  isDragging = false,
  onDragStart,
  onDragEnd,
  onViewDetails,
  onEditDealValue,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
}: PipelineLeadCardProps) {
  const isFollowUpOverdue = opportunity.nextFollowUpStatus === "OVERDUE";

  return (
    <div
      draggable
      onDragStart={(event) => onDragStart(event, opportunity)}
      onDragEnd={onDragEnd}
      role="article"
      aria-label={`${opportunity.companyName} pipeline opportunity card`}
      className={cn(
        "group relative rounded-lg border border-border bg-surface p-3 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm",
        isDragging ? "scale-[0.98] opacity-55 ring-2 ring-primary/40" : "",
        "cursor-grab active:cursor-grabbing",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <GripVertical
              className="size-3.5 shrink-0 text-muted-foreground/70"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-medium text-muted-foreground">
              {opportunity.leadId}
            </span>
            <LeadPriorityBadge priority={opportunity.priority} size="sm" />
          </div>

          <button
            type="button"
            onClick={() => onViewDetails(opportunity)}
            className="mt-1.5 block w-full truncate text-left text-sm font-semibold text-foreground hover:text-primary"
          >
            {opportunity.customerName}
          </button>
          <p className="truncate text-xs text-muted-foreground">
            {opportunity.companyName}
          </p>
        </div>

        <ActionDropdown
          label={`Actions for ${opportunity.companyName}`}
          trigger={
            <button
              type="button"
              onClick={(event) => event.stopPropagation()}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={`Open actions for ${opportunity.companyName}`}
            >
              <MoreHorizontal className="size-4" />
            </button>
          }
          onView={() => onViewDetails(opportunity)}
          onEdit={() => onEditDealValue(opportunity)}
          actions={[
            {
              id: "log-call",
              label: "Log Call",
              icon: <PhoneCall className="size-4" />,
              onClick: () => onLogCall(opportunity),
            },
            {
              id: "change-status",
              label: "Change Status",
              icon: <RefreshCw className="size-4" />,
              onClick: () => onChangeStatus(opportunity),
            },
            {
              id: "assign",
              label: "Assign Employee",
              icon: <UserCheck className="size-4" />,
              onClick: () => onAssignEmployee(opportunity),
            },
          ]}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-border/70 bg-surface-subtle/60 px-2.5 py-1.5">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground tabular-nums">
          <IndianRupee className="size-3 text-primary" aria-hidden="true" />
          {formatInrCurrency(opportunity.dealValueInr)}
        </span>
        <Badge variant="outline" className="px-1.5 py-0 text-[10px] tabular-nums">
          {opportunity.probabilityPct}% prob
        </Badge>
      </div>

      <div className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate tabular-nums">
            <Phone className="size-3 shrink-0" aria-hidden="true" />
            {opportunity.phoneNumber}
          </span>
          <Badge variant="secondary" className="max-w-28 truncate px-1.5 py-0 text-[10px]">
            {opportunity.leadSource}
          </Badge>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
            <User className="size-3 shrink-0" aria-hidden="true" />
            {opportunity.assignedEmployeeName}
          </span>
          <span className="shrink-0 text-[11px] tabular-nums">
            Last:{" "}
            {opportunity.lastContactAt
              ? formatDate(opportunity.lastContactAt, "MMM d")
              : "None"}
          </span>
        </div>

        <div
          className={cn(
            "flex items-center justify-between gap-2 pt-0.5 text-[11px]",
            isFollowUpOverdue ? "font-medium text-danger" : "",
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-3 shrink-0" aria-hidden="true" />
            Next Follow-up:
          </span>
          <span className="tabular-nums">
            {opportunity.nextFollowUpAt
              ? formatDate(opportunity.nextFollowUpAt, "MMM d, h:mm a")
              : "None"}
            {isFollowUpOverdue ? " (Overdue)" : ""}
          </span>
        </div>
      </div>
    </div>
  );
}