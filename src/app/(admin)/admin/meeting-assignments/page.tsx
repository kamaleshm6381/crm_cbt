"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { TablePagination } from "@/components/common/table-pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Textarea } from "@/components/ui/textarea";
import {
  SEED_DEPARTMENT_MEETINGS,
  SEED_DEPARTMENTS,
  SEED_USERS,
} from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  assignDepartmentMeetingEmployee,
  getDepartmentEmployeesWithCapacity,
  MAX_MEETINGS_PER_EMPLOYEE_PER_DAY,
} from "@/features/meetings/services/meeting-workflow.service";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import type {
  CrmUserAccount,
  DepartmentMeetingRecord,
  DepartmentRecord,
} from "@/types/v3";

export default function MeetingAssignmentCenterPage() {
  const { session } = useAuth();

  const [meetings, setMeetings] = useState<readonly DepartmentMeetingRecord[]>(
    () => {
      ensureCrmV3Bootstrapped();
      return readStorageJson(
        CRM_V3_STORAGE_KEYS.meetings,
        SEED_DEPARTMENT_MEETINGS,
      ).data;
    },
  );
  const [departments] = useState<readonly DepartmentRecord[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.departments, SEED_DEPARTMENTS)
      .data;
  });
  const [users] = useState<readonly CrmUserAccount[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.users, SEED_USERS).data;
  });

  const meetingDepts = useMemo(
    () => departments.filter((d) => d.isMeetingDepartment && d.active),
    [departments],
  );

  const [deptFilter, setDeptFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Assign / Reassign Dialog
  const [assignTarget, setAssignTarget] =
    useState<DepartmentMeetingRecord | null>(null);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [assignReason, setAssignReason] = useState("");
  const [assignError, setAssignError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return meetings.filter((m) => {
      if (deptFilter !== "ALL" && m.departmentId !== deptFilter) return false;
      if (dateFilter && m.scheduledDate !== dateFilter) return false;
      if (unassignedOnly && m.assignedEmployeeId) return false;
      return true;
    });
  }, [meetings, deptFilter, dateFilter, unassignedOnly]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const deptCapacityOptions = useMemo(() => {
    if (!assignTarget) return [];
    return getDepartmentEmployeesWithCapacity({
      meetings,
      users,
      departmentId: assignTarget.departmentId,
      scheduledDate: assignTarget.scheduledDate,
      excludeMeetingId: assignTarget.id,
    });
  }, [assignTarget, meetings, users]);

  function openAssignDialog(m: DepartmentMeetingRecord) {
    setAssignTarget(m);
    const opts = getDepartmentEmployeesWithCapacity({
      meetings,
      users,
      departmentId: m.departmentId,
      scheduledDate: m.scheduledDate,
      excludeMeetingId: m.id,
    });
    const firstAvail = opts.find((o) => o.available)?.user.employeeId ?? "";
    setSelectedEmpId(m.assignedEmployeeId ?? firstAvail);
    setAssignReason("");
    setAssignError(null);
  }

  function handleAssignConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!assignTarget || !selectedEmpId || !session) return;
    setAssignError(null);

    const res = assignDepartmentMeetingEmployee({
      meetings,
      users,
      meetingId: assignTarget.id,
      employeeId: selectedEmpId,
      assignedById: session.employeeId,
      assignedByName: session.fullName,
      reason: assignReason.trim() || "Assigned by Sales Manager",
    });

    if (!res.ok) {
      setAssignError(res.error ?? "Assignment failed.");
      return;
    }

    setMeetings(res.meetings);
    writeStorageJson(CRM_V3_STORAGE_KEYS.meetings, res.meetings);
    notifyCrm({
      title: "Meeting Specialist Assigned",
      message: `${assignTarget.meetingCode} assigned (${assignTarget.scheduledDate}).`,
      tone: "success",
      category: "meeting",
    });
    setAssignTarget(null);
  }

  function handleCancelOrReject(
    m: DepartmentMeetingRecord,
    status: "CANCELLED" | "REJECTED",
  ) {
    const now = new Date().toISOString();
    const next = meetings.map((item) =>
      item.id === m.id ? { ...item, status, updatedAt: now } : item,
    );
    setMeetings(next);
    writeStorageJson(CRM_V3_STORAGE_KEYS.meetings, next);
    notifyCrm({
      title: `Meeting ${status}`,
      message: `${m.meetingCode} marked ${status}. Capacity slot released.`,
      tone: "warning",
      category: "meeting",
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales Manager Control"
        title="Meeting Assignment Center"
        description={`Assign department specialists to scheduled meetings. Enforces maximum ${MAX_MEETINGS_PER_EMPLOYEE_PER_DAY} active meetings per employee per calendar day.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Meeting Requests"
          value={meetings.length}
          tone="primary"
          icon={<Calendar className="size-4" />}
        />
        <StatCard
          title="Unassigned Meetings"
          value={
            meetings.filter(
              (m) => m.status === "AWAITING_EMPLOYEE_ASSIGNMENT",
            ).length
          }
          tone="warning"
          icon={<ClipboardCheck className="size-4" />}
        />
        <StatCard
          title="Active Assigned"
          value={
            meetings.filter((m) =>
              [
                "EMPLOYEE_ASSIGNED",
                "MEETING_CONFIRMED",
                "MEETING_IN_PROGRESS",
              ].includes(m.status),
            ).length
          }
          tone="success"
          icon={<UserCheck className="size-4" />}
        />
        <StatCard
          title="Specialist Departments"
          value={meetingDepts.length}
          tone="default"
          icon={<Users className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">
            Department Meeting Queue &amp; Capacity Control
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={deptFilter}
              onValueChange={(v) => {
                setDeptFilter(v ?? "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Departments</SelectItem>
                {meetingDepts.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="w-40"
            />
            <Button
              type="button"
              size="sm"
              variant={unassignedOnly ? "default" : "outline"}
              onClick={() => {
                setUnassignedOnly((v) => !v);
                setPage(1);
              }}
            >
              {unassignedOnly ? "Showing Unassigned" : "Unassigned Only"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Meeting #</th>
                  <th className="py-2.5 pr-4 font-semibold">Customer</th>
                  <th className="py-2.5 pr-4 font-semibold">Required Dept</th>
                  <th className="py-2.5 pr-4 font-semibold">Date &amp; Time</th>
                  <th className="py-2.5 pr-4 font-semibold">Assigned Employee</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Manager Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((m) => {
                  const dept = departments.find((d) => d.id === m.departmentId);
                  const assignee = users.find(
                    (u) => u.employeeId === m.assignedEmployeeId,
                  );
                  return (
                    <tr
                      key={m.id}
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="py-3 pr-4 font-mono text-xs font-semibold">
                        {m.meetingCode}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{m.customerName}</div>
                        <div className="text-xs text-muted-foreground">
                          {m.priority} Priority
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <StatusBadge tone="info">
                          {dept?.name ?? m.departmentId}
                        </StatusBadge>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div>{m.scheduledDate}</div>
                        <div className="text-muted-foreground">
                          {m.scheduledTime}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {assignee?.fullName ?? (
                          <span className="font-semibold text-amber-600">
                            Needs Assignment
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge
                          tone={
                            m.status === "AWAITING_EMPLOYEE_ASSIGNMENT"
                              ? "warning"
                              : m.status === "CANCELLED" || m.status === "REJECTED"
                                ? "danger"
                                : "success"
                          }
                        >
                          {m.status}
                        </StatusBadge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => openAssignDialog(m)}
                          >
                            {m.assignedEmployeeId ? "Reassign" : "Assign"}
                          </Button>
                          {m.status !== "CANCELLED" && m.status !== "REJECTED" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCancelOrReject(m, "CANCELLED")}
                            >
                              Cancel
                            </Button>
                          ) : null}
                        </div>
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

      {/* Assign Department Specialist Dialog */}
      <Dialog
        open={Boolean(assignTarget)}
        onOpenChange={(o) => !o && setAssignTarget(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Assign Specialist — {assignTarget?.meetingCode}
            </DialogTitle>
            <DialogDescription>
              Department:{" "}
              <strong>
                {
                  departments.find((d) => d.id === assignTarget?.departmentId)
                    ?.name
                }
              </strong>{" "}
              · Date: <strong>{assignTarget?.scheduledDate}</strong> (Max{" "}
              {MAX_MEETINGS_PER_EMPLOYEE_PER_DAY} active meetings/employee/day)
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignConfirm} className="space-y-3">
            <div className="space-y-1.5">
              <Label>
                Department Employees (Filtered to Required Department Only)
              </Label>
              <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-border p-2">
                {deptCapacityOptions.map(({ user, activeCount, available }) => (
                  <label
                    key={user.employeeId}
                    className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-xs transition-colors ${
                      selectedEmpId === user.employeeId
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="deptEmp"
                        value={user.employeeId}
                        checked={selectedEmpId === user.employeeId}
                        onChange={() => {
                          setSelectedEmpId(user.employeeId);
                          setAssignError(null);
                        }}
                      />
                      <span className="font-medium">{user.fullName}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                        available
                          ? "bg-emerald-500/10 text-emerald-700"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {available ? (
                        <CheckCircle2 className="size-3" />
                      ) : (
                        <AlertTriangle className="size-3" />
                      )}
                      {activeCount}/{MAX_MEETINGS_PER_EMPLOYEE_PER_DAY}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label>Assignment Note</Label>
              <Textarea
                value={assignReason}
                onChange={(e) => setAssignReason(e.target.value)}
                rows={2}
                placeholder="Specialist assigned based on domain fit..."
              />
            </div>

            {assignError ? (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {assignError}
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!selectedEmpId}>
                Confirm Assignment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
