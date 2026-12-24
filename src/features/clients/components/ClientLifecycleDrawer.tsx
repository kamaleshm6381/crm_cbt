"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  History,
  IndianRupee,
  Plus,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type {
  ClientBillRecord,
  ClientPaymentMethod,
  ClientPaymentRecord,
  ClientRecord,
} from "@/features/clients/types/client.types";
import { CLIENT_PAYMENT_METHODS } from "@/features/clients/types/client.types";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import {
  CLIENT_LIFECYCLE_MILESTONE_KEYS,
  DEPLOYMENT_STATUSES,
  REQUIREMENT_STATUSES,
  type ClientLifecycleMilestoneKey,
  type ClientLifecycleRecord,
  type DeploymentStatus,
  type RequirementStatus,
} from "@/features/clients/types/lifecycle.types";
import {
  computeClientPaymentSummary,
  isDuplicatePaymentReference,
  MILESTONE_LABELS,
} from "@/features/clients/services/client-lifecycle.service";
import { downloadCsvFile, escapeCsvCell } from "@/lib/csv";
import { notifyCrm } from "@/stores/notification-store";

type DrawerTab = "TIMELINE" | "REQUIREMENT" | "PAYMENTS" | "DEPLOYMENT" | "AUDIT";

export interface ClientLifecycleDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lifecycle: ClientLifecycleRecord | null;
  readonly client: ClientRecord | null;
  readonly bills: readonly ClientBillRecord[];
  readonly payments: readonly ClientPaymentRecord[];
  readonly canEdit: boolean;
  readonly actorName: string;
  readonly onUpdateMilestone: (params: {
    clientId: string;
    milestoneKey: ClientLifecycleMilestoneKey;
    date: string;
    notes?: string;
    documentRef?: string;
    allowOverride?: boolean;
    overrideReason?: string;
  }) => { readonly ok: boolean; readonly error?: string };
  readonly onUpdateRequirement: (params: {
    clientId: string;
    requirement: ClientLifecycleRecord["requirement"];
    reason: string;
  }) => void;
  readonly onUpdateDeployment: (params: {
    clientId: string;
    deployment: ClientLifecycleRecord["deployment"];
    reason: string;
    allowOverride?: boolean;
  }) => { readonly ok: boolean; readonly error?: string };
  readonly onRecordPayment: (params: {
    clientId: string;
    billId: string;
    amountInr: number;
    paymentDate: string;
    method: ClientPaymentMethod;
    referenceNo: string;
    notes: string;
    allowOverpayment?: boolean;
    overpaymentReason?: string;
  }) => { readonly ok: boolean; readonly error?: string };
}

