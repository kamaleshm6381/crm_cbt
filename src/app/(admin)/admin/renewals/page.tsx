"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { AlertTriangle, Clock, IndianRupee, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { TablePagination } from "@/components/common/table-pagination";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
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
import { useClientsManagement } from "@/features/clients/hooks/useClientsManagement";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import type { RenewalCycleStatus } from "@/features/clients/types/client.types";
import type { StatusTone } from "@/types";

const RENEWAL_TONE: Record<RenewalCycleStatus, StatusTone> = {
  OVERDUE: "danger",
  DUE: "warning",
  UPCOMING: "info",
  RENEWED: "success",
  SKIPPED: "neutral",
};

export default function RenewalsPage() {
  const { renewals, clients } = useClientsManagement();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return renewals
      .map((r) => ({
        renewal: r,
        client: clients.find((c) => c.id === r.clientId) ?? null,
      }))
      .filter((row) => {
        if (statusFilter !== "ALL" && row.renewal.status !== statusFilter) return false;
        if (!q) return true;
        return (
          (row.client?.businessName.toLowerCase().includes(q) ?? false) ||
          row.renewal.id.toLowerCase().includes(q)
        );
      });
  }, [renewals, clients, statusFilter, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return enriched.slice(start, start + pageSize);
  }, [enriched, page, pageSize]);

  const totalRenewalValue = renewals.reduce((sum, r) => sum + r.renewalAmountInr, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients & Revenue"
        title="Contract Renewals"
        description="Track yearly and monthly contract renewal cycles, expiry dates, and overdue renewal alerts."
        actions={
          <Link href={"/admin/clients/notifications" as Route}>
            <Button variant="outline">View Alert Center</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Renewals" value={renewals.length} tone="primary" icon={<RotateCcw className="size-4" />} />
        <StatCard title="Overdue" value={renewals.filter((r) => r.status === "OVERDUE").length} tone="danger" icon={<AlertTriangle className="size-4" />} />
        <StatCard title="Due / Upcoming" value={renewals.filter((r) => r.status === "DUE" || r.status === "UPCOMING").length} tone="warning" icon={<Clock className="size-4" />} />
        <StatCard title="Renewal Pipeline (INR)" value={formatInrAmount(totalRenewalValue)} tone="success" icon={<IndianRupee className="size-4" />} />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Renewal Cycles</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search client or renewal ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-60"
            />
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "ALL")}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
                <SelectItem value="DUE">Due</SelectItem>
                <SelectItem value="UPCOMING">Upcoming</SelectItem>
                <SelectItem value="RENEWED">Renewed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Renewal ID</th>
                  <th className="py-2.5 pr-4 font-semibold">Client</th>
                  <th className="py-2.5 pr-4 font-semibold">Due Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Amount</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Profile</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(({ renewal, client }) => (
                  <tr key={renewal.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold">{renewal.id}</td>
                    <td className="py-3 pr-4 font-medium">{client?.businessName ?? renewal.clientId}</td>
                    <td className="py-3 pr-4 text-xs">{renewal.renewalDueDate}</td>
                    <td className="py-3 pr-4 font-semibold">{formatInrAmount(renewal.renewalAmountInr)}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={RENEWAL_TONE[renewal.status]}>{renewal.status}</StatusBadge>
                    </td>
                    <td className="py-3 text-right">
                      <Link href={`/admin/clients/${renewal.clientId}` as Route}>
                        <Button size="sm" variant="outline">Open Client</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={enriched.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </CardContent>
      </Card>
    </div>
  );
}
