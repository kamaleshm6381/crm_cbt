"use client";

import { BadgeCheck, IndianRupee, Scale, TrendingUp } from "lucide-react";
import { ContentCard } from "@/components/layout/content-card";
import { Badge } from "@/components/ui/badge";
import type { PipelineValueSummary } from "../types/pipeline.types";
import { formatInrCurrency } from "../utils/pipeline.utils";

export interface PipelineValueCardProps {
  readonly summary: PipelineValueSummary;
  readonly isFiltered?: boolean;
}

export function PipelineValueCard({
  summary,
  isFiltered = false,
}: PipelineValueCardProps) {
  return (
    <ContentCard
      title="Opportunity Value & Revenue Forecast"
      description={
        isFiltered
          ? "Calculated from currently filtered opportunities. Open deal forecasts remain strictly separated from realized revenue."
          : "Weighted forecast applies each opportunity's win probability (Deal Value × Probability %); converted revenue tracks closed-won deals only."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="tabular-nums">
            Win Rate: {summary.winRatePct}%
          </Badge>
          <Badge variant="secondary" className="tabular-nums">
            Avg Deal: {formatInrCurrency(summary.averageDealSizeInr)}
          </Badge>
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface-subtle/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Total Pipeline Value
            </span>
            <IndianRupee className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-foreground tabular-nums">
            {formatInrCurrency(summary.totalPipelineValueInr)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Gross value across active open stages (New Lead to Negotiation)
          </p>
        </div>

        <div className="rounded-lg border border-primary/25 bg-primary/5 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-primary">
              Weighted Pipeline Value
            </span>
            <Scale className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-foreground tabular-nums">
            {formatInrCurrency(summary.weightedPipelineValueInr)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Probability-adjusted forecast (Deal Value × Probability / 100)
          </p>
        </div>

        <div className="rounded-lg border border-success/30 bg-success/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-success">
              Converted Revenue
            </span>
            <BadgeCheck className="size-4 text-success" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-foreground tabular-nums">
            {formatInrCurrency(summary.convertedRevenueInr)}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Closed-won deals only</span>
            {summary.lostOpportunityValueInr > 0 ? (
              <span className="inline-flex items-center gap-1 text-danger tabular-nums">
                <TrendingUp className="size-3 rotate-180" aria-hidden="true" />
                Lost: {formatInrCurrency(summary.lostOpportunityValueInr)}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </ContentCard>
  );
}

