"use client";

import { useSyncExternalStore, type ComponentType } from "react";
import {
  CalendarClock,
  CheckCircle2,
  PhoneCall,
  ThumbsUp,
  UserPlus,
  XCircle,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { StatusBadge } from "@/components/common/status-badge";
import { ContentCard } from "@/components/layout/content-card";
import { formatDate, formatRelativeDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/types";
import type {
  DashboardActivityItem,
  DashboardActivityType,
} from "../types/dashboard.types";

const emptySubscribe = () => () => {};

function ActivityTimestamp({ timestamp }: { readonly timestamp: string }) {
  const formattedTitle = formatDate(timestamp, "MMM d, yyyy HH:mm");
  const displayLabel = useSyncExternalStore(
    emptySubscribe,
    () => formatRelativeDate(timestamp),
    () => formattedTitle,
  );

  return (
    <time
      dateTime={timestamp}
      title={formattedTitle}
      className="text-xs text-muted-foreground"
    >
      {displayLabel}
    </time>
  );
}

const ACTIVITY_META: Record<
  DashboardActivityType,
  {
    readonly label: string;
    readonly icon: ComponentType<{ className?: string }>;
    readonly iconClasses: string;
    readonly tone: StatusTone;
  }
> = {
  new_lead: {
    label: "New Lead",
    icon: UserPlus,
    iconClasses: "border-primary/20 bg-primary/10 text-primary",
    tone: "info",
  },
  customer_contacted: {
    label: "Contacted",
    icon: PhoneCall,
    iconClasses: "border-sky-500/20 bg-sky-500/10 text-sky-600",
    tone: "default",
  },
  follow_up_scheduled: {
    label: "Follow-up",
    icon: CalendarClock,
    iconClasses: "border-warning/25 bg-warning/15 text-amber-700",
    tone: "warning",
  },
  marked_interested: {
    label: "Interested",
    icon: ThumbsUp,
    iconClasses: "border-violet-500/20 bg-violet-500/10 text-violet-600",
    tone: "default",
  },
  lead_converted: {
    label: "Converted",
    icon: CheckCircle2,
    iconClasses: "border-success/20 bg-success/10 text-success",
    tone: "success",
  },
  marked_not_interested: {
    label: "Not Interested",
    icon: XCircle,
    iconClasses: "border-danger/20 bg-danger/10 text-danger",
    tone: "danger",
  },
};

export interface RecentActivitiesProps {
  readonly activities: readonly DashboardActivityItem[];
  readonly isLoading?: boolean;
}

export function RecentActivities({
  activities,
  isLoading = false,
}: RecentActivitiesProps) {
  return (
    <ContentCard
      title="Recent Activities"
      description="Latest team actions across leads and follow-ups."
    >
      {isLoading ? (
        <LoadingState variant="list" count={4} />
      ) : activities.length === 0 ? (
        <EmptyState
          compact
          title="No recent activities"
          description="Activity logs will appear here as representatives update leads."
        />
      ) : (
        <ul className="divide-y divide-border">
          {activities.map((activity) => {
            const meta = ACTIVITY_META[activity.type];
            const Icon = meta.icon;

            return (
              <li
                key={activity.id}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                    meta.iconClasses,
                  )}
                >
                  <Icon className="size-4" />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge tone={meta.tone} size="sm">
                      {meta.label}
                    </StatusBadge>
                    <ActivityTimestamp timestamp={activity.timestamp} />
                  </div>
                  <p className="text-sm text-foreground">
                    {activity.description}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    By{" "}
                    <span className="font-medium text-foreground">
                      {activity.employeeName}
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </ContentCard>
  );
}
