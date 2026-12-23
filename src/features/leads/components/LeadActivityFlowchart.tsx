"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  CalendarCheck,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  History,
  PhoneCall,
  Plus,
  RotateCcw,
  UserCheck,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  LeadRecord,
  LeadTimelineEvent,
  LeadTimelineEventType,
} from "../types/lead.types";
import { LeadStatusBadge } from "./LeadStatusBadge";

const FLOW_EVENT_META: Record<
  LeadTimelineEventType,
  {
    readonly icon: typeof History;
    readonly label: string;
    readonly nodeClass: string;
    readonly cardBorderClass: string;
  }
> = {
  lead_created: {
    icon: Plus,
    label: "Lead Created",
    nodeClass: "border-primary/40 bg-primary/10 text-primary",
    cardBorderClass: "border-primary/25",
  },
  assignment_changed: {
    icon: UserCheck,
    label: "Assigned / Updated",
    nodeClass: "border-info/40 bg-info/10 text-info",
    cardBorderClass: "border-info/25",
  },
  call_logged: {
    icon: PhoneCall,
    label: "Call Logged",
    nodeClass: "border-primary/40 bg-primary/10 text-primary",
    cardBorderClass: "border-primary/25",
  },
  follow_up_scheduled: {
    icon: CalendarClock,
    label: "Follow-up Scheduled",
    nodeClass: "border-warning/40 bg-warning/15 text-amber-700 dark:text-warning",
    cardBorderClass: "border-warning/30",
  },
  follow_up_updated: {
    icon: CalendarClock,
    label: "Follow-up Updated",
    nodeClass: "border-warning/40 bg-warning/15 text-amber-700 dark:text-warning",
    cardBorderClass: "border-warning/30",
  },
  follow_up_completed: {
    icon: CalendarCheck,
    label: "Follow-up Completed",
    nodeClass: "border-success/40 bg-success/10 text-success",
    cardBorderClass: "border-success/25",
  },
  follow_up_cancelled: {
    icon: X,
    label: "Follow-up Closed",
    nodeClass: "border-danger/40 bg-danger/10 text-danger",
    cardBorderClass: "border-danger/25",
  },
  meeting_scheduled: {
    icon: CalendarCheck2,
    label: "Meeting Scheduled",
    nodeClass: "border-primary/40 bg-primary/10 text-primary",
    cardBorderClass: "border-primary/25",
  },
  meeting_updated: {
    icon: CalendarCheck2,
    label: "Meeting Updated",
    nodeClass: "border-primary/40 bg-primary/10 text-primary",
    cardBorderClass: "border-primary/25",
  },
  meeting_completed: {
    icon: CheckCircle2,
    label: "Meeting Completed",
    nodeClass: "border-success/40 bg-success/10 text-success",
    cardBorderClass: "border-success/25",
  },
  meeting_cancelled: {
    icon: X,
    label: "Meeting Cancelled",
    nodeClass: "border-danger/40 bg-danger/10 text-danger",
    cardBorderClass: "border-danger/25",
  },
  lead_restored: {
    icon: RotateCcw,
    label: "Lead Restored",
    nodeClass: "border-success/40 bg-success/10 text-success",
    cardBorderClass: "border-success/25",
  },
};

export interface LeadActivityFlowchartProps {
  readonly lead: LeadRecord | null;
  readonly events: readonly LeadTimelineEvent[];
  readonly emptyDescription?: string;
}

