"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { Bell, CheckCheck, History } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SEED_ACTIVITY_LOGS, SEED_NOTIFICATIONS } from "@/data/seed-v3";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { useNotificationStore } from "@/stores/notification-store";
import type { CrmActivityLogRecord, CrmStoredNotification } from "@/types/v3";

export default function NotificationsPage() {
  const liveNotifications = useNotificationStore((s) => s.notifications);
  const [stored, setStored] = useState<readonly CrmStoredNotification[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.notifications, SEED_NOTIFICATIONS).data;
  });
  const [logs] = useState<readonly CrmActivityLogRecord[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.activityLogs, SEED_ACTIVITY_LOGS).data;
  });

  function markAllRead() {
    const next = stored.map((n) => ({ ...n, read: true }));
    setStored(next);
    writeStorageJson(CRM_V3_STORAGE_KEYS.notifications, next);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System"
        title="Notifications & Activity Logs"
        description="Centralized workspace alerts, assignment notices, billing reminders, and audit activity trail."
        actions={
          <Button variant="outline" onClick={markAllRead}>
            <CheckCheck className="mr-1.5 size-4" /> Mark All Read
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="size-4 text-primary" />
              Workspace Notifications ({liveNotifications.length + stored.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-[540px] overflow-y-auto">
            {liveNotifications.map((n) => (
              <div key={n.id} className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{n.title}</span>
                  <StatusBadge tone={n.tone === "error" ? "danger" : n.tone}>Live</StatusBadge>
                </div>
                <p className="mt-1 text-muted-foreground">{n.message}</p>
              </div>
            ))}
            {stored.map((n) => (
              <div key={n.id} className="rounded-lg border border-border p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{n.title}</span>
                  <StatusBadge tone={n.read ? "neutral" : "warning"}>
                    {n.read ? "Read" : "Unread"}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-muted-foreground">{n.message}</p>
                {n.actionHref ? (
                  <Link href={n.actionHref as Route} className="mt-1.5 inline-block font-medium text-primary hover:underline">
                    Open Module →
                  </Link>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="size-4 text-primary" />
              System Activity Logs ({logs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-[540px] overflow-y-auto">
            {logs.map((log) => (
              <div key={log.id} className="rounded-lg border border-border p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{log.actorName}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{log.action}</span>
                </div>
                <p className="mt-1 text-muted-foreground">{log.summary}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
