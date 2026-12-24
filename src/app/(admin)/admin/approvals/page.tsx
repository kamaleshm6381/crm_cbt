"use client";

import { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageSquareWarning,
  XCircle,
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
  SEED_CLIENT_LIFECYCLES,
  SEED_DEPARTMENT_MEETINGS,
} from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClientsManagement } from "@/features/clients/hooks/useClientsManagement";
import { createInitialLifecycleRecord } from "@/features/clients/services/client-lifecycle.service";
import { buildDefaultClientFromLead } from "@/features/clients/utils/client.utils";
import { triggerConvertedClientBillingSetup } from "@/features/clients/stores/client-conversion-store";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import type { ClientLifecycleRecord } from "@/features/clients/types/lifecycle.types";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import type { StatusTone } from "@/types";
import {
  APPROVAL_REQUEST_TYPES,
  type ApprovalRequestRecord,
  type ApprovalRequestType,
  type ApprovalStatus,
  type DepartmentMeetingRecord,
} from "@/types/v3";

const TYPE_LABELS: Record<ApprovalRequestType, string> = {
  CONVERSION_REQUEST: "Conversion Requests",
  LOST_REQUEST: "Lost Lead Requests",
  MEETING_REPORT: "Meeting Reports",
  MEETING_RESCHEDULE: "Meeting Reschedule Requests",
  FIELD_VISIT_REPORT: "Field Visit Reports",
};

const APPROVAL_TONE: Record<ApprovalStatus, StatusTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  MORE_INFO_REQUESTED: "info",
  RETURNED_FOR_CORRECTION: "warning",
};