export function LeadActivityFlowchart({
  lead,
  events,
  emptyDescription = "All lead creation, calls, status transitions, follow-ups, meetings, and updates appear here as a visual flow chart.",
}: LeadActivityFlowchartProps) {
  const [order, setOrder] = useState<"chronological" | "latest">(
    "chronological",
  );

  const orderedEvents = useMemo(() => {
    const sorted = [...events].sort((a, b) =>
      a.timestamp.localeCompare(b.timestamp),
    );
    return order === "chronological" ? sorted : sorted.reverse();
  }, [events, order]);

  const stageTrail = useMemo(() => {
    const chronological = [...events].sort((a, b) =>
      a.timestamp.localeCompare(b.timestamp),
    );
    const stages: string[] = ["NEW"];

    for (const ev of chronological) {
      if (ev.type === "follow_up_scheduled") {
        if (stages[stages.length - 1] !== "FOLLOW_UP") {
          stages.push("FOLLOW_UP");
        }
      } else if (ev.type === "meeting_scheduled") {
        if (stages[stages.length - 1] !== "MEETING_SCHEDULED") {
          stages.push("MEETING_SCHEDULED");
        }
      } else if (ev.type === "meeting_cancelled") {
        if (stages[stages.length - 1] !== "MEETING_CANCELLED") {
          stages.push("MEETING_CANCELLED");
        }
      } else if (ev.type === "meeting_completed") {
        if (stages[stages.length - 1] !== "MEETING_COMPLETED") {
          stages.push("MEETING_COMPLETED");
        }
      } else if (ev.type === "call_logged") {
        const match = /→\s*([A-Z_]+)/.exec(ev.title);
        const nextStage = match?.[1];
        if (nextStage && stages[stages.length - 1] !== nextStage) {
          stages.push(nextStage);
        }
      }
    }

    if (lead && stages[stages.length - 1] !== lead.status) {
      stages.push(lead.status);
    }

    return stages;
  }, [events, lead]);

  return (
    <div className="space-y-4">
      {lead ? (
        <div className="rounded-xl border border-border bg-background/60 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              Stage Flow Path
            </span>
            <LeadStatusBadge status={lead.status} />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {stageTrail.map((stage, idx) => (
              <div
                key={`${stage}-${idx}`}
                className="flex items-center gap-1.5"
              >
                <span
                  className={cn(
                    "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium",
                    stage === "MEETING_CANCELLED"
                      ? "border-danger/35 bg-danger/10 font-semibold text-danger"
                      : stage === "MEETING_COMPLETED"
                        ? "border-success/35 bg-success/10 font-semibold text-success"
                        : idx === stageTrail.length - 1
                          ? "border-primary/40 bg-primary/10 font-semibold text-primary"
                          : "border-border bg-surface text-muted-foreground",
                  )}
                >
                  {stage}
                </span>
                {idx < stageTrail.length - 1 ? (
                  <ArrowRight className="size-3 shrink-0 text-muted-foreground/70" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {orderedEvents.length} action{orderedEvents.length === 1 ? "" : "s"}{" "}
          recorded
        </span>
        {orderedEvents.length > 1 ? (
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setOrder("chronological")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                order === "chronological"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Start → Latest
            </button>
            <button
              type="button"
              onClick={() => setOrder("latest")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                order === "latest"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Latest First
            </button>
          </div>
        ) : null}
      </div>

      {orderedEvents.length === 0 ? (
        <EmptyState
          compact
          icon={<History className="size-4" />}
          title="No actions recorded yet"
          description={emptyDescription}
        />
      ) : (
        <div className="flex flex-col items-stretch">
          {orderedEvents.map((event, index) => {
            const meta = FLOW_EVENT_META[event.type];
            const Icon = meta.icon;
            const stepNumber =
              order === "chronological"
                ? index + 1
                : orderedEvents.length - index;
            const isLast = index === orderedEvents.length - 1;

            return (
              <div key={event.id} className="flex flex-col items-stretch">
                <div
                  className={cn(
                    "relative rounded-xl border bg-background/60 p-3.5 shadow-2xs transition-colors",
                    meta.cardBorderClass,
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                        meta.nodeClass,
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className="h-5 px-1.5 font-mono text-[10px] font-semibold"
                          >
                            Step {String(stepNumber).padStart(2, "0")}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="h-5 px-1.5 text-[10px] font-medium"
                          >
                            {meta.label}
                          </Badge>
                        </div>
                        <time className="text-[11px] text-muted-foreground tabular-nums">
                          {formatDate(event.timestamp, "MMM d, yyyy · h:mm a")}
                        </time>
                      </div>

                      <p className="text-sm font-medium text-foreground">
                        {event.title}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {event.description}
                      </p>
                      <p className="text-[11px] font-medium text-muted-foreground/80">
                        By {event.actorName}
                      </p>
                    </div>
                  </div>
                </div>

                {!isLast ? (
                  <div
                    aria-hidden="true"
                    className="flex flex-col items-center py-1 text-muted-foreground/60"
                  >
                    <div className="h-2.5 w-px bg-border" />
                    <ArrowDown className="size-3.5 -my-0.5" />
                    <div className="h-1.5 w-px bg-border" />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
