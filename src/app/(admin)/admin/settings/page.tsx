"use client";

import { useRef, useState } from "react";
import { Download, RotateCcw, Settings, Upload } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { SEED_SETTINGS } from "@/data/seed-v3";
import { resetAndSeedCrmV3Storage } from "@/lib/storage/bootstrap";
import {
  CODE_BLAZA_CRM_DATA_VERSION,
  CRM_V3_STORAGE_KEYS,
  type CrmV3StorageKey,
} from "@/lib/storage/keys";
import {
  exportAllV3StorageSnapshot,
  readStorageJson,
  writeStorageJson,
} from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import { useUiStore } from "@/stores/ui-store";
import type { CrmSystemSettings } from "@/types/v3";

export default function SettingsPage() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const settings = readStorageJson<CrmSystemSettings>(
    CRM_V3_STORAGE_KEYS.settings,
    SEED_SETTINGS,
  ).data;

  function handleExportBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: CODE_BLAZA_CRM_DATA_VERSION,
      brand: siteConfig.name,
      data: exportAllV3StorageSnapshot(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `screw-crm-v3-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notifyCrm({
      title: "Workspace Backup Exported",
      message: "Full v3 LocalStorage JSON backup downloaded.",
      tone: "success",
      category: "lead_crud",
    });
  }

  function handleImportBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          readonly data?: Record<string, unknown>;
        };
        if (!parsed.data || typeof parsed.data !== "object") {
          throw new Error("Invalid backup file format");
        }
        const validKeys = new Set<string>(Object.values(CRM_V3_STORAGE_KEYS));
        for (const [key, val] of Object.entries(parsed.data)) {
          if (validKeys.has(key)) {
            writeStorageJson(key as CrmV3StorageKey, val);
          }
        }
        notifyCrm({
          title: "Backup Restored",
          message: "Workspace data restored. Reloading view...",
          tone: "success",
          category: "lead_crud",
        });
        window.location.reload();
      } catch {
        notifyCrm({
          title: "Restore Failed",
          message: "The selected JSON file is not a valid Screw CRM v3 backup.",
          tone: "error",
          category: "lead_crud",
        });
      }
    };
    reader.readAsText(file);
  }

  function handleResetDemoData() {
    resetAndSeedCrmV3Storage();
    setResetOpen(false);
    notifyCrm({
      title: "Demo Data Reset",
      message: `Reset to clean v${CODE_BLAZA_CRM_DATA_VERSION} seed dataset.`,
      tone: "info",
      category: "lead_crud",
    });
    window.location.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System"
        title="Settings, Backup & Restore"
        description="Manage Screw CRM appearance, LocalStorage backup/restore, and controlled v3.0.0 demo data reset."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings className="size-4 text-primary" />
              System &amp; Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-1 text-xs">
              <p><span className="font-semibold">Application:</span> {siteConfig.name}</p>
              <p><span className="font-semibold">Attribution:</span> {siteConfig.companyCredit}</p>
              <p><span className="font-semibold">Data Schema Version:</span> v{CODE_BLAZA_CRM_DATA_VERSION}</p>
              <p><span className="font-semibold">Currency:</span> {settings.currency} (₹)</p>
              <p><span className="font-semibold">Last Seed Reset:</span> {settings.lastDataResetAt}</p>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-semibold">Theme Preference</p>
              <div className="flex gap-2">
                {(["light", "dark", "system"] as const).map((mode) => (
                  <Button
                    key={mode}
                    size="sm"
                    variant={theme === mode ? "default" : "outline"}
                    onClick={() => setTheme(mode)}
                    className="capitalize"
                  >
                    {mode}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Workspace Backup, Restore &amp; Reset</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-muted-foreground">
            <p>
              All CRM operational data is stored in browser <code>localStorage</code> under versioned{" "}
              <code>code_blaza_crm_v3_*</code> keys. Export a full JSON snapshot or restore from a previous backup.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={handleExportBackup}>
                <Download className="mr-1.5 size-4" /> Export Full JSON Backup
              </Button>
              <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload className="mr-1.5 size-4" /> Restore from JSON
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={handleImportBackup}
              />
            </div>

            <div className="border-t border-border pt-3">
              <p className="mb-2 font-semibold text-destructive">Controlled Demo Data Reset</p>
              <Button size="sm" variant="destructive" onClick={() => setResetOpen(true)}>
                <RotateCcw className="mr-1.5 size-4" /> Reset to v3.0.0 Demo Seed
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        variant="danger"
        title="Reset LocalStorage to v3.0.0 Demo Seed?"
        description="This replaces all current Screw CRM v3 LocalStorage collections with the default 20+ interconnected demo records. Unrelated browser storage is untouched."
        confirmLabel="Confirm Reset"
        onConfirm={handleResetDemoData}
      />
    </div>
  );
}
