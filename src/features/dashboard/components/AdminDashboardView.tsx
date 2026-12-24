"use client";

import { useMemo } from "react";
import type { Route } from "next";
import Link from "next/link";
import {
  Activity,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  PhoneCall,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CRM_ROLE_LABELS } from "@/config/permissions";
import {
  SEED_ACTIVITY_LOGS,
  SEED_APPROVAL_REQUESTS,
  SEED_DEPARTMENT_MEETINGS,
  SEED_DEPARTMENTS,
  SEED_FIELD_VISITS,
  SEED_USERS,
} from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClientsManagement } from "@/features/clients/hooks/useClientsManagement";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson } from "@/lib/storage/repository";
import type {
  ApprovalRequestRecord,
  CrmActivityLogRecord,
  CrmUserAccount,
  DepartmentMeetingRecord,
  DepartmentRecord,
  FieldVisitRecord,
} from "@/types/v3";

const SOURCE_COLORS = ["#6C5DD3", "#4BA3FF", "#10B981", "#F59E0B", "#EC4899", "#64748B"];

export function AdminDashboardView() {
  const { session } = useAuth();
  const { leads, calls, followUps, meetings } = useLeadsManagement();
  const { clients } = useClientsManagement();
  const { employees } = useEmployees();

  const { users, departments, visits, deptMeetings, approvals, activityLogs } = useMemo(() => {
    ensureCrmV3Bootstrapped();
    return {
      users: readStorageJson<readonly CrmUserAccount[]>(
        CRM_V3_STORAGE_KEYS.users,
        SEED_USERS,
      ).data,
      departments: readStorageJson<readonly DepartmentRecord[]>(
        CRM_V3_STORAGE_KEYS.departments,
        SEED_DEPARTMENTS,
      ).data,
      visits: readStorageJson<readonly FieldVisitRecord[]>(
        CRM_V3_STORAGE_KEYS.fieldVisits,
        SEED_FIELD_VISITS,
      ).data,
      deptMeetings: readStorageJson<readonly DepartmentMeetingRecord[]>(
        CRM_V3_STORAGE_KEYS.meetings,
        SEED_DEPARTMENT_MEETINGS,
      ).data,
      approvals: readStorageJson<readonly ApprovalRequestRecord[]>(
        CRM_V3_STORAGE_KEYS.approvals,
        SEED_APPROVAL_REQUESTS,
      ).data,
      activityLogs: readStorageJson<readonly CrmActivityLogRecord[]>(
        CRM_V3_STORAGE_KEYS.activityLogs,
        SEED_ACTIVITY_LOGS,
      ).data,
    };
  }, []);

  const role = session?.role ?? "ADMIN";
  const empId = session?.employeeId ?? "";

  const scopedLeads = useMemo(() => {
    if (role === "ADMIN" || role === "SALES_MANAGER") return leads;
    if (role === "LEAD_GENERATOR") {
      return leads.filter(
        (l) => l.createdBy === empId || l.assignedEmployeeId === empId,
      );
    }
    if (role === "FIELD_EXECUTIVE") {
      const visitLeadIds = new Set(
        visits.filter((v) => v.fieldExecutiveId === empId).map((v) => v.leadId),
      );
      return leads.filter(
        (l) => l.fieldExecutiveId === empId || visitLeadIds.has(l.id),
      );
    }
    return leads.filter(
      (l) => l.assignedEmployeeId === empId || l.followUpOwnerId === empId,
    );
  }, [leads, visits, role, empId]);

  const myCalls = useMemo(
    () =>
      role === "ADMIN" || role === "SALES_MANAGER"
        ? calls
        : calls.filter((c) => c.employeeId === empId),
    [calls, role, empId],
  );

  const myFollowUps = useMemo(
    () =>
      role === "ADMIN" || role === "SALES_MANAGER"
        ? followUps
        : followUps.filter((f) => f.employeeId === empId),
    [followUps, role, empId],
  );

  const myMeetings = useMemo(
    () =>
      role === "ADMIN" || role === "SALES_MANAGER"
        ? meetings
        : meetings.filter((m) => m.employeeId === empId),
    [meetings, role, empId],
  );

  const myVisits = useMemo(
    () =>
      role === "ADMIN" || role === "SALES_MANAGER"
        ? visits
        : role === "FIELD_EXECUTIVE"
          ? visits.filter((v) => v.fieldExecutiveId === empId)
          : visits.filter((v) => v.requestedById === empId),
    [visits, role, empId],
  );

  const totalRevenueInr = useMemo(
    () => clients.reduce((sum, c) => sum + c.billAmountInr, 0),
    [clients],
  );

  const pipelineByStatus = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of scopedLeads) {
      counts.set(l.status, (counts.get(l.status) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([status, count]) => ({
      status,
      count,
    }));
  }, [scopedLeads]);

  const sourceBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of scopedLeads) {
      counts.set(l.source, (counts.get(l.source) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, value]) => ({
      name,
      value,
    }));
  }, [scopedLeads]);

  const kpiCards = useMemo(() => {
    if (role === "ADMIN") {
      return [
        { title: "Users / Employees", value: `${users.length} / ${employees.length}`, icon: <Users className="size-4" />, tone: "primary" as const },
        { title: "Departments", value: departments.length, icon: <Building2 className="size-4" />, tone: "success" as const },
        { title: "Total Leads", value: leads.length, icon: <UserPlus className="size-4" />, tone: "warning" as const },
        { title: "Clients & Revenue", value: `${clients.length} · ${formatInrAmount(totalRevenueInr)}`, icon: <TrendingUp className="size-4" />, tone: "default" as const },
      ];
    }
    if (role === "SALES_MANAGER") {
      return [
        { title: "Total / Unassigned Leads", value: `${leads.length} / ${leads.filter((l) => !l.assignedEmployeeId).length}`, icon: <UserPlus className="size-4" />, tone: "primary" as const },
        { title: "Unassigned Meetings", value: deptMeetings.filter((m) => m.status === "AWAITING_EMPLOYEE_ASSIGNMENT").length, icon: <Calendar className="size-4" />, tone: "warning" as const },
        { title: "Pending Approvals", value: approvals.filter((a) => a.status === "PENDING").length, icon: <CheckCircle2 className="size-4" />, tone: "danger" as const },
        { title: "Team Revenue", value: formatInrAmount(totalRevenueInr), icon: <TrendingUp className="size-4" />, tone: "success" as const },
      ];
    }
    if (role === "LEAD_GENERATOR") {
      return [
        { title: "My Submitted Leads", value: scopedLeads.length, icon: <UserPlus className="size-4" />, tone: "primary" as const },
        { title: "Valid Leads", value: scopedLeads.filter((l) => l.status !== "WRONG_NUMBER").length, icon: <CheckCircle2 className="size-4" />, tone: "success" as const },
        { title: "Assigned to Telecaller", value: scopedLeads.filter((l) => Boolean(l.assignedEmployeeId)).length, icon: <Users className="size-4" />, tone: "warning" as const },
        { title: "Approved Conversions", value: scopedLeads.filter((l) => l.status === "CONVERTED").length, icon: <Award className="size-4" />, tone: "default" as const },
      ];
    }
    if (role === "DEPARTMENT_EMPLOYEE") {
      const myAssignedMeetings = deptMeetings.filter((m) => m.assignedEmployeeId === empId);
      return [
        { title: "My Assigned Meetings", value: myAssignedMeetings.length, icon: <Calendar className="size-4" />, tone: "primary" as const },
        { title: "Pending Confirmation", value: myAssignedMeetings.filter((m) => m.status === "EMPLOYEE_ASSIGNED").length, icon: <Clock className="size-4" />, tone: "warning" as const },
        { title: "Reports Submitted", value: myAssignedMeetings.filter((m) => m.status === "REPORT_SUBMITTED" || m.status === "MANAGER_REVIEWED").length, icon: <CheckCircle2 className="size-4" />, tone: "success" as const },
        { title: "Manager Approved", value: myAssignedMeetings.filter((m) => m.status === "MANAGER_REVIEWED").length, icon: <Award className="size-4" />, tone: "default" as const },
      ];
    }
    if (role === "FIELD_EXECUTIVE") {
      return [
        { title: "My Assigned Visits", value: myVisits.length, icon: <MapPin className="size-4" />, tone: "primary" as const },
        { title: "Pending / Active", value: myVisits.filter((v) => ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(v.status)).length, icon: <Clock className="size-4" />, tone: "warning" as const },
        { title: "Completed Visits", value: myVisits.filter((v) => v.status === "COMPLETED").length, icon: <CheckCircle2 className="size-4" />, tone: "success" as const },
        { title: "Rescheduled", value: myVisits.filter((v) => v.status === "RESCHEDULED").length, icon: <Calendar className="size-4" />, tone: "danger" as const },
      ];
    }
    // TELECALLER
    return [
      { title: "My Assigned Leads", value: scopedLeads.length, icon: <UserPlus className="size-4" />, tone: "primary" as const },
      { title: "My Calls Logged", value: myCalls.length, icon: <PhoneCall className="size-4" />, tone: "success" as const },
      { title: "Pending Follow-ups", value: myFollowUps.filter((f) => f.status === "PENDING").length, icon: <Clock className="size-4" />, tone: "warning" as const },
      { title: "Approved Conversions", value: scopedLeads.filter((l) => l.status === "CONVERTED").length, icon: <Award className="size-4" />, tone: "default" as const },
    ];
  }, [
    role,
    users.length,
    employees.length,
    departments.length,
    leads,
    clients.length,
    totalRevenueInr,
    followUps,
    scopedLeads,
    deptMeetings,
    approvals,
    empId,
    myVisits,
    myCalls.length,
    myFollowUps,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${CRM_ROLE_LABELS[role]} Workspace`}
        title={`Welcome, ${session?.fullName ?? "User"}`}
        description="Live operational metrics computed directly from Screw CRM v3 LocalStorage records."
        actions={
          <div className="flex flex-wrap gap-2">
            {role === "FIELD_EXECUTIVE" ? (
              <Link href={"/admin/field-operations" as Route}>
                <Button size="sm">Open My Visits</Button>
              </Link>
            ) : role === "DEPARTMENT_EMPLOYEE" ? (
              <Link href={"/admin/meetings" as Route}>
                <Button size="sm">Open My Meetings</Button>
              </Link>
            ) : (
              <Link href={"/admin/leads" as Route}>
                <Button size="sm">Open Leads</Button>
              </Link>
            )}
            {role === "SALES_MANAGER" ? (
              <Link href={"/admin/approvals" as Route}>
                <Button size="sm" variant="outline">Approval Center</Button>
              </Link>
            ) : null}
            <Link href={"/admin/performance" as Route}>
              <Button size="sm" variant="outline">Performance KPIs</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((k) => (
          <StatCard
            key={k.title}
            title={k.title}
            value={k.value}
            icon={k.icon}
            tone={k.tone}
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Scoped Lead Status Distribution ({scopedLeads.length} leads)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineByStatus}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="status" fontSize={10} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#6C5DD3" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lead Sources</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sourceBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {sourceBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4 text-primary" />
              Recent CRM Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-72 overflow-y-auto">
            {activityLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-border/70 p-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold">{log.actorName}</p>
                  <p className="text-muted-foreground">{log.summary}</p>
                </div>
                <StatusBadge tone="info">{log.module}</StatusBadge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Operational Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Scheduled Meetings</span>
              <span className="font-semibold">{myMeetings.length}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Field Visits in Scope</span>
              <span className="font-semibold">{myVisits.length}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Follow-ups in Scope</span>
              <span className="font-semibold">{myFollowUps.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Platform Attribution</span>
              <span className="font-semibold text-primary">
                Code Blaza Technology
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
