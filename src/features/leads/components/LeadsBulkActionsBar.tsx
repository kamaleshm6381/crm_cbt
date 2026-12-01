"use client";

import { Download, UserCheck, X } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";

export interface LeadsBulkActionsBarProps {
  readonly selectedCount: number;
  readonly onBulkAssign: () => void;
  readonly onExportSelected: () => void;
  readonly onClearSelection: () => void;
}

export function LeadsBulkActionsBar({
  selectedCount,
  onBulkAssign,
  onExportSelected,
  onClearSelection,
}: LeadsBulkActionsBarProps) {
  if (selectedCount === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className="flex flex-col gap-2.5 rounded-xl border border-primary/25 bg-accent/60 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-2">
        <StatusBadge tone="info" size="md">
          {selectedCount} {selectedCount === 1 ? "lead" : "leads"} selected
        </StatusBadge>
        <span className="text-xs text-muted-foreground">
          Apply an action to selected rows (statuses update via call logs)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBulkAssign}
          className="h-8 gap-1.5 bg-surface"
        >
          <UserCheck className="size-3.5" aria-hidden="true" />
          <span>Assign Employee</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onExportSelected}
          className="h-8 gap-1.5 bg-surface"
        >
          <Download className="size-3.5" aria-hidden="true" />
          <span>Export Selected</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClearSelection}
          className="h-8 gap-1 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
          <span>Clear</span>
        </Button>
      </div>
    </div>
  );
}
