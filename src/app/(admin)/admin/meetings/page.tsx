"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Plus,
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
  SEED_APPROVAL_REQUESTS,
  SEED_DEPARTMENT_MEETINGS,
  SEED_DEPARTMENTS,
  SEED_USERS,
} from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import {
  buildMeetingReportApprovalRequest,
  createDepartmentMeetingRequest,
} from "@/features/meetings/services/meeting-workflow.service";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import type { StatusTone } from "@/types";
import {
  DEPARTMENT_MEETING_TYPES,
  type ApprovalRequestRecord,
  type CrmUserAccount,
  type DepartmentMeetingRecord,
  type DepartmentMeetingReport,
  type DepartmentMeetingStatus,
  type DepartmentMeetingType,
  type DepartmentRecord,
} from "@/types/v3";

const MEETING_TONE: Record<DepartmentMeetingStatus, StatusTone> = {
  MEETING_REQUESTED: "info",
  MEETING_SCHEDULED: "info",
  AWAITING_EMPLOYEE_ASSIGNMENT: "warning",
  EMPLOYEE_ASSIGNED: "info",
  MEETING_CONFIRMED: "default",
  MEETING_IN_PROGRESS: "default",
  REPORT_SUBMITTED: "warning",
  MANAGER_REVIEWED: "success",
  RESCHEDULE_REQUESTED: "warning",
  RESCHEDULED: "info",
  EMPLOYEE_UNAVAILABLE: "danger",
  CUSTOMER_NOT_AVAILABLE: "danger",
  CANCELLED: "neutral",
  REJECTED: "danger",
};