export function ClientLifecycleDrawer({
  open,
  onOpenChange,
  lifecycle,
  client,
  bills,
  payments,
  canEdit,
  onUpdateMilestone,
  onUpdateRequirement,
  onUpdateDeployment,
  onRecordPayment,
}: ClientLifecycleDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>("TIMELINE");

  // Milestone edit state
  const [editingMilestone, setEditingMilestone] =
    useState<ClientLifecycleMilestoneKey | null>(null);
  const [msDate, setMsDate] = useState("");
  const [msDocRef, setMsDocRef] = useState("");
  const [msNotes, setMsNotes] = useState("");
  const [msOverride, setMsOverride] = useState(false);
  const [msOverrideReason, setMsOverrideReason] = useState("");
  const [msError, setMsError] = useState<string | null>(null);

  // Requirement form state
  const [reqDate, setReqDate] = useState("");
  const [reqStatus, setReqStatus] = useState<RequirementStatus>("RECEIVED");
  const [reqSummary, setReqSummary] = useState("");
  const [reqDetails, setReqDetails] = useState("");
  const [reqTech, setReqTech] = useState("");
  const [reqExpectedDate, setReqExpectedDate] = useState("");
  const [reqDocRef, setReqDocRef] = useState("");
  const [reqReason, setReqReason] = useState("");

  // Payment add state
  const [payDateFilterFrom, setPayDateFilterFrom] = useState("");
  const [payDateFilterTo, setPayDateFilterTo] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState("2026-12-24");
  const [payMethod, setPayMethod] = useState<ClientPaymentMethod>("UPI");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [allowOverpay, setAllowOverpay] = useState(false);
  const [overpayReason, setOverpayReason] = useState("");
  const [payError, setPayError] = useState<string | null>(null);

  // Deployment form state
  const [depPlanned, setDepPlanned] = useState("");
  const [depActual, setDepActual] = useState("");
  const [depStatus, setDepStatus] = useState<DeploymentStatus>("IN_PROGRESS");
  const [depVersion, setDepVersion] = useState("");
  const [depEnv, setDepEnv] = useState("Production Cloud");
  const [depVerifiedBy, setDepVerifiedBy] = useState("");
  const [depNotes, setDepNotes] = useState("");
  const [depError, setDepError] = useState<string | null>(null);

  const clientBills = useMemo(
    () =>
      lifecycle
        ? bills.filter(
            (b) => b.clientId === lifecycle.clientId && !b.isPreservedHistorical,
          )
        : [],
    [bills, lifecycle],
  );

  const clientPayments = useMemo(() => {
    if (!lifecycle) return [];
    return payments
      .filter((p) => p.clientId === lifecycle.clientId)
      .filter((p) => {
        if (payDateFilterFrom && p.paymentDate < payDateFilterFrom) return false;
        if (payDateFilterTo && p.paymentDate > payDateFilterTo) return false;
        return true;
      });
  }, [payments, lifecycle, payDateFilterFrom, payDateFilterTo]);

  const paymentSummary = useMemo(
    () =>
      lifecycle
        ? computeClientPaymentSummary(lifecycle.clientId, bills, payments)
        : null,
    [lifecycle, bills, payments],
  );

  if (!lifecycle) return null;

  function openMilestoneEdit(key: ClientLifecycleMilestoneKey) {
    if (!lifecycle) return;
    const step = lifecycle.milestones[key];
    setEditingMilestone(key);
    setMsDate(step.date ?? new Date().toISOString().slice(0, 10));
    setMsDocRef(step.documentRef ?? "");
    setMsNotes(step.notes ?? "");
    setMsOverride(false);
    setMsOverrideReason("");
    setMsError(null);
  }

  function handleSaveMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!lifecycle || !editingMilestone || !msDate) return;
    const res = onUpdateMilestone({
      clientId: lifecycle.clientId,
      milestoneKey: editingMilestone,
      date: msDate,
      notes: msNotes,
      documentRef: msDocRef,
      allowOverride: msOverride,
      overrideReason: msOverrideReason,
    });
    if (!res.ok) {
      setMsError(res.error ?? "Unable to update milestone.");
      return;
    }
    setEditingMilestone(null);
  }

  function handleSaveRequirement(e: React.FormEvent) {
    e.preventDefault();
    if (!lifecycle) return;
    onUpdateRequirement({
      clientId: lifecycle.clientId,
      requirement: {
        ...lifecycle.requirement,
        requirementReceivedDate:
          reqDate || lifecycle.requirement.requirementReceivedDate,
        requirementStatus: reqStatus,
        requirementSummary:
          reqSummary || lifecycle.requirement.requirementSummary,
        detailedRequirements:
          reqDetails || lifecycle.requirement.detailedRequirements,
        technicalRequirements:
          reqTech || lifecycle.requirement.technicalRequirements,
        expectedDeliveryDate:
          reqExpectedDate || lifecycle.requirement.expectedDeliveryDate,
        supportingDocRefs:
          reqDocRef || lifecycle.requirement.supportingDocRefs,
      },
      reason: reqReason.trim() || "Requirement details updated",
    });
    setReqReason("");
  }

  function handleAddPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!lifecycle || !paymentSummary) return;
    setPayError(null);
    const amountNum = Number(payAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setPayError("Enter a valid payment amount greater than 0.");
      return;
    }
    if (
      payRef.trim() &&
      isDuplicatePaymentReference(payments, payRef.trim())
    ) {
      setPayError(`Duplicate transaction reference "${payRef.trim()}" is not allowed.`);
      return;
    }
    if (
      amountNum > paymentSummary.outstandingBalanceInr &&
      !allowOverpay
    ) {
      setPayError(
        `Amount exceeds outstanding balance (${formatInrAmount(paymentSummary.outstandingBalanceInr)}). Check "Authorize Overpayment" with a reason to proceed.`,
      );
      return;
    }
    if (allowOverpay && overpayReason.trim().length < 4) {
      setPayError("Provide an overpayment authorization reason (4+ chars).");
      return;
    }

    const billId = clientBills[0]?.id ?? "";
    const res = onRecordPayment({
      clientId: lifecycle.clientId,
      billId,
      amountInr: amountNum,
      paymentDate: payDate,
      method: payMethod,
      referenceNo: payRef.trim(),
      notes: payNotes.trim(),
      allowOverpayment: allowOverpay,
      overpaymentReason: overpayReason.trim(),
    });
    if (!res.ok) {
      setPayError(res.error ?? "Failed to record payment.");
      return;
    }
    setPayAmount("");
    setPayRef("");
    setPayNotes("");
    setAllowOverpay(false);
    setOverpayReason("");
  }

  function handleExportPayments() {
    if (!lifecycle) return;
    const header =
      "Payment ID,Receipt #,Invoice ID,Date,Amount INR,Method,Reference,Status";
    const rows = clientPayments.map((p) =>
      [
        p.id,
        p.receiptNumber,
        p.billId,
        p.paymentDate,
        String(p.paidAmountInr),
        p.paymentMethod,
        p.referenceNo ?? "",
        p.status,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
    downloadCsvFile(
      `${lifecycle.clientId}-payment-history.csv`,
      [header, ...rows].join("\r\n"),
    );
    notifyCrm({
      title: "Payments Exported",
      message: `Exported ${clientPayments.length} transactions for ${lifecycle.clientName}.`,
      tone: "success",
      category: "client_billing",
    });
  }

  function handleSaveDeployment(e: React.FormEvent) {
    e.preventDefault();
    if (!lifecycle) return;
    setDepError(null);
    const res = onUpdateDeployment({
      clientId: lifecycle.clientId,
      deployment: {
        ...lifecycle.deployment,
        plannedDeploymentDate:
          depPlanned || lifecycle.deployment.plannedDeploymentDate,
        actualDeploymentDate:
          depActual || lifecycle.deployment.actualDeploymentDate,
        deploymentStatus: depStatus,
        deployedVersion: depVersion || lifecycle.deployment.deployedVersion,
        deploymentEnvironment:
          depEnv || lifecycle.deployment.deploymentEnvironment,
        verifiedBy: depVerifiedBy || lifecycle.deployment.verifiedBy,
        verificationDate:
          depStatus === "DEPLOYED"
            ? depActual || new Date().toISOString().slice(0, 10)
            : lifecycle.deployment.verificationDate,
        deploymentNotes: depNotes || lifecycle.deployment.deploymentNotes,
      },
      reason: depNotes.trim() || `Deployment updated to ${depStatus}`,
    });
    if (!res.ok) {
      setDepError(res.error ?? "Failed to update deployment.");
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto p-0 sm:max-w-2xl"
      >
        <SheetHeader className="border-b border-border bg-gradient-to-r from-[#0B1120] via-[#17153B] to-[#2E2978] px-6 py-4 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs text-indigo-200">
                {lifecycle.clientId} · Lead {lifecycle.leadId}
              </p>
              <SheetTitle className="text-lg font-bold text-white">
                {lifecycle.clientName}
              </SheetTitle>
              <SheetDescription className="text-xs text-indigo-200/80">
                Confirmed: {lifecycle.confirmedDate} · Status:{" "}
                {lifecycle.lifecycleStatus}
              </SheetDescription>
            </div>
            <StatusBadge tone="info" className="border-white/25 bg-white/15 text-white">
              {lifecycle.lifecycleStatus}
            </StatusBadge>
          </div>
        </SheetHeader>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-border bg-muted/30 px-6 py-2.5">
          {(
            [
              ["TIMELINE", "7-Step Timeline"],
              ["REQUIREMENT", "Requirement"],
              ["PAYMENTS", `Payments (${clientPayments.length})`],
              ["DEPLOYMENT", "Deployment"],
              ["AUDIT", `Audit (${lifecycle.auditHistory.length})`],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={tab === key ? "default" : "outline"}
              onClick={() => setTab(key)}
              className="h-8 text-xs"
            >
              {label}
            </Button>
          ))}
        </div>

        <div className="space-y-5 p-6">
          {/* TAB 1: TIMELINE */}
          {tab === "TIMELINE" ? (
            <div className="space-y-4">
              <div className="space-y-3">
                {CLIENT_LIFECYCLE_MILESTONE_KEYS.map((key) => {
                  const step = lifecycle.milestones[key];
                  const isDone = step.status !== "PENDING";
                  return (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
                            isDone
                              ? "bg-emerald-500/15 text-emerald-600"
                              : "bg-amber-500/15 text-amber-600"
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="size-4" />
                          ) : (
                            <Clock className="size-4" />
                          )}
                        </span>
                        <div className="space-y-0.5 text-xs">
                          <p className="font-semibold text-foreground">
                            {MILESTONE_LABELS[key]}
                          </p>
                          <p className="text-muted-foreground">
                            {step.date
                              ? `Date: ${step.date}`
                              : "Pending / Not Completed"}
                            {step.documentRef ? ` · Ref: ${step.documentRef}` : ""}
                          </p>
                          {step.notes ? (
                            <p className="text-[11px] text-muted-foreground">
                              {step.notes}
                            </p>
                          ) : null}
                          {step.overrideReason ? (
                            <p className="text-[11px] font-medium text-amber-600">
                              Override: {step.overrideReason}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge tone={isDone ? "success" : "warning"} size="sm">
                          {step.status}
                        </StatusBadge>
                        {canEdit &&
                        key !== "CLIENT_CONFIRMED" &&
                        key !== "PAYMENT_HISTORY" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openMilestoneEdit(key)}
                            className="h-7 px-2 text-[11px]"
                          >
                            {isDone ? "Edit" : "Record"}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              {editingMilestone ? (
                <form
                  onSubmit={handleSaveMilestone}
                  className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4"
                >
                  <p className="text-xs font-bold text-foreground">
                    Update {MILESTONE_LABELS[editingMilestone]}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Actual Date</Label>
                      <Input
                        type="date"
                        value={msDate}
                        onChange={(e) => setMsDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Document Reference</Label>
                      <Input
                        value={msDocRef}
                        onChange={(e) => setMsDocRef(e.target.value)}
                        placeholder="e.g. SCQ-2026-101 / MSA.pdf"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Notes</Label>
                    <Textarea
                      value={msNotes}
                      onChange={(e) => setMsNotes(e.target.value)}
                      rows={2}
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox
                      checked={msOverride}
                      onCheckedChange={(v) => setMsOverride(Boolean(v))}
                    />
                    <span>
                      Authorized Override (bypass incomplete previous milestone)
                    </span>
                  </label>
                  {msOverride ? (
                    <Input
                      value={msOverrideReason}
                      onChange={(e) => setMsOverrideReason(e.target.value)}
                      placeholder="Enter mandatory override reason..."
                      required
                    />
                  ) : null}
                  {msError ? (
                    <p className="text-xs font-medium text-destructive">
                      {msError}
                    </p>
                  ) : null}
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingMilestone(null)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Save Milestone
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>
          ) : null}

          {/* TAB 2: REQUIREMENT TRACKING */}
          {tab === "REQUIREMENT" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/20 p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1.5">
                    <ClipboardList className="size-4 text-primary" />
                    Current Requirement Status
                  </span>
                  <StatusBadge tone="info">
                    {lifecycle.requirement.requirementStatus}
                  </StatusBadge>
                </div>
                <p>
                  <strong>Received Date:</strong>{" "}
                  {lifecycle.requirement.requirementReceivedDate ?? "Pending / Not Received"}
                </p>
                <p>
                  <strong>Summary:</strong>{" "}
                  {lifecycle.requirement.requirementSummary ?? "Not recorded"}
                </p>
                <p>
                  <strong>Technical:</strong>{" "}
                  {lifecycle.requirement.technicalRequirements ?? "Not recorded"}
                </p>
                <p>
                  <strong>Document Ref:</strong>{" "}
                  {lifecycle.requirement.supportingDocRefs ?? "None"}
                </p>
              </div>

              {canEdit ? (
                <form onSubmit={handleSaveRequirement} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Requirement Received Date</Label>
                      <Input
                        type="date"
                        value={
                          reqDate ||
                          lifecycle.requirement.requirementReceivedDate ||
                          ""
                        }
                        onChange={(e) => setReqDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Requirement Status</Label>
                      <Select
                        value={reqStatus}
                        onValueChange={(v) =>
                          setReqStatus(v as RequirementStatus)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {REQUIREMENT_STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {st}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Expected Delivery Date</Label>
                      <Input
                        type="date"
                        value={
                          reqExpectedDate ||
                          lifecycle.requirement.expectedDeliveryDate ||
                          ""
                        }
                        onChange={(e) => setReqExpectedDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Supporting Doc Ref</Label>
                      <Input
                        value={
                          reqDocRef ||
                          lifecycle.requirement.supportingDocRefs ||
                          ""
                        }
                        onChange={(e) => setReqDocRef(e.target.value)}
                        placeholder="e.g. SRS-v1.pdf"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Requirement Summary</Label>
                    <Input
                      value={
                        reqSummary ||
                        lifecycle.requirement.requirementSummary ||
                        ""
                      }
                      onChange={(e) => setReqSummary(e.target.value)}
                      placeholder="Core scope summary..."
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Detailed &amp; Technical Requirements</Label>
                    <Textarea
                      value={
                        reqDetails ||
                        lifecycle.requirement.detailedRequirements ||
                        ""
                      }
                      onChange={(e) => setReqDetails(e.target.value)}
                      rows={2}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Technical Notes</Label>
                    <Input
                      value={
                        reqTech ||
                        lifecycle.requirement.technicalRequirements ||
                        ""
                      }
                      onChange={(e) => setReqTech(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Update Reason (Audit)</Label>
                    <Input
                      value={reqReason}
                      onChange={(e) => setReqReason(e.target.value)}
                      placeholder="Reason for requirement update..."
                    />
                  </div>
                  <Button type="submit" size="sm">
                    Save Requirement Tracking
                  </Button>
                </form>
              ) : null}
            </div>
          ) : null}

          {/* TAB 3: DYNAMIC PAYMENT HISTORY */}
          {tab === "PAYMENTS" && paymentSummary ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Total Invoice</p>
                  <p className="mt-1 font-bold text-foreground">
                    {formatInrAmount(paymentSummary.totalInvoiceAmountInr)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Total Paid</p>
                  <p className="mt-1 font-bold text-emerald-600">
                    {formatInrAmount(paymentSummary.totalPaidAmountInr)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Outstanding</p>
                  <p className="mt-1 font-bold text-amber-600">
                    {formatInrAmount(paymentSummary.outstandingBalanceInr)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={payDateFilterFrom}
                    onChange={(e) => setPayDateFilterFrom(e.target.value)}
                    className="h-8 w-36 text-xs"
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="date"
                    value={payDateFilterTo}
                    onChange={(e) => setPayDateFilterTo(e.target.value)}
                    className="h-8 w-36 text-xs"
                  />
                </div>
                <Button size="sm" variant="outline" onClick={handleExportPayments}>
                  <Download className="mr-1.5 size-3.5" />
                  Export CSV
                </Button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {clientPayments.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold">
                        #{idx + 1} · {p.receiptNumber} ({p.paymentMethod})
                      </p>
                      <p className="text-muted-foreground">
                        {p.paymentDate} · Ref: {p.referenceNo || "—"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">
                        {formatInrAmount(p.paidAmountInr)}
                      </p>
                      <StatusBadge tone="success" size="sm">
                        {p.status}
                      </StatusBadge>
                    </div>
                  </div>
                ))}
              </div>

              {canEdit ? (
                <form
                  onSubmit={handleAddPayment}
                  className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
                >
                  <p className="flex items-center gap-1.5 text-xs font-bold">
                    <Plus className="size-3.5 text-primary" />
                    Record New Payment Transaction
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Amount (INR)</Label>
                      <Input
                        type="number"
                        min={1}
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Payment Date</Label>
                      <Input
                        type="date"
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Method</Label>
                      <Select
                        value={payMethod}
                        onValueChange={(v) =>
                          setPayMethod(v as ClientPaymentMethod)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CLIENT_PAYMENT_METHODS.map((m) => (
                            <SelectItem key={m} value={m}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Unique Transaction Ref</Label>
                      <Input
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        placeholder="UTR / Txn ID"
                      />
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox
                      checked={allowOverpay}
                      onCheckedChange={(v) => setAllowOverpay(Boolean(v))}
                    />
                    <span>Authorize overpayment (requires reason)</span>
                  </label>
                  {allowOverpay ? (
                    <Input
                      value={overpayReason}
                      onChange={(e) => setOverpayReason(e.target.value)}
                      placeholder="Authorization reason for overpayment..."
                    />
                  ) : null}
                  {payError ? (
                    <p className="text-xs font-medium text-destructive">
                      {payError}
                    </p>
                  ) : null}
                  <Button type="submit" size="sm">
                    <IndianRupee className="mr-1 size-3.5" />
                    Record Payment
                  </Button>
                </form>
              ) : null}
            </div>
          ) : null}

          {/* TAB 4: FINAL DEPLOYMENT TRACKING */}
          {tab === "DEPLOYMENT" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/20 p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Rocket className="size-4 text-primary" />
                    Deployment Status
                  </span>
                  <StatusBadge
                    tone={
                      lifecycle.deployment.deploymentStatus === "DEPLOYED"
                        ? "success"
                        : "warning"
                    }
                  >
                    {lifecycle.deployment.deploymentStatus}
                  </StatusBadge>
                </div>
                <p>
                  <strong>Planned Date:</strong>{" "}
                  {lifecycle.deployment.plannedDeploymentDate ?? "Not Set"}
                </p>
                <p>
                  <strong>Actual Deployment Date:</strong>{" "}
                  {lifecycle.deployment.actualDeploymentDate ?? "Pending"}
                </p>
                <p>
                  <strong>Version / Environment:</strong>{" "}
                  {lifecycle.deployment.deployedVersion ?? "—"} ·{" "}
                  {lifecycle.deployment.deploymentEnvironment ?? "—"}
                </p>
                <p>
                  <strong>Verified By:</strong>{" "}
                  {lifecycle.deployment.verifiedBy ?? "Pending"}
                </p>
              </div>

              {canEdit ? (
                <form onSubmit={handleSaveDeployment} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Planned Deployment Date</Label>
                      <Input
                        type="date"
                        value={
                          depPlanned ||
                          lifecycle.deployment.plannedDeploymentDate ||
                          ""
                        }
                        onChange={(e) => setDepPlanned(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Actual Deployment Date</Label>
                      <Input
                        type="date"
                        value={
                          depActual ||
                          lifecycle.deployment.actualDeploymentDate ||
                          ""
                        }
                        onChange={(e) => setDepActual(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Deployment Status</Label>
                      <Select
                        value={depStatus}
                        onValueChange={(v) =>
                          setDepStatus(v as DeploymentStatus)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DEPLOYMENT_STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {st}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Deployed Version</Label>
                      <Input
                        value={
                          depVersion ||
                          lifecycle.deployment.deployedVersion ||
                          ""
                        }
                        onChange={(e) => setDepVersion(e.target.value)}
                        placeholder="e.g. v3.2.0"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Environment</Label>
                      <Input
                        value={depEnv}
                        onChange={(e) => setDepEnv(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Verified By</Label>
                      <Input
                        value={
                          depVerifiedBy ||
                          lifecycle.deployment.verifiedBy ||
                          ""
                        }
                        onChange={(e) => setDepVerifiedBy(e.target.value)}
                        placeholder="Verifier name..."
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Deployment Notes</Label>
                    <Textarea
                      value={
                        depNotes || lifecycle.deployment.deploymentNotes || ""
                      }
                      onChange={(e) => setDepNotes(e.target.value)}
                      rows={2}
                    />
                  </div>
                  {depError ? (
                    <p className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="size-3.5" />
                      {depError}
                    </p>
                  ) : null}
                  <Button type="submit" size="sm">
                    <ShieldCheck className="mr-1.5 size-3.5" />
                    Update Deployment Tracking
                  </Button>
                </form>
              ) : null}
            </div>
          ) : null}

          {/* TAB 5: AUDIT HISTORY & ATTRIBUTION */}
          {tab === "AUDIT" ? (
            <div className="space-y-4">
              {client ? (
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs space-y-1">
                  <p>
                    <strong>Contact:</strong> {client.contactPerson} ·{" "}
                    {client.phone}
                  </p>
                  <p>
                    <strong>Location:</strong> {client.locationLabel}
                  </p>
                  <p>
                    <strong>Original Lead ID:</strong> {lifecycle.leadId} ·{" "}
                    <strong>Lead Creator:</strong>{" "}
                    {lifecycle.leadCreatorId ?? "—"} ·{" "}
                    <strong>Sales Rep:</strong>{" "}
                    {lifecycle.salesEmployeeId ?? "—"}
                  </p>
                </div>
              ) : null}

              <div className="space-y-2 max-h-80 overflow-y-auto">
                {lifecycle.auditHistory.map((aud) => (
                  <div
                    key={aud.id}
                    className="rounded-lg border border-border p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold flex items-center gap-1.5">
                        <History className="size-3.5 text-primary" />
                        {aud.fieldChanged}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {aud.updatedBy}
                      </span>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {aud.previousValue} → <strong>{aud.newValue}</strong>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Reason: {aud.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
