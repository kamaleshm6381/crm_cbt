"use client";

import { Download, Trash2, UserCheck, X } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";

export interface LeadsBulkActionsBarProps {
  readonly selectedCount: number;
  readonly onBulkAssign: () => void;
  readonly onExportSelected: () => void;
  readonly onBulkDelete?: () => void;
  readonly onClearSelection: () => void;
}

export function LeadsBulkActionsBar({
  selectedCount,
  onBulkAssign,
  onExportSelected,
  onBulkDelete,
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
          {selectedCount} {selectedCount === 1 ? "lead" : "leads"} checked
        </StatusBadge>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={onBulkAssign}
          className="h-8 gap-1.5"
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
        {onBulkDelete ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBulkDelete}
            className="h-8 gap-1.5 border-danger/35 bg-surface text-danger hover:bg-danger/10"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>Delete Selected</span>
          </Button>
        ) : null}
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