export default function MeetingsPage() {
  const { session, can } = useAuth();
  const { leads } = useLeadsManagement();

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

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Schedule Meeting Dialog (Telecaller / Manager / Admin — NO employee selector for Telecaller!)
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [leadId, setLeadId] = useState("");
  const [departmentId, setDepartmentId] = useState(
    meetingDepts[0]?.id ?? "dept-digital-marketing",
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [meetingType, setMeetingType] = useState<DepartmentMeetingType>("Online");
  const [scheduledDate, setScheduledDate] = useState("2026-12-28");
  const [scheduledTime, setScheduledTime] = useState("11:00");
  const [location, setLocation] = useState("Google Meet");
  const [requirements, setRequirements] = useState("");

  // Reschedule / Unavailable Reason Dialog (Department Employee)
  const [reasonTarget, setReasonTarget] = useState<{
    meeting: DepartmentMeetingRecord;
    mode: "RESCHEDULE_REQUESTED" | "EMPLOYEE_UNAVAILABLE";
  } | null>(null);
  const [reasonText, setReasonText] = useState("");

  // Submit Meeting Report Dialog (Department Employee)
  const [reportTarget, setReportTarget] =
    useState<DepartmentMeetingRecord | null>(null);
  const [attendance, setAttendance] = useState<
    "ATTENDED" | "CUSTOMER_NO_SHOW" | "PARTIAL"
  >("ATTENDED");
  const [actualStartTime, setActualStartTime] = useState("10:00");
  const [actualEndTime, setActualEndTime] = useState("10:45");
  const [discussionSummary, setDiscussionSummary] = useState("");
  const [servicesDiscussed, setServicesDiscussed] = useState("");
  const [technicalRequirements, setTechnicalRequirements] = useState("");
  const [customerBudget, setCustomerBudget] = useState("₹1,20,000");
  const [interestLevel, setInterestLevel] = useState<"HIGH" | "MEDIUM" | "LOW">(
    "HIGH",
  );
  const [customerFeedback, setCustomerFeedback] = useState("");
  const [outcome, setOutcome] = useState("QUALIFIED_FOR_PROPOSAL");
  const [nextAction, setNextAction] = useState("Share commercial quotation");

  const scopedMeetings = useMemo(() => {
    if (!session) return [];
    if (session.role === "ADMIN" || session.role === "SALES_MANAGER") {
      return meetings;
    }
    if (session.role === "DEPARTMENT_EMPLOYEE") {
      return meetings.filter(
        (m) => m.assignedEmployeeId === session.employeeId,
      );
    }
    if (session.role === "TELECALLER") {
      return meetings.filter((m) => m.requestedBy === session.employeeId);
    }
    return [];
  }, [meetings, session]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedMeetings.filter((m) => {
      if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.customerName.toLowerCase().includes(q) ||
        m.meetingCode.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q)
      );
    });
  }, [scopedMeetings, search, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  function persistMeetings(next: readonly DepartmentMeetingRecord[]) {
    setMeetings(next);
    writeStorageJson(CRM_V3_STORAGE_KEYS.meetings, next);
  }

  function handleScheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || !session) return;

    const created = createDepartmentMeetingRequest({
      existingMeetings: meetings,
      leadId: lead.id,
      customerName: lead.businessName,
      contactPerson: lead.contactPerson,
      phone: lead.phone,
      title:
        title.trim() || `${lead.requiredService} Meeting — ${lead.businessName}`,
      description:
        description.trim() ||
        `Specialist consultation requested for ${lead.businessName}.`,
      departmentId,
      meetingType,
      meetingMode: meetingType === "Online" ? "ONLINE" : "IN_PERSON",
      scheduledDate,
      scheduledTime,
      location:
        location.trim() ||
        (meetingType === "Online" ? "Google Meet" : lead.fullAddress ?? lead.area),
      priority: lead.priority,
      customerRequirements:
        requirements.trim() || `Interested in ${lead.requiredService}.`,
      requestedBy: session.employeeId,
    });

    persistMeetings([created, ...meetings]);
    notifyCrm({
      title: "Meeting Request Scheduled",
      message: `${created.meetingCode} created with status AWAITING_EMPLOYEE_ASSIGNMENT for Sales Manager review.`,
      tone: "success",
      category: "meeting",
    });
    setScheduleOpen(false);
    setTitle("");
    setDescription("");
    setRequirements("");
  }

  function updateMeetingStatus(
    meeting: DepartmentMeetingRecord,
    nextStatus: DepartmentMeetingStatus,
  ) {
    const now = new Date().toISOString();
    const next = meetings.map((m) =>
      m.id === meeting.id ? { ...m, status: nextStatus, updatedAt: now } : m,
    );
    persistMeetings(next);
    notifyCrm({
      title: "Meeting Status Updated",
      message: `${meeting.meetingCode} is now ${nextStatus}.`,
      tone: "info",
      category: "meeting",
    });
  }

  function handleReasonSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reasonTarget || !reasonText.trim() || !session) return;
    const now = new Date().toISOString();
    const next = meetings.map((m) =>
      m.id === reasonTarget.meeting.id
        ? {
            ...m,
            status: reasonTarget.mode,
            rescheduleReason:
              reasonTarget.mode === "RESCHEDULE_REQUESTED"
                ? reasonText.trim()
                : m.rescheduleReason,
            unavailabilityReason:
              reasonTarget.mode === "EMPLOYEE_UNAVAILABLE"
                ? reasonText.trim()
                : m.unavailabilityReason,
            updatedAt: now,
          }
        : m,
    );
    persistMeetings(next);

    if (reasonTarget.mode === "RESCHEDULE_REQUESTED") {
      const existingApprovals = readStorageJson<readonly ApprovalRequestRecord[]>(
        CRM_V3_STORAGE_KEYS.approvals,
        SEED_APPROVAL_REQUESTS,
      ).data;
      const req: ApprovalRequestRecord = {
        id: `APR-${Date.now()}`,
        type: "MEETING_RESCHEDULE",
        leadId: reasonTarget.meeting.leadId,
        customerName: reasonTarget.meeting.customerName,
        requestedById: session.employeeId,
        requestedByName: session.fullName,
        assignedEmployeeId: reasonTarget.meeting.assignedEmployeeId,
        departmentId: reasonTarget.meeting.departmentId,
        relatedEntityId: reasonTarget.meeting.id,
        title: `Reschedule Request — ${reasonTarget.meeting.meetingCode}`,
        details: reasonText.trim(),
        status: "PENDING",
        submittedAt: now,
        updatedAt: now,
      };
      writeStorageJson(CRM_V3_STORAGE_KEYS.approvals, [req, ...existingApprovals]);
    }

    notifyCrm({
      title: "Meeting Request Updated",
      message: `${reasonTarget.meeting.meetingCode} marked ${reasonTarget.mode}.`,
      tone: "warning",
      category: "meeting",
    });
    setReasonTarget(null);
    setReasonText("");
  }

  function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTarget || !session) return;
    const now = new Date().toISOString();
    const report: DepartmentMeetingReport = {
      attendance,
      actualStartTime,
      actualEndTime,
      customerRequirements: reportTarget.customerRequirements,
      discussionSummary: discussionSummary.trim(),
      servicesDiscussed: servicesDiscussed.trim() || reportTarget.title,
      technicalRequirements: technicalRequirements.trim() || "Standard deployment",
      customerBudget: customerBudget.trim(),
      customerInterestLevel: interestLevel,
      customerFeedback: customerFeedback.trim() || "Positive feedback",
      outcome: outcome.trim(),
      nextAction: nextAction.trim(),
      followUpRecommendation: nextAction.trim(),
      submittedAt: now,
      submittedById: session.employeeId,
      submittedByName: session.fullName,
    };

    const updatedMeeting: DepartmentMeetingRecord = {
      ...reportTarget,
      status: "REPORT_SUBMITTED",
      meetingReport: report,
      updatedAt: now,
    };

    const nextMeetings = meetings.map((m) =>
      m.id === reportTarget.id ? updatedMeeting : m,
    );
    persistMeetings(nextMeetings);

    const existingApprovals = readStorageJson<readonly ApprovalRequestRecord[]>(
      CRM_V3_STORAGE_KEYS.approvals,
      SEED_APPROVAL_REQUESTS,
    ).data;
    const approval = buildMeetingReportApprovalRequest({
      meeting: updatedMeeting,
      report,
    });
    writeStorageJson(CRM_V3_STORAGE_KEYS.approvals, [
      approval,
      ...existingApprovals,
    ]);

    notifyCrm({
      title: "Meeting Report Submitted",
      message: `${reportTarget.meetingCode} report sent to Sales Manager Approval Center.`,
      tone: "success",
      category: "meeting",
    });
    setReportTarget(null);
    setDiscussionSummary("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Department Meetings"
        title={
          session?.role === "DEPARTMENT_EMPLOYEE"
            ? "My Assigned Meetings & Reports"
            : "Meetings & Department Consultations"
        }
        description={
          session?.role === "TELECALLER"
            ? "Schedule customer meetings by selecting the required department. Sales Manager assigns the specialist."
            : "Track department-based meetings, confirmations, execution, and manager-reviewed reports."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {can("meeting_assignments", "ASSIGN") ? (
              <Link href={"/admin/meeting-assignments" as Route}>
                <Button variant="outline">
                  <ClipboardCheck className="mr-1.5 size-4" />
                  Meeting Assignment Center
                </Button>
              </Link>
            ) : null}
            {can("meetings", "CREATE") ? (
              <Button onClick={() => setScheduleOpen(true)}>
                <Plus className="mr-1.5 size-4" />
                Schedule Department Meeting
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Scoped Meetings"
          value={scopedMeetings.length}
          tone="primary"
          icon={<Calendar className="size-4" />}
        />
        <StatCard
          title="Awaiting Assignment"
          value={
            scopedMeetings.filter(
              (m) => m.status === "AWAITING_EMPLOYEE_ASSIGNMENT",
            ).length
          }
          tone="warning"
          icon={<Clock className="size-4" />}
        />
        <StatCard
          title="Assigned / Confirmed"
          value={
            scopedMeetings.filter((m) =>
              [
                "EMPLOYEE_ASSIGNED",
                "MEETING_CONFIRMED",
                "MEETING_IN_PROGRESS",
              ].includes(m.status),
            ).length
          }
          tone="default"
          icon={<CheckCircle2 className="size-4" />}
        />
        <StatCard
          title="Reports Submitted / Reviewed"
          value={
            scopedMeetings.filter((m) =>
              ["REPORT_SUBMITTED", "MANAGER_REVIEWED"].includes(m.status),
            ).length
          }
          tone="success"
          icon={<FileText className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Department Meeting Schedule</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search meeting code, customer..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-60"
            />
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v ?? "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="AWAITING_EMPLOYEE_ASSIGNMENT">
                  Awaiting Assignment
                </SelectItem>
                <SelectItem value="EMPLOYEE_ASSIGNED">Assigned</SelectItem>
                <SelectItem value="MEETING_CONFIRMED">Confirmed</SelectItem>
                <SelectItem value="MEETING_IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="REPORT_SUBMITTED">Report Submitted</SelectItem>
                <SelectItem value="MANAGER_REVIEWED">Manager Reviewed</SelectItem>
                <SelectItem value="RESCHEDULE_REQUESTED">
                  Reschedule Requested
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Meeting #</th>
                  <th className="py-2.5 pr-4 font-semibold">Customer &amp; Title</th>
                  <th className="py-2.5 pr-4 font-semibold">Department</th>
                  <th className="py-2.5 pr-4 font-semibold">Schedule</th>
                  <th className="py-2.5 pr-4 font-semibold">Assigned Specialist</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((m) => {
                  const dept = departments.find((d) => d.id === m.departmentId);
                  const assignee = users.find(
                    (u) => u.employeeId === m.assignedEmployeeId,
                  );
                  const isAssignedToMe =
                    session?.employeeId === m.assignedEmployeeId;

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
                          {m.title}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {dept?.name ?? m.departmentId}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div>{m.scheduledDate}</div>
                        <div className="text-muted-foreground">
                          {m.scheduledTime} · {m.meetingType}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {assignee?.fullName ?? (
                          <span className="text-amber-600 font-medium">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge tone={MEETING_TONE[m.status]}>
                          {m.status}
                        </StatusBadge>
                      </td>
                      <td className="py-3 text-right">
                        {isAssignedToMe &&
                        can("meetings", "EDIT") &&
                        m.status !== "REPORT_SUBMITTED" &&
                        m.status !== "MANAGER_REVIEWED" ? (
                          <div className="flex flex-wrap justify-end gap-1">
                            {m.status === "EMPLOYEE_ASSIGNED" ? (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    updateMeetingStatus(m, "MEETING_CONFIRMED")
                                  }
                                >
                                  Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setReasonTarget({
                                      meeting: m,
                                      mode: "RESCHEDULE_REQUESTED",
                                    })
                                  }
                                >
                                  Reschedule
                                </Button>
                              </>
                            ) : null}
                            {m.status === "MEETING_CONFIRMED" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateMeetingStatus(m, "MEETING_IN_PROGRESS")
                                }
                              >
                                Start
                              </Button>
                            ) : null}
                            {(m.status === "MEETING_CONFIRMED" ||
                              m.status === "MEETING_IN_PROGRESS") ? (
                              <Button
                                size="sm"
                                onClick={() => setReportTarget(m)}
                              >
                                Submit Report
                              </Button>
                            ) : null}
                          </div>
                        ) : m.meetingReport ? (
                          <span className="text-xs text-emerald-600 font-medium">
                            Report Logged
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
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

      {/* Schedule Department Meeting Dialog (Telecaller CANNOT select employee) */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Schedule Department Meeting</DialogTitle>
            <DialogDescription>
              Select the customer lead and required specialist department. Sales
              Manager will assign the department employee.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleScheduleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label>Customer Lead</Label>
              <Select
                value={leadId}
                onValueChange={(v) => setLeadId(v ?? "")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a lead..." />
                </SelectTrigger>
                <SelectContent>
                  {leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.businessName} ({l.requiredService})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Required Department</Label>
                <Select
                  value={departmentId}
                  onValueChange={(v) =>
                    setDepartmentId(v ?? "dept-digital-marketing")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {meetingDepts.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Meeting Type</Label>
                <Select
                  value={meetingType}
                  onValueChange={(v) =>
                    setMeetingType(v as DepartmentMeetingType)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENT_MEETING_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Meeting Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Digital Marketing Strategy Consultation"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Time</Label>
                <Input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Location / Meeting Link</Label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Google Meet / Office / Customer Address"
              />
            </div>

            <div className="space-y-1">
              <Label>Customer Requirements</Label>
              <Textarea
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                rows={2}
                placeholder="Scope, budget, and key questions..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setScheduleOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!leadId}>
                Submit Meeting Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reschedule / Unavailable Reason Dialog */}
      <Dialog
        open={Boolean(reasonTarget)}
        onOpenChange={(o) => !o && setReasonTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Request Reschedule — {reasonTarget?.meeting.meetingCode}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReasonSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label>Reason</Label>
              <Textarea
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                required
                rows={3}
                placeholder="Explain why rescheduling is needed..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReasonTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Submit Request</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Submit Meeting Report Dialog */}
      <Dialog
        open={Boolean(reportTarget)}
        onOpenChange={(o) => !o && setReportTarget(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Submit Meeting Report — {reportTarget?.meetingCode}
            </DialogTitle>
            <DialogDescription>
              Customer: {reportTarget?.customerName}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportSubmit} className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Attendance</Label>
                <Select
                  value={attendance}
                  onValueChange={(v) =>
                    setAttendance(
                      v as "ATTENDED" | "CUSTOMER_NO_SHOW" | "PARTIAL",
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ATTENDED">Attended</SelectItem>
                    <SelectItem value="PARTIAL">Partial</SelectItem>
                    <SelectItem value="CUSTOMER_NO_SHOW">
                      Customer No-Show
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={actualStartTime}
                  onChange={(e) => setActualStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={actualEndTime}
                  onChange={(e) => setActualEndTime(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Interest Level</Label>
                <Select
                  value={interestLevel}
                  onValueChange={(v) =>
                    setInterestLevel(v as "HIGH" | "MEDIUM" | "LOW")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Customer Budget</Label>
                <Input
                  value={customerBudget}
                  onChange={(e) => setCustomerBudget(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Services Discussed</Label>
              <Input
                value={servicesDiscussed}
                onChange={(e) => setServicesDiscussed(e.target.value)}
                placeholder="e.g. SEO, Meta Ads, CRM Automation"
              />
            </div>

            <div className="space-y-1">
              <Label>Discussion Summary</Label>
              <Textarea
                value={discussionSummary}
                onChange={(e) => setDiscussionSummary(e.target.value)}
                required
                rows={2}
                placeholder="Key points discussed with the client..."
              />
            </div>

            <div className="space-y-1">
              <Label>Technical Requirements &amp; Feedback</Label>
              <Textarea
                value={technicalRequirements}
                onChange={(e) => setTechnicalRequirements(e.target.value)}
                rows={2}
                placeholder="Technical stack, integrations, customer feedback..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Outcome</Label>
                <Input
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Next Action</Label>
                <Input
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReportTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Submit Report to Manager</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
