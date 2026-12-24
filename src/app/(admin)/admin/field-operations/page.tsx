"use client";

import { useMemo, useState } from "react";
import { Calendar, CheckCircle2, MapPin, Plus, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { TablePagination } from "@/components/common/table-pagination";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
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
import { SEED_EMPLOYEES, SEED_FIELD_VISITS } from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import type { StatusTone } from "@/types";
import {
  FIELD_VISIT_OUTCOMES,
  FIELD_VISIT_STATUSES,
  type FieldVisitOutcome,
  type FieldVisitRecord,
  type FieldVisitStatus,
} from "@/types/v3";

const VISIT_TONE_MAP: Record<FieldVisitStatus, StatusTone> = {
  REQUESTED: "warning",
  ASSIGNED: "info",
  ACCEPTED: "info",
  IN_PROGRESS: "default",
  COMPLETED: "success",
  RESCHEDULED: "warning",
  CANCELLED: "danger",
};

export default function FieldOperationsPage() {
  const { session, can } = useAuth();
  const { leads } = useLeadsManagement();

  const [visits, setVisits] = useState<readonly FieldVisitRecord[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.fieldVisits, SEED_FIELD_VISITS)
      .data;
  });

  const fieldExecutives = useMemo(() => {
    const emps = readStorageJson(CRM_V3_STORAGE_KEYS.employees, SEED_EMPLOYEES).data;
    return emps.filter(
      (e) =>
        e.department === "Field Operations" ||
        e.designation === "Field Specialist" ||
        e.designation === "Territory Rep",
    );
  }, []);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [requestOpen, setRequestOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("2026-12-28");
  const [scheduledTime, setScheduledTime] = useState("11:00");
  const [purpose, setPurpose] = useState("");

  const [assignVisit, setAssignVisit] = useState<FieldVisitRecord | null>(null);
  const [assignExecId, setAssignExecId] = useState(fieldExecutives[0]?.id ?? "");

  const [updateVisit, setUpdateVisit] = useState<FieldVisitRecord | null>(null);
  const [nextStatus, setNextStatus] = useState<FieldVisitStatus>("COMPLETED");
  const [outcome, setOutcome] = useState<FieldVisitOutcome>("QUALIFIED_OPPORTUNITY");
  const [visitNotes, setVisitNotes] = useState("");
  const [requirements, setRequirements] = useState("");

  const scopedVisits = useMemo(() => {
    if (!session) return [];
    if (session.role === "ADMIN" || session.role === "SALES_MANAGER") {
      return visits;
    }
    if (session.role === "FIELD_EXECUTIVE") {
      return visits.filter((v) => v.fieldExecutiveId === session.employeeId);
    }
    return visits.filter((v) => v.requestedById === session.employeeId);
  }, [visits, session]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedVisits.filter((v) => {
      if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.businessName.toLowerCase().includes(q) ||
        v.visitCode.toLowerCase().includes(q) ||
        v.customerLocation.toLowerCase().includes(q)
      );
    });
  }, [scopedVisits, statusFilter, search]);

  const paginatedVisits = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  function persistVisits(next: readonly FieldVisitRecord[]) {
    setVisits(next);
    writeStorageJson(CRM_V3_STORAGE_KEYS.fieldVisits, next);
  }

  function handleCreateRequest(e: React.FormEvent) {
    e.preventDefault();
    const lead = leads.find((l) => l.id === selectedLeadId);
    if (!lead || !session) return;
    const now = new Date().toISOString();
    const newVisit: FieldVisitRecord = {
      id: `FV-${Date.now()}`,
      visitCode: `VST-${701 + visits.length}`,
      leadId: lead.id,
      businessName: lead.businessName,
      contactPerson: lead.contactPerson,
      phone: lead.phone,
      customerLocation: `${lead.area}, ${lead.town}, ${lead.district}`,
      requestedById: session.employeeId,
      scheduledDate,
      scheduledTime,
      status: "REQUESTED",
      purpose: purpose.trim() || `On-site demo for ${lead.requiredService}`,
      createdAt: now,
      updatedAt: now,
    };
    persistVisits([newVisit, ...visits]);
    notifyCrm({
      title: "Field Visit Requested",
      message: `${newVisit.visitCode} for ${lead.businessName} awaiting Sales Manager assignment.`,
      tone: "info",
      category: "meeting",
    });
    setRequestOpen(false);
    setPurpose("");
  }

  function handleAssignConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!assignVisit || !assignExecId || !session) return;
    const now = new Date().toISOString();
    const next = visits.map((v) =>
      v.id === assignVisit.id
        ? {
            ...v,
            fieldExecutiveId: assignExecId,
            assignedById: session.employeeId,
            status: "ASSIGNED" as const,
            updatedAt: now,
          }
        : v,
    );
    persistVisits(next);
    notifyCrm({
      title: "Field Executive Assigned",
      message: `${assignVisit.visitCode} assigned to executive.`,
      tone: "success",
      category: "meeting",
    });
    setAssignVisit(null);
  }

  function handleUpdateConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!updateVisit) return;
    const now = new Date().toISOString();
    const next = visits.map((v) =>
      v.id === updateVisit.id
        ? {
            ...v,
            status: nextStatus,
            outcome: nextStatus === "COMPLETED" ? outcome : v.outcome,
            visitNotes: visitNotes.trim() || v.visitNotes,
            requirementsCollected: requirements.trim() || v.requirementsCollected,
            completedAt: nextStatus === "COMPLETED" ? now : v.completedAt,
            updatedAt: now,
          }
        : v,
    );
    persistVisits(next);
    notifyCrm({
      title: "Field Visit Updated",
      message: `${updateVisit.visitCode} marked ${nextStatus}.`,
      tone: "success",
      category: "meeting",
    });
    setUpdateVisit(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Field Operations"
        title="Field Visits & Site Execution"
        description="Coordinate field visit requests, Sales Manager executive assignments, on-site updates, and visit outcomes."
        actions={
          can("field_operations", "CREATE") ? (
            <Button onClick={() => setRequestOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Request Field Visit
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Scoped Visits" value={scopedVisits.length} tone="primary" icon={<MapPin className="size-4" />} />
        <StatCard
          title="Pending Assignment"
          value={scopedVisits.filter((v) => v.status === "REQUESTED").length}
          tone="warning"
          icon={<UserCheck className="size-4" />}
        />
        <StatCard
          title="Active / Scheduled"
          value={scopedVisits.filter((v) => ["ASSIGNED", "ACCEPTED", "IN_PROGRESS", "RESCHEDULED"].includes(v.status)).length}
          tone="default"
          icon={<Calendar className="size-4" />}
        />
        <StatCard
          title="Completed Visits"
          value={scopedVisits.filter((v) => v.status === "COMPLETED").length}
          tone="success"
          icon={<CheckCircle2 className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Field Visit Queue</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search business, code, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-60"
            />
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "ALL")}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                {FIELD_VISIT_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Visit #</th>
                  <th className="py-2.5 pr-4 font-semibold">Customer &amp; Location</th>
                  <th className="py-2.5 pr-4 font-semibold">Schedule</th>
                  <th className="py-2.5 pr-4 font-semibold">Field Executive</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedVisits.map((v) => {
                  const exec = fieldExecutives.find((e) => e.id === v.fieldExecutiveId);
                  return (
                    <tr key={v.id} className="border-b border-border/60 last:border-0">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold">{v.visitCode}</td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{v.businessName}</div>
                        <div className="text-xs text-muted-foreground">{v.customerLocation}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <div>{v.scheduledDate}</div>
                        <div className="text-muted-foreground">{v.scheduledTime}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs">{exec?.name ?? "Unassigned"}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge tone={VISIT_TONE_MAP[v.status]}>{v.status}</StatusBadge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {can("field_operations", "ASSIGN") ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setAssignVisit(v);
                                setAssignExecId(v.fieldExecutiveId ?? fieldExecutives[0]?.id ?? "");
                              }}
                            >
                              Assign
                            </Button>
                          ) : null}
                          {can("field_operations", "EDIT") ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                setUpdateVisit(v);
                                setNextStatus(v.status === "ASSIGNED" ? "ACCEPTED" : "COMPLETED");
                                setVisitNotes(v.visitNotes ?? "");
                                setRequirements(v.requirementsCollected ?? "");
                              }}
                            >
                              Update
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

      {/* Request Visit Dialog */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Field Visit</DialogTitle>
            <DialogDescription>Submit an on-site visit request for Sales Manager assignment.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRequest} className="space-y-3">
            <div className="space-y-1">
              <Label>Lead / Business</Label>
              <Select value={selectedLeadId} onValueChange={(v) => setSelectedLeadId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select a lead..." /></SelectTrigger>
                <SelectContent>
                  {leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.businessName} ({l.area})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Date</Label>
                <Input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Time</Label>
                <Input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Visit Purpose</Label>
              <Textarea value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Site assessment / live demo..." rows={3} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRequestOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={!selectedLeadId}>Submit Request</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Field Exec Dialog */}
      <Dialog open={Boolean(assignVisit)} onOpenChange={(o) => !o && setAssignVisit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Field Executive ({assignVisit?.visitCode})</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAssignConfirm} className="space-y-3">
            <div className="space-y-1">
              <Label>Select Field Executive</Label>
              <Select value={assignExecId} onValueChange={(v) => setAssignExecId(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {fieldExecutives.map((fe) => (
                    <SelectItem key={fe.id} value={fe.id}>{fe.name} ({fe.designation})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAssignVisit(null)}>Cancel</Button>
              <Button type="submit">Assign Visit</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Update Visit Status/Outcome Dialog */}
      <Dialog open={Boolean(updateVisit)} onOpenChange={(o) => !o && setUpdateVisit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Visit ({updateVisit?.visitCode})</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateConfirm} className="space-y-3">
            <div className="space-y-1">
              <Label>Visit Status</Label>
              <Select value={nextStatus} onValueChange={(v) => setNextStatus(v as FieldVisitStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FIELD_VISIT_STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>{st}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {nextStatus === "COMPLETED" ? (
              <div className="space-y-1">
                <Label>Visit Outcome</Label>
                <Select value={outcome} onValueChange={(v) => setOutcome(v as FieldVisitOutcome)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FIELD_VISIT_OUTCOMES.map((o) => (
                      <SelectItem key={o} value={o}>{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="space-y-1">
              <Label>Requirements Collected</Label>
              <Textarea value={requirements} onChange={(e) => setRequirements(e.target.value)} rows={2} />
            </div>
            <div className="space-y-1">
              <Label>Visit Notes</Label>
              <Textarea value={visitNotes} onChange={(e) => setVisitNotes(e.target.value)} rows={2} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUpdateVisit(null)}>Cancel</Button>
              <Button type="submit">Save Update</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
