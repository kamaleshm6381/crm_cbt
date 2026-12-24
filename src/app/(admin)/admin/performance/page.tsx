"use client";

import { useMemo, useState } from "react";
import { Award, BarChart3, PhoneCall, Target, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/common/page-header";
import { TablePagination } from "@/components/common/table-pagination";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CRM_ROLE_LABELS, type CrmRole } from "@/config/permissions";
import { SEED_FIELD_VISITS, SEED_USERS } from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClientsManagement } from "@/features/clients/hooks/useClientsManagement";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson } from "@/lib/storage/repository";
import type { CrmUserAccount, FieldVisitRecord } from "@/types/v3";

type PerfRange = "ALL" | "THIS_MONTH" | "THIS_WEEK";

export default function PerformancePage() {
  const { session } = useAuth();
  const { employees } = useEmployees();
  const { leads, calls, followUps, meetings } = useLeadsManagement();
  const { clients } = useClientsManagement();
  const [range, setRange] = useState<PerfRange>("ALL");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const users = useMemo(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson<readonly CrmUserAccount[]>(
      CRM_V3_STORAGE_KEYS.users,
      SEED_USERS,
    ).data;
  }, []);

  const visits = useMemo(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson<readonly FieldVisitRecord[]>(
      CRM_V3_STORAGE_KEYS.fieldVisits,
      SEED_FIELD_VISITS,
    ).data;
  }, []);

  const rows = useMemo(() => {
    const canSeeAll =
      session?.role === "ADMIN" || session?.role === "SALES_MANAGER";

    return employees
      .map((emp) => {
        const user = users.find((u) => u.employeeId === emp.id);
        const role: CrmRole = user?.role ?? "TELECALLER";

        const leadsCreated = leads.filter((l) => l.createdBy === emp.id).length;
        const validLeads = leads.filter(
          (l) => l.createdBy === emp.id && l.status !== "WRONG_NUMBER",
        ).length;
        const assignedLeads = leads.filter(
          (l) => l.assignedEmployeeId === emp.id || l.followUpOwnerId === emp.id,
        ).length;
        const empCalls = calls.filter((c) => c.employeeId === emp.id);
        const connectedCalls = empCalls.filter(
          (c) => c.outcome !== "WRONG_NUMBER",
        ).length;
        const empFollowUps = followUps.filter((f) => f.employeeId === emp.id);
        const completedFollowUps = empFollowUps.filter(
          (f) => f.status === "COMPLETED",
        ).length;
        const empMeetings = meetings.filter((m) => m.employeeId === emp.id).length;
        const empVisits = visits.filter((v) => v.fieldExecutiveId === emp.id);
        const completedVisits = empVisits.filter(
          (v) => v.status === "COMPLETED",
        ).length;

        // Avoid duplicate conversion credit: attribute conversion to followUpOwnerId (or assignedEmployeeId)
        const conversions = leads.filter(
          (l) =>
            l.status === "CONVERTED" &&
            (l.followUpOwnerId ?? l.assignedEmployeeId) === emp.id,
        ).length;

        const revenueInr = clients
          .filter((c) => c.assignedEmployeeId === emp.id)
          .reduce((sum, c) => sum + c.billAmountInr, 0);

        const targetPct = Math.min(
          100,
          Math.round(
            ((leadsCreated + empCalls.length + completedVisits * 2 + conversions * 3) /
              Math.max(1, emp.monthlyLeadTarget + emp.monthlyCallTarget)) *
              100,
          ),
        );

        return {
          emp,
          role,
          leadsCreated,
          validLeads,
          assignedLeads,
          totalCalls: empCalls.length,
          connectedCalls,
          completedFollowUps,
          empMeetings,
          assignedVisits: empVisits.length,
          completedVisits,
          conversions,
          revenueInr,
          targetPct,
        };
      })
      .filter((r) => {
        if (!canSeeAll && session && r.emp.id !== session.employeeId) {
          return false;
        }
        if (roleFilter !== "ALL" && r.role !== roleFilter) return false;
        return true;
      })
      .sort((a, b) => b.conversions - a.conversions || b.totalCalls - a.totalCalls);
  }, [employees, users, leads, calls, followUps, meetings, visits, clients, session, roleFilter]);

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, page, pageSize]);

  const totalTeamRevenue = rows.reduce((s, r) => s + r.revenueInr, 0);
  const totalConversions = rows.reduce((s, r) => s + r.conversions, 0);
  const totalCalls = rows.reduce((s, r) => s + r.totalCalls, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics & KPIs"
        title="Employee & Team Performance"
        description="Live role-specific KPIs calculated directly from LocalStorage CRM records (without duplicate conversion credit)."
        actions={
          <div className="flex gap-2">
            <Select value={range} onValueChange={(v) => setRange(v as PerfRange)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Time (v3)</SelectItem>
                <SelectItem value="THIS_MONTH">This Month</SelectItem>
                <SelectItem value="THIS_WEEK">This Week</SelectItem>
              </SelectContent>
            </Select>
            {(session?.role === "ADMIN" || session?.role === "SALES_MANAGER") ? (
              <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v ?? "ALL")}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Roles</SelectItem>
                  <SelectItem value="LEAD_GENERATOR">Lead Generators</SelectItem>
                  <SelectItem value="TELECALLER">Telecallers</SelectItem>
                  <SelectItem value="FIELD_EXECUTIVE">Field Executives</SelectItem>
                  <SelectItem value="DEPARTMENT_EMPLOYEE">Department Specialists</SelectItem>
                  <SelectItem value="SALES_MANAGER">Sales Managers</SelectItem>
                </SelectContent>
              </Select>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Evaluated Staff" value={rows.length} tone="primary" icon={<Users className="size-4" />} />
        <StatCard title="Total Calls Logged" value={totalCalls} tone="default" icon={<PhoneCall className="size-4" />} />
        <StatCard title="Attributed Conversions" value={totalConversions} tone="success" icon={<Award className="size-4" />} />
        <StatCard title="Attributed Revenue" value={formatInrAmount(totalTeamRevenue)} tone="warning" icon={<Target className="size-4" />} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="size-4 text-primary" />
            Employee Activity &amp; Conversion Comparison
          </CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows.slice(0, 12).map((r) => ({
              name: r.emp.name.split(" ")[0],
              Leads: r.leadsCreated + r.assignedLeads,
              Calls: r.totalCalls,
              Visits: r.completedVisits,
              Conversions: r.conversions,
            }))}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="Leads" fill="#6C5DD3" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Calls" fill="#4BA3FF" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Visits" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Conversions" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Role-Specific Leaderboard &amp; Target vs Actual</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Employee</th>
                  <th className="py-2.5 pr-4 font-semibold">Role</th>
                  <th className="py-2.5 pr-4 font-semibold">Created / Assigned</th>
                  <th className="py-2.5 pr-4 font-semibold">Calls (Conn.)</th>
                  <th className="py-2.5 pr-4 font-semibold">Follow-ups Done</th>
                  <th className="py-2.5 pr-4 font-semibold">Visits Done</th>
                  <th className="py-2.5 pr-4 font-semibold">Conversions</th>
                  <th className="py-2.5 text-right font-semibold">Target %</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((r) => (
                  <tr key={r.emp.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{r.emp.name}</div>
                      <div className="text-xs text-muted-foreground">{r.emp.employeeCode}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone="info">{CRM_ROLE_LABELS[r.role]}</StatusBadge>
                    </td>
                    <td className="py-3 pr-4 text-xs">{r.leadsCreated} / {r.assignedLeads}</td>
                    <td className="py-3 pr-4 text-xs">{r.totalCalls} ({r.connectedCalls})</td>
                    <td className="py-3 pr-4 text-xs">{r.completedFollowUps}</td>
                    <td className="py-3 pr-4 text-xs">{r.completedVisits} / {r.assignedVisits}</td>
                    <td className="py-3 pr-4 font-semibold text-emerald-600">{r.conversions}</td>
                    <td className="py-3 text-right font-semibold">{r.targetPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={rows.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </CardContent>
      </Card>
    </div>
  );
}
