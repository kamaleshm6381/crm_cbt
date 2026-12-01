"use client";

import { useEffect } from "react";
import type { Route } from "next";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Info,
  Kanban,
  PhoneCall,
  Receipt,
  UserCog,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useNotificationStore,
  type CrmNotificationItem,
} from "@/stores/notification-store";

const TOAST_AUTO_DISMISS_MS = 5500;

function getToastAccentClasses(tone: CrmNotificationItem["tone"]): string {
  switch (tone) {
    case "success":
      return "border-success/35 bg-surface ring-1 ring-success/15";
    case "warning":
      return "border-warning/45 bg-surface ring-1 ring-warning/20";
    case "error":
      return "border-danger/45 bg-surface ring-1 ring-danger/20";
    case "info":
      return "border-info/35 bg-surface ring-1 ring-info/15";
  }
}

function ToastIcon({ item }: { readonly item: CrmNotificationItem }) {
  if (item.category === "employee") {
    return (
      <UserCog
        className={cn(
          "mt-0.5 size-4 shrink-0",
          item.tone === "warning"
            ? "text-warning"
            : item.tone === "success"
              ? "text-success"
              : "text-info",
        )}
        aria-hidden="true"
      />
    );
  }
  if (item.category === "sales_pipeline") {
    return (
      <Kanban
        className={cn(
          "mt-0.5 size-4 shrink-0",
          item.tone === "warning"
            ? "text-warning"
            : item.tone === "success"
              ? "text-success"
              : item.tone === "error"
                ? "text-danger"
                : "text-primary",
        )}
        aria-hidden="true"
      />
    );
  }
  if (item.category === "call_action") {
    return (
      <PhoneCall
        className={cn(
          "mt-0.5 size-4 shrink-0",
          item.tone === "warning" ? "text-warning" : "text-success",
        )}
        aria-hidden="true"
      />
    );
  }
  if (item.category === "client_billing") {
    return (
      <Receipt
        className={cn(
          "mt-0.5 size-4 shrink-0",
          item.tone === "warning"
            ? "text-warning"
            : item.tone === "success"
              ? "text-success"
              : "text-info",
        )}
        aria-hidden="true"
      />
    );
  }
  if (item.category === "follow_up" || item.category === "meeting") {
    return (
      <CalendarCheck2
        className={cn(
          "mt-0.5 size-4 shrink-0",
          item.tone === "warning"
            ? "text-warning"
            : item.tone === "success"
              ? "text-success"
              : "text-info",
        )}
        aria-hidden="true"
      />
    );
  }

  switch (item.tone) {
    case "success":
      return (
        <CheckCircle2
          className="mt-0.5 size-4 shrink-0 text-success"
          aria-hidden="true"
        />
      );
    case "warning":
      return (
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-warning"
          aria-hidden="true"
        />
      );
    case "error":
      return (
        <AlertCircle
          className="mt-0.5 size-4 shrink-0 text-danger"
          aria-hidden="true"
        />
      );
    case "info":
      return (
        <Info
          className="mt-0.5 size-4 shrink-0 text-info"
          aria-hidden="true"
        />
      );
  }
}

function NotificationToastCard({
  item,
  onDismiss,
}: {
  readonly item: CrmNotificationItem;
  readonly onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, TOAST_AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-auto rounded-xl border p-3.5 shadow-lg backdrop-blur-xs transition-all",
        getToastAccentClasses(item.tone),
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <ToastIcon item={item} />
          <div className="min-w-0 space-y-1 text-xs">
            <p className="font-semibold text-foreground">{item.title}</p>
            <p className="leading-relaxed text-muted-foreground">
              {item.message}
            </p>
            {item.actionHref && item.actionLabel ? (
              <div className="pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={item.actionHref as Route} />}
                  onClick={() => onDismiss(item.id)}
                  className="h-7 gap-1 bg-surface-subtle text-[11px]"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => onDismiss(item.id)}
          aria-label="Dismiss notification"
          className="size-6 shrink-0 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function NotificationToastViewport() {
  const toasts = useNotificationStore((state) => state.toasts);
  const dismissToast = useNotificationStore((state) => state.dismissToast);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-label="Activity notifications"
      className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-5 sm:bottom-5"
    >
      {toasts.map((item) => (
        <NotificationToastCard
          key={item.id}
          item={item}
          onDismiss={dismissToast}
        />
      ))}
    </div>
  );
}

