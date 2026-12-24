"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  IndianRupee,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { TablePagination } from "@/components/common/table-pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SEED_CLIENT_LIFECYCLES } from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ClientLifecycleDrawer } from "@/features/clients/components/ClientLifecycleDrawer";
import { useClientsManagement } from "@/features/clients/hooks/useClientsManagement";
import {
  computeClientPaymentSummary,
  updateClientDeployment,
  updateClientRequirement,
  updateMilestoneStep,
} from "@/features/clients/services/client-lifecycle.service";
import {
  CLIENT_LIFECYCLE_STATUSES,
  type ClientLifecycleMilestoneKey,
  type ClientLifecycleRecord,
  type LifecyclePaymentStatus,
} from "@/features/clients/types/lifecycle.types";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";

export default function ConfirmedClientsLifecyclePage() {
  const { session } = useAuth();
  const { clients, bills, payments, recordPayment } = useClientsManagement();

  const [lifecycles, setLifecycles] = useState<readonly ClientLifecycleRecord[]>(
    () => {
      ensureCrmV3Bootstrapped();
      return readStorageJson(
        CRM_V3_STORAGE_KEYS.clientLifecycle,
        SEED_CLIENT_LIFECYCLES,
      ).data;
    },
  );

  const [search, setSearch] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeClientId, setActiveClientId] = useState<string | null>(null);

  const canEdit =
    session?.role === "ADMIN" || session?.role === "SALES_MANAGER";

  const enriched = useMemo(() => {
    return lifecycles
      .filter((lc) => !lc.softDeleted)
      .map((lc) => ({
        lifecycle: lc,
        client: clients.find((c) => c.id === lc.clientId) ?? null,
        paymentSummary: computeClientPaymentSummary(
          lc.clientId,
          bills,
          payments,
        ),
      }));
  }, [lifecycles, clients, bills, payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter(({ lifecycle, paymentSummary }) => {
      if (
        lifecycleFilter !== "ALL" &&
        lifecycle.lifecycleStatus !== lifecycleFilter
      ) {
        return false;
      }
      if (
        paymentFilter !== "ALL" &&
        paymentSummary.paymentStatus !== (paymentFilter as LifecyclePaymentStatus)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        lifecycle.clientId.toLowerCase().includes(q) ||
        lifecycle.clientName.toLowerCase().includes(q) ||
        lifecycle.leadId.toLowerCase().includes(q)
      );
    });
  }, [enriched, search, lifecycleFilter, paymentFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const activeRow = useMemo(
    () => enriched.find((e) => e.lifecycle.clientId === activeClientId) ?? null,
    [enriched, activeClientId],
  );

  function persistLifecycles(next: readonly ClientLifecycleRecord[]) {
    setLifecycles(next);
    writeStorageJson(CRM_V3_STORAGE_KEYS.clientLifecycle, next);
  }

  function handleUpdateMilestone(params: {
    clientId: string;
    milestoneKey: ClientLifecycleMilestoneKey;
    date: string;
    notes?: string;
    documentRef?: string;
    allowOverride?: boolean;
    overrideReason?: string;
  }) {
    const res = updateMilestoneStep({
      records: lifecycles,
      ...params,
      actorName: session?.fullName ?? "Sales Manager",
      actorId: session?.employeeId,
    });
    if (res.ok) {
      persistLifecycles(res.records);
      notifyCrm({
        title: "Milestone Updated",
        message: `${params.milestoneKey} recorded (${params.date}).`,
        tone: "success",
        category: "client_billing",
      });
    }
    return { ok: res.ok, error: res.error };
  }

  function handleUpdateRequirement(params: {
    clientId: string;
    requirement: ClientLifecycleRecord["requirement"];
    reason: string;
  }) {
    const next = updateClientRequirement({
      records: lifecycles,
      ...params,
      actorName: session?.fullName ?? "Sales Manager",
      actorId: session?.employeeId,
    });
    persistLifecycles(next);
    notifyCrm({
      title: "Requirement Updated",
      message: "Requirement tracking & audit log saved.",
      tone: "success",
      category: "client_billing",
    });
  }

  function handleUpdateDeployment(params: {
    clientId: string;
    deployment: ClientLifecycleRecord["deployment"];
    reason: string;
    allowOverride?: boolean;
  }) {
    const res = updateClientDeployment({
      records: lifecycles,
      ...params,
      actorName: session?.fullName ?? "Sales Manager",
    });
    if (res.ok) {
      persistLifecycles(res.records);
      notifyCrm({
        title: "Deployment Updated",
        message: `Deployment status: ${params.deployment.deploymentStatus}.`,
        tone: "success",
        category: "client_billing",
      });
    }
    return { ok: res.ok, error: res.error };
  }

  function handleRecordPayment(params: {
    clientId: string;
    billId: string;
    amountInr: number;
    paymentDate: string;
    method: Parameters<typeof recordPayment>[1]["paymentMethod"];
    referenceNo: string;
    notes: string;
    allowOverpayment?: boolean;
    overpaymentReason?: string;
  }) {
    const bill = bills.find(
      (b) => b.id === params.billId || b.clientId === params.clientId,
    );
    if (!bill) {
      return {
        ok: false,
        error: "Create an invoice/bill for this client before recording payment.",
      };
    }
    recordPayment(params.clientId, {
      billId: bill.id,
      paidAmountInr: String(params.amountInr),
      paymentDate: params.paymentDate,
      dueDate: bill.dueDate,
      paymentMethod: params.method,
      referenceNo: params.referenceNo,
      notes: params.allowOverpayment
        ? `${params.notes} [Overpayment Authorized: ${params.overpaymentReason}]`
        : params.notes,
    });
    return { ok: true };
  }

  const pendingQuotations = enriched.filter(
    (e) => e.lifecycle.milestones.QUOTATION_SENT.status === "PENDING",
  ).length;
  const pendingTerms = enriched.filter(
    (e) => e.lifecycle.milestones.TERMS_SIGNED.status === "PENDING",
  ).length;
  const outstandingCount = enriched.filter(
    (e) => e.paymentSummary.outstandingBalanceInr > 0,
  ).length;
  const fullyPaidCount = enriched.filter(
    (e) => e.paymentSummary.paymentStatus === "FULLY_PAID",
  ).length;
  const pendingDeployments = enriched.filter(
    (e) => e.lifecycle.deployment.deploymentStatus !== "DEPLOYED",
  ).length;
  const deployedCount = enriched.filter(
    (e) => e.lifecycle.deployment.deploymentStatus === "DEPLOYED",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients & Revenue"
        title="Confirmed Client Lifecycle Management"
        description="Track every confirmed client across 7 ordered milestones: Confirmation, Requirement Received, Quotation, T&C, Invoice, Dynamic Payments, and Final Deployment."
      />

      {/* 7 Colorful KPI StatCards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard
          title="Confirmed Clients"
          value={enriched.length}
          tone="primary"
          icon={<ShieldCheck className="size-4" />}
        />
        <StatCard
          title="Pending Quotations"
          value={pendingQuotations}
          tone="warning"
          icon={<FileText className="size-4" />}
        />
        <StatCard
          title="Pending Agreements"
          value={pendingTerms}
          tone="warning"
          icon={<ClipboardList className="size-4" />}
        />
        <StatCard
          title="Outstanding Payments"
          value={outstandingCount}
          tone="danger"
          icon={<Clock className="size-4" />}
        />
        <StatCard
          title="Fully Paid"
          value={fullyPaidCount}
          tone="success"
          icon={<IndianRupee className="size-4" />}
        />
        <StatCard
          title="Pending Deployments"
          value={pendingDeployments}
          tone="default"
          icon={<Rocket className="size-4" />}
        />
        <StatCard
          title="Deployed Clients"
          value={deployedCount}
          tone="success"
          icon={<CheckCircle2 className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">
            Confirmed Clients Lifecycle Matrix
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search client ID, name, lead ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-60"
            />
            <Select
              value={lifecycleFilter}
              onValueChange={(v) => {
                setLifecycleFilter(v ?? "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Lifecycle Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Lifecycle Statuses</SelectItem>
                {CLIENT_LIFECYCLE_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={paymentFilter}
              onValueChange={(v) => {
                setPaymentFilter(v ?? "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Payment Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Payment Statuses</SelectItem>
                <SelectItem value="UNPAID">Unpaid</SelectItem>
                <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
                <SelectItem value="FULLY_PAID">Fully Paid</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-max min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="sticky left-0 z-20 bg-card py-2.5 pr-4 font-semibold">
                    Client ID
                  </th>
                  <th className="sticky left-[84px] z-20 bg-card py-2.5 pr-4 font-semibold shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                    Client Name
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">Confirmed Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Requirement Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Quotation Sent</th>
                  <th className="py-2.5 pr-4 font-semibold">T&amp;C Signed</th>
                  <th className="py-2.5 pr-4 font-semibold">Invoice Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Payment History</th>
                  <th className="py-2.5 pr-4 font-semibold">Total Invoice</th>
                  <th className="py-2.5 pr-4 font-semibold">Total Paid</th>
                  <th className="py-2.5 pr-4 font-semibold">Outstanding</th>
                  <th className="py-2.5 pr-4 font-semibold">Final Deployment</th>
                  <th className="py-2.5 pr-4 font-semibold">Lifecycle Status</th>
                  <th className="py-2.5 font-semibold">Last Updated By</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(({ lifecycle, paymentSummary }) => {
                  const m = lifecycle.milestones;
                  return (
                    <tr
                      key={lifecycle.id}
                      onClick={() => setActiveClientId(lifecycle.clientId)}
                      className="cursor-pointer border-b border-border/60 transition-colors hover:bg-muted/30 last:border-0"
                    >
                      <td className="sticky left-0 z-10 bg-card py-3 pr-4 font-mono font-semibold">
                        {lifecycle.clientId}
                      </td>
                      <td className="sticky left-[84px] z-10 bg-card py-3 pr-4 font-medium shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                        {lifecycle.clientName}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {lifecycle.confirmedDate}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {m.REQUIREMENT_RECEIVED.date ?? (
                          <span className="text-amber-600">Pending</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {m.QUOTATION_SENT.date ?? (
                          <span className="text-amber-600">Pending</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {m.TERMS_SIGNED.date ?? (
                          <span className="text-amber-600">Pending</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {m.INVOICE_GENERATED.date ?? (
                          <span className="text-amber-600">Pending</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveClientId(lifecycle.clientId);
                          }}
                          className="h-6 px-2 text-[11px]"
                        >
                          {paymentSummary.transactionCount} Txns
                        </Button>
                      </td>
                      <td className="py-3 pr-4 font-semibold whitespace-nowrap">
                        {formatInrAmount(paymentSummary.totalInvoiceAmountInr)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-emerald-600 whitespace-nowrap">
                        {formatInrAmount(paymentSummary.totalPaidAmountInr)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-amber-600 whitespace-nowrap">
                        {formatInrAmount(paymentSummary.outstandingBalanceInr)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {lifecycle.deployment.actualDeploymentDate ?? (
                          <span className="text-muted-foreground">
                            Not Completed
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <StatusBadge tone="info" size="sm">
                          {lifecycle.lifecycleStatus}
                        </StatusBadge>
                      </td>
                      <td className="py-3 whitespace-nowrap text-muted-foreground">
                        {lifecycle.lastUpdatedBy}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </CardContent>
      </Card>

      <ClientLifecycleDrawer
        open={Boolean(activeRow)}
        onOpenChange={(o) => !o && setActiveClientId(null)}
        lifecycle={activeRow?.lifecycle ?? null}
        client={activeRow?.client ?? null}
        bills={bills}
        payments={payments}
        canEdit={canEdit}
        actorName={session?.fullName ?? "Sales Manager"}
        onUpdateMilestone={handleUpdateMilestone}
        onUpdateRequirement={handleUpdateRequirement}
        onUpdateDeployment={handleUpdateDeployment}
        onRecordPayment={handleRecordPayment}
      />
    </div>
  );
}