export default function ManagerApprovalCenterPage() {
  const { session, can } = useAuth();
  const { leads, changeLeadStatus } = useLeadsManagement();
  const { clients, ensureClientForConvertedLead } = useClientsManagement();

  const [approvals, setApprovals] = useState<readonly ApprovalRequestRecord[]>(
    () => {
      ensureCrmV3Bootstrapped();
      return readStorageJson(
        CRM_V3_STORAGE_KEYS.approvals,
        SEED_APPROVAL_REQUESTS,
      ).data;
    },
  );

  const [activeType, setActiveType] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("PENDING");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Decision Modal
  const [decisionTarget, setDecisionTarget] = useState<{
    record: ApprovalRequestRecord;
    action: ApprovalStatus;
  } | null>(null);
  const [decisionReason, setDecisionReason] = useState("");

  const filtered = useMemo(() => {
    return approvals.filter((a) => {
      if (activeType !== "ALL" && a.type !== activeType) return false;
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      return true;
    });
  }, [approvals, activeType, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  function handleDecisionConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!decisionTarget || !session) return;

    const { record, action } = decisionTarget;
    const now = new Date().toISOString();
    const reason = decisionReason.trim() || `Marked ${action} by ${session.fullName}`;

    const nextApprovals = approvals.map((a) =>
      a.id === record.id
        ? {
            ...a,
            status: action,
            decisionReason: reason,
            decidedById: session.employeeId,
            decidedByName: session.fullName,
            decidedAt: now,
            updatedAt: now,
          }
        : a,
    );
    setApprovals(nextApprovals);
    writeStorageJson(CRM_V3_STORAGE_KEYS.approvals, nextApprovals);

    // Coordinate downstream module updates
    const linkedLead = leads.find((l) => l.id === record.leadId);

    if (record.type === "CONVERSION_REQUEST" && linkedLead) {
      if (action === "APPROVED") {
        changeLeadStatus({
          leadId: linkedLead.id,
          status: "CONVERTED",
          followUpDate: "",
          followUpTime: "",
          meetingDate: "",
          meetingTime: "",
          meetingMode: "IN_PERSON",
          meetingLocation: "",
          futureContactDate: "",
          futurePeriodLabel: "",
          notes: `Conversion approved by ${session.fullName}: ${reason}`,
        });

        // Ensure exactly one Client + ClientLifecycleRecord exists for this confirmed lead
        const existingClient = clients.find((c) => c.leadId === linkedLead.id);
        const createdClient = existingClient
          ? existingClient
          : ensureClientForConvertedLead(linkedLead);
        const targetClient =
          createdClient ?? buildDefaultClientFromLead(linkedLead, clients);

        const existingLifecycles = readStorageJson<
          readonly ClientLifecycleRecord[]
        >(CRM_V3_STORAGE_KEYS.clientLifecycle, SEED_CLIENT_LIFECYCLES).data;
        if (!existingLifecycles.some((lc) => lc.leadId === linkedLead.id)) {
          const newLifecycle = createInitialLifecycleRecord({
            client: targetClient,
            leadCreatorId: linkedLead.createdBy,
            actorName: session.fullName,
          });
          writeStorageJson(CRM_V3_STORAGE_KEYS.clientLifecycle, [
            newLifecycle,
            ...existingLifecycles,
          ]);
        }

        triggerConvertedClientBillingSetup(linkedLead);
      } else if (action === "REJECTED") {
        changeLeadStatus({
          leadId: linkedLead.id,
          status: "NEGOTIATION_IN_PROGRESS",
          followUpDate: "",
          followUpTime: "",
          meetingDate: "",
          meetingTime: "",
          meetingMode: "IN_PERSON",
          meetingLocation: "",
          futureContactDate: "",
          futurePeriodLabel: "",
          notes: `Conversion rejected by ${session.fullName}: ${reason}`,
        });
      }
    } else if (record.type === "LOST_REQUEST" && linkedLead) {
      if (action === "APPROVED") {
        changeLeadStatus({
          leadId: linkedLead.id,
          status: "LOST",
          followUpDate: "",
          followUpTime: "",
          meetingDate: "",
          meetingTime: "",
          meetingMode: "IN_PERSON",
          meetingLocation: "",
          futureContactDate: "",
          futurePeriodLabel: "",
          notes: `Lost request approved by ${session.fullName}: ${reason}`,
        });
      } else if (action === "REJECTED") {
        changeLeadStatus({
          leadId: linkedLead.id,
          status: "FOLLOW_UP_REQUIRED",
          followUpDate: "",
          followUpTime: "",
          meetingDate: "",
          meetingTime: "",
          meetingMode: "IN_PERSON",
          meetingLocation: "",
          futureContactDate: "",
          futurePeriodLabel: "",
          notes: `Lost request rejected by ${session.fullName}: ${reason}`,
        });
      }
    } else if (record.type === "MEETING_REPORT" && record.relatedEntityId) {
      const meetings = readStorageJson<readonly DepartmentMeetingRecord[]>(
        CRM_V3_STORAGE_KEYS.meetings,
        SEED_DEPARTMENT_MEETINGS,
      ).data;
      const nextMeetings = meetings.map((m) =>
        m.id === record.relatedEntityId
          ? {
              ...m,
              status:
                action === "APPROVED"
                  ? ("MANAGER_REVIEWED" as const)
                  : action === "RETURNED_FOR_CORRECTION"
                    ? ("MEETING_IN_PROGRESS" as const)
                    : m.status,
              managerReview: {
                decision:
                  action === "APPROVED"
                    ? ("APPROVED" as const)
                    : action === "RETURNED_FOR_CORRECTION"
                      ? ("RETURNED_FOR_CORRECTION" as const)
                      : ("MORE_INFO_REQUESTED" as const),
                notes: reason,
                reviewedById: session.employeeId,
                reviewedByName: session.fullName,
                reviewedAt: now,
              },
              updatedAt: now,
            }
          : m,
      );
      writeStorageJson(CRM_V3_STORAGE_KEYS.meetings, nextMeetings);
    }

    notifyCrm({
      title: `Approval ${action}`,
      message: `${record.title} marked ${action}.`,
      tone: action === "APPROVED" ? "success" : "warning",
      category: "sales_pipeline",
    });

    setDecisionTarget(null);
    setDecisionReason("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales Manager Control"
        title="Manager Approval Center"
        description="Review and decide on Conversion Requests, Lost Lead Requests, Meeting Reports, Meeting Reschedules, and Field Visit Reports."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Pending Approvals"
          value={approvals.filter((a) => a.status === "PENDING").length}
          tone="warning"
          icon={<Clock className="size-4" />}
        />
        <StatCard
          title="Conversion Requests"
          value={
            approvals.filter(
              (a) => a.type === "CONVERSION_REQUEST" && a.status === "PENDING",
            ).length
          }
          tone="primary"
          icon={<CheckCircle2 className="size-4" />}
        />
        <StatCard
          title="Meeting Reports Pending"
          value={
            approvals.filter(
              (a) => a.type === "MEETING_REPORT" && a.status === "PENDING",
            ).length
          }
          tone="default"
          icon={<ClipboardList className="size-4" />}
        />
        <StatCard
          title="Approved Decisions"
          value={approvals.filter((a) => a.status === "APPROVED").length}
          tone="success"
          icon={<Award className="size-4" />}
        />
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={activeType === "ALL" ? "default" : "outline"}
          onClick={() => {
            setActiveType("ALL");
            setPage(1);
          }}
        >
          All Requests ({approvals.length})
        </Button>
        {APPROVAL_REQUEST_TYPES.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={activeType === t ? "default" : "outline"}
            onClick={() => {
              setActiveType(t);
              setPage(1);
            }}
          >
            {TYPE_LABELS[t]} (
            {approvals.filter((a) => a.type === t && a.status === "PENDING").length}
            )
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Approval Queue</CardTitle>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v ?? "PENDING");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PENDING">Pending Review</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
              <SelectItem value="MORE_INFO_REQUESTED">
                More Info Requested
              </SelectItem>
              <SelectItem value="RETURNED_FOR_CORRECTION">
                Returned for Correction
              </SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Request</th>
                  <th className="py-2.5 pr-4 font-semibold">Lead / Customer</th>
                  <th className="py-2.5 pr-4 font-semibold">Requested By</th>
                  <th className="py-2.5 pr-4 font-semibold">Details</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Decision</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((a) => (
                  <tr
                    key={a.id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="py-3 pr-4">
                      <StatusBadge tone="info">{TYPE_LABELS[a.type]}</StatusBadge>
                      <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                        {a.id}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium">{a.customerName}</div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {a.leadId}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs">{a.requestedByName}</td>
                    <td className="py-3 pr-4 max-w-xs text-xs text-muted-foreground">
                      <p className="line-clamp-2">{a.details}</p>
                      {a.decisionReason ? (
                        <p className="mt-1 font-medium text-foreground">
                          Decision: {a.decisionReason}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={APPROVAL_TONE[a.status]}>
                        {a.status}
                      </StatusBadge>
                    </td>
                    <td className="py-3 text-right">
                      {can("approvals", "APPROVE") && a.status === "PENDING" ? (
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button
                            size="sm"
                            onClick={() =>
                              setDecisionTarget({ record: a, action: "APPROVED" })
                            }
                          >
                            <CheckCircle2 className="mr-1 size-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setDecisionTarget({
                                record: a,
                                action: "MORE_INFO_REQUESTED",
                              })
                            }
                          >
                            <MessageSquareWarning className="mr-1 size-3.5" />
                            More Info
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              setDecisionTarget({ record: a, action: "REJECTED" })
                            }
                          >
                            <XCircle className="mr-1 size-3.5" />
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {a.decidedByName ?? "—"}
                        </span>
                      )}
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

      <Dialog
        open={Boolean(decisionTarget)}
        onOpenChange={(o) => !o && setDecisionTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decisionTarget?.action} — {decisionTarget?.record.customerName}
            </DialogTitle>
            <DialogDescription>
              {decisionTarget?.record.title}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDecisionConfirm} className="space-y-3">
            <div className="space-y-1">
              <Label>Decision Reason / Manager Notes</Label>
              <Textarea
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                required
                rows={3}
                placeholder="Record business justification or instructions..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDecisionTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Confirm Decision</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
