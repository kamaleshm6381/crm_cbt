"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Clock, FileText, IndianRupee, Plus } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { TablePagination } from "@/components/common/table-pagination";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SEED_QUOTATIONS } from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import type { Quotation, QuotationStatus, StatusTone } from "@/types";

const QUOTE_TONE: Record<QuotationStatus, StatusTone> = {
  draft: "neutral",
  sent: "info",
  approved: "success",
  rejected: "danger",
  expired: "warning",
};

export default function QuotationsPage() {
  const { session, can } = useAuth();
  const { leads } = useLeadsManagement();

  const [quotations, setQuotations] = useState<readonly Quotation[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.quotations, SEED_QUOTATIONS).data;
  });

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [open, setOpen] = useState(false);
  const [leadId, setLeadId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("95000");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotations.filter((qt) => {
      if (statusFilter !== "ALL" && qt.status !== statusFilter) return false;
      if (!q) return true;
      return (
        qt.quoteNumber.toLowerCase().includes(q) ||
        qt.customerName.toLowerCase().includes(q) ||
        qt.title.toLowerCase().includes(q)
      );
    });
  }, [quotations, statusFilter, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  function persist(next: readonly Quotation[]) {
    setQuotations(next);
    writeStorageJson(CRM_V3_STORAGE_KEYS.quotations, next);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const lead = leads.find((l) => l.id === leadId);
    const total = Number(amount);
    if (!lead || !Number.isFinite(total) || total <= 0 || !session) return;

    const now = new Date().toISOString();
    const newQt: Quotation = {
      id: `QT-${Date.now()}`,
      quoteNumber: `SCQ-2026-${201 + quotations.length}`,
      title: title.trim() || `${lead.businessName} — ${lead.requiredService}`,
      customerName: lead.businessName,
      leadId: lead.id,
      ownerId: session.employeeId,
      status: "sent",
      items: [
        {
          id: `LI-${Date.now()}`,
          description: lead.requiredService,
          quantity: 1,
          unitPrice: total,
        },
      ],
      totalAmount: total,
      validUntil: "2027-02-28T23:59:59Z",
      issuedAt: now,
    };

    persist([newQt, ...quotations]);
    notifyCrm({
      title: "Quotation Created",
      message: `${newQt.quoteNumber} (${formatInrAmount(total)}) issued for ${lead.businessName}.`,
      tone: "success",
      category: "sales_pipeline",
    });
    setOpen(false);
    setTitle("");
  }

  function handleApprove(id: string) {
    const next = quotations.map((q) =>
      q.id === id ? { ...q, status: "approved" as const } : q,
    );
    persist(next);
    notifyCrm({
      title: "Quotation Approved",
      message: "Quotation marked approved.",
      tone: "success",
      category: "sales_pipeline",
    });
  }

  const totalValue = quotations.reduce((sum, q) => sum + q.totalAmount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients & Revenue"
        title="Quotations"
        description="Prepare, track, and approve commercial INR quotations linked to leads and client contracts."
        actions={
          can("quotations", "CREATE") ? (
            <Button onClick={() => setOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              New Quotation
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Quotations" value={quotations.length} tone="primary" icon={<FileText className="size-4" />} />
        <StatCard title="Approved" value={quotations.filter((q) => q.status === "approved").length} tone="success" icon={<CheckCircle2 className="size-4" />} />
        <StatCard title="Sent / Pending" value={quotations.filter((q) => q.status === "sent").length} tone="warning" icon={<Clock className="size-4" />} />
        <StatCard title="Total Quoted Value" value={formatInrAmount(totalValue)} tone="default" icon={<IndianRupee className="size-4" />} />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Commercial Quotations</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search quote #, customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-60"
            />
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "ALL")}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Quote #</th>
                  <th className="py-2.5 pr-4 font-semibold">Customer &amp; Title</th>
                  <th className="py-2.5 pr-4 font-semibold">Amount (INR)</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((qt) => (
                  <tr key={qt.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold">{qt.quoteNumber}</td>
                    <td className="py-3 pr-4">
                      <div className="font-medium">{qt.customerName}</div>
                      <div className="text-xs text-muted-foreground">{qt.title}</div>
                    </td>
                    <td className="py-3 pr-4 font-semibold">{formatInrAmount(qt.totalAmount)}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={QUOTE_TONE[qt.status]}>{qt.status.toUpperCase()}</StatusBadge>
                    </td>
                    <td className="py-3 text-right">
                      {can("quotations", "APPROVE") && qt.status !== "approved" ? (
                        <Button size="sm" variant="outline" onClick={() => handleApprove(qt.id)}>
                          Approve
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Commercial Quotation</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <Label>Lead / Business</Label>
              <Select value={leadId} onValueChange={(v) => setLeadId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select a lead..." /></SelectTrigger>
                <SelectContent>
                  {leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.businessName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Quotation Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enterprise CRM Rollout" />
            </div>
            <div className="space-y-1">
              <Label>Total Amount (INR)</Label>
              <Input type="number" min={1000} value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={!leadId}>Issue Quotation</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
