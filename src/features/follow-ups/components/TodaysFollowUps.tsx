"use client";

import {
  CalendarClock,
  Eye,
  Phone,
  PhoneCall,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ContentCard } from "@/components/layout/content-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CallOutcomeBadge } from "@/features/calls/components/CallOutcomeBadge";
import type { FollowUpEnrichedRow } from "../types/follow-up.types";
import { FollowUpPriorityBadge } from "./FollowUpPriorityBadge";
import { FollowUpStatusBadge } from "./FollowUpStatusBadge";

export interface TodaysFollowUpsProps {
  readonly rows: readonly FollowUpEnrichedRow[];
  readonly todayDateStr: string;
  readonly onViewDetails: (row: FollowUpEnrichedRow) => void;
  readonly onReschedule: (row: FollowUpEnrichedRow) => void;
  readonly onLogCall: (row: FollowUpEnrichedRow) => void;
}

export function TodaysFollowUps({
  rows,
  todayDateStr,
  onViewDetails,
  onReschedule,
  onLogCall,
}: TodaysFollowUpsProps) {
  return (
    <ContentCard
      title="Today's Follow-ups"
      description={`Scheduled customer callbacks for ${todayDateStr}. Log a call or reschedule to update the lead's stage.`}
        actions={
          <Badge variant="secondary" className="tabular-nums">
            {rows.length} due today
          </Badge>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            compact
            icon={<CalendarClock className="size-5" />}
            title="No follow-ups scheduled for today"
            description="Follow-ups scheduled for today will appear here for immediate calling and logging."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {rows.map((row) => {
              const {
                followUp,
                customerName,
                companyName,
                phoneNumber,
                employeeName,
                priority,
                computedStatus,
                previousCallOutcome,
              } = row;
              const telHref = `tel:${phoneNumber.replace(/[^+\d]/g, "")}`;

              return (
                <div
                  key={followUp.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/50 p-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-muted-foreground">
                            {followUp.id}
                          </span>
                          <FollowUpStatusBadge status={computedStatus} />
                          <FollowUpPriorityBadge priority={priority} />
                        </div>
                        <p className="mt-1 truncate font-medium text-foreground">
                          {companyName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {customerName} ·{" "}
                          <span className="tabular-nums">{phoneNumber}</span>
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-semibold text-foreground tabular-nums">
                          {followUp.followUpTime}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {employeeName}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-foreground/90">
                      {followUp.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>Previous outcome:</span>
                      {previousCallOutcome ? (
                        <CallOutcomeBadge outcome={previousCallOutcome} />
                      ) : (
                        <span>None</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={<a href={telHref} />}
                      className="h-8 gap-1.5 bg-surface text-xs"
                    >
                      <Phone className="size-3.5 text-primary" />
                      <span>Call Customer</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onLogCall(row)}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <PhoneCall className="size-3.5" />
                      <span>Log Call Activity</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onReschedule(row)}
                      className="h-8 gap-1.5 bg-surface text-xs"
                    >
                      <CalendarClock className="size-3.5" />
                      <span>Reschedule</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onViewDetails(row)}
                      className="ml-auto h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <Eye className="size-3.5" />
                      <span>View Details</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
    </ContentCard>
  );
}

