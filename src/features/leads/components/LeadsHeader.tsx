"use client";

import type { Route } from "next";
import Link from "next/link";
import { Download, Plus, RotateCcw, Upload } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";

export interface LeadsHeaderProps {
  readonly totalCount: number;
  readonly onNewLead: () => void;
  readonly onImportLeads: () => void;
  readonly onExportLeads: () => void;
  readonly title?: string;
  readonly description?: string;
  readonly eyebrow?: string;
  readonly breadcrumbLabel?: string;
  readonly restoreHref?: string;
  readonly deletedCount?: number;
}

export function LeadsHeader({
  totalCount,
  onNewLead,
  onImportLeads,
  onExportLeads,
  title = "All Leads",
  description = "Capture, assign, track calls, schedule follow-ups, and convert business leads.",
  eyebrow = "Sales & Lead Management",
  breadcrumbLabel,
  restoreHref,
  deletedCount = 0,
}: LeadsHeaderProps) {
  return (
    <PageHeader
      eyebrow={eyebrow}
      title={title}
      badge={
        <StatusBadge tone="info" size="sm">
          {totalCount} Total
        </StatusBadge>
      }
      description={description}
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Sales & Lead Management", href: "/admin/leads" },
        { label: breadcrumbLabel ?? title },
      ]}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {restoreHref ? (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={restoreHref as Route} />}
              className="h-9 gap-1.5 bg-surface shadow-xs"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Restore ({deletedCount})</span>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onImportLeads}
            className="h-9 gap-1.5 bg-surface shadow-xs"
          >
            <Upload className="size-3.5" aria-hidden="true" />
            <span>Import Leads</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExportLeads}
            className="h-9 gap-1.5 bg-surface shadow-xs"
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>Export Leads</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onNewLead}
            className="h-9 gap-1.5 shadow-xs"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New Lead</span>
          </Button>
        </div>
      }
    />
  );
}

