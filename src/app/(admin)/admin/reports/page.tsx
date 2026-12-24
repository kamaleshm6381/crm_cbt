"use client";

import { Building2, Download, FileSpreadsheet, IndianRupee, PhoneCall, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SEED_FIELD_VISITS } from "@/data/seed-v3";
import { useClientsManagement } from "@/features/clients/hooks/useClientsManagement";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { buildLeadsCsv, downloadCsvFile } from "@/features/leads/utils/lead-csv";
import { escapeCsvCell } from "@/lib/csv";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import type { FieldVisitRecord } from "@/types/v3";

export default function ReportsPage() {
  const { leads, employees, calls, followUps } = useLeadsManagement();
  const { clients, bills, renewals } = useClientsManagement();
  const visits = readStorageJson<readonly FieldVisitRecord[]>(
    CRM_V3_STORAGE_KEYS.fieldVisits,
    SEED_FIELD_VISITS,
  ).data;

  function exportLeads() {
    downloadCsvFile("screw-crm-leads-report.csv", buildLeadsCsv(leads, employees));
    notifyCrm({ title: "Leads CSV Exported", message: `${leads.length} lead rows exported.`, tone: "success", category: "lead_crud" });
  }

  function exportBilling() {
    const header = "Invoice #,Client ID,Title,Amount INR,Paid INR,Balance INR,Due Date,Status";
    const rows = bills.map((b) =>
      [b.invoiceNumber, b.clientId, b.title, String(b.amountInr), String(b.paidAmountInr), String(b.balanceInr), b.dueDate, b.status]
        .map(escapeCsvCell)
        .join(","),
    );
    downloadCsvFile("screw-crm-billing-report.csv", [header, ...rows].join("\r\n"));
    notifyCrm({ title: "Billing CSV Exported", message: `${bills.length} invoice rows exported.`, tone: "success", category: "client_billing" });
  }

  function exportVisits() {
    const header = "Visit Code,Lead ID,Business,Location,Date,Status,Outcome";
    const rows = visits.map((v) =>
      [v.visitCode, v.leadId, v.businessName, v.customerLocation, v.scheduledDate, v.status, v.outcome ?? ""]
        .map(escapeCsvCell)
        .join(","),
    );
    downloadCsvFile("screw-crm-field-visits-report.csv", [header, ...rows].join("\r\n"));
    notifyCrm({ title: "Field Visits CSV Exported", message: `${visits.length} visit rows exported.`, tone: "success", category: "meeting" });
  }

  const collectedInr = bills.reduce((s, b) => s + b.paidAmountInr, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics & Exports"
        title="CRM Reports"
        description="Operational summaries and CSV report exports derived directly from LocalStorage workspaces."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Leads" value={leads.length} tone="primary" icon={<UserPlus className="size-4" />} />
        <StatCard title="Total Calls / Follow-ups" value={`${calls.length} / ${followUps.length}`} tone="default" icon={<PhoneCall className="size-4" />} />
        <StatCard title="Active Clients" value={clients.length} tone="warning" icon={<Building2 className="size-4" />} />
        <StatCard title="Collected Revenue" value={formatInrAmount(collectedInr)} tone="success" icon={<IndianRupee className="size-4" />} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="size-4 text-primary" />
              Leads &amp; Attribution Report
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-muted-foreground">
            <p>Exports all {leads.length} leads with status, priority, source, location, and employee assignment.</p>
            <Button size="sm" onClick={exportLeads}>
              <Download className="mr-1.5 size-4" /> Export Leads CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="size-4 text-emerald-600" />
              Billing &amp; Collections Report
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-muted-foreground">
            <p>Exports {bills.length} client invoices and {renewals.length} renewal cycles in INR.</p>
            <Button size="sm" onClick={exportBilling}>
              <Download className="mr-1.5 size-4" /> Export Billing CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="size-4 text-amber-600" />
              Field Operations Report
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-muted-foreground">
            <p>Exports {visits.length} field visit assignments, statuses, and recorded outcomes.</p>
            <Button size="sm" onClick={exportVisits}>
              <Download className="mr-1.5 size-4" /> Export Visits CSV
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
