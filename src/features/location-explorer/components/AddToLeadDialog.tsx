"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, ExternalLink, ShieldCheck } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { StatusBadge } from "@/components/common/status-badge";
import { FormInput, FormSelect } from "@/components/forms";
import { Divider } from "@/components/layout/divider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LeadStatusBadge } from "@/features/leads/components/LeadStatusBadge";
import { buildAssignableEmployeeOptions } from "@/features/leads/utils/lead-helpers";
import {
  LEAD_MANAGEMENT_PRIORITIES,
  type LeadEmployee,
  type LeadRecord,
} from "@/features/leads/types/lead.types";
import type { SelectOption } from "@/types";
import {
  addToLeadSchema,
  type AddToLeadFormValues,
} from "../schemas/add-to-lead.schema";
import {
  BUSINESS_CATEGORIES,
  SAVE_AS_LEAD_SERVICES,
  type BusinessCategory,
  type DiscoveredBusinessDetails,
} from "../types/location-explorer.types";
import { checkLeadDuplicatesForBusiness } from "../utils/normalize-phone";

const categoryOptions: readonly SelectOption[] = BUSINESS_CATEGORIES.map(
  (category) => ({
    label: category,
    value: category,
  }),
);

const serviceOptions: readonly SelectOption[] = SAVE_AS_LEAD_SERVICES.map(
  (service) => ({
    label: service,
    value: service,
  }),
);

const priorityOptions: readonly SelectOption[] = LEAD_MANAGEMENT_PRIORITIES.map(
  (priority) => ({
    label: priority,
    value: priority,
  }),
);

function resolveInitialCategory(raw: string): BusinessCategory {
  const matched = BUSINESS_CATEGORIES.find(
    (item) => item.toLowerCase() === raw.trim().toLowerCase(),
  );
  return matched ?? "Other Businesses";
}

export interface AddToLeadDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly business: DiscoveredBusinessDetails | null;
  readonly existingLeads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onConfirmSave: (
    business: DiscoveredBusinessDetails,
    values: AddToLeadFormValues,
  ) => boolean;
}

interface AddToLeadFormContentProps {
  readonly business: DiscoveredBusinessDetails;
  readonly existingLeads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onClose: () => void;
  readonly onConfirmSave: (
    business: DiscoveredBusinessDetails,
    values: AddToLeadFormValues,
  ) => boolean;
}

function AddToLeadFormContent({
  business,
  existingLeads,
  employees,
  onClose,
  onConfirmSave,
}: AddToLeadFormContentProps) {
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);

  const employeeOptions = buildAssignableEmployeeOptions(employees, {
    includeUnassigned: true,
    formatMode: "territory",
  });
  const defaultActiveEmployeeId =
    employees.find((emp) => emp.active !== false)?.id ?? "";

  const form = useForm<AddToLeadFormValues>({
    resolver: zodResolver(addToLeadSchema),
    defaultValues: {
      businessName: business.businessName,
      phone: business.phone ?? "",
      fullAddress: business.formattedAddress,
      category: resolveInitialCategory(business.category),
      requiredService: "CRM Software",
      priority: "Medium",
      assignedEmployeeId: defaultActiveEmployeeId,
    },
  });

  const watchedPhone = useWatch({ control: form.control, name: "phone" });
  const duplicateResult = checkLeadDuplicatesForBusiness(existingLeads, {
    businessId: business.businessId,
    phone: watchedPhone,
  });

  const handleSubmit = (values: AddToLeadFormValues) => {
    if (duplicateResult.hasDuplicates && !confirmDuplicate) {
      return;
    }
    const didSave = onConfirmSave(business, values);
    if (didSave) {
      onClose();
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">Initial Status:</span>
          <StatusBadge tone="info" size="sm" dot>
            NEW
          </StatusBadge>
          <span className="text-muted-foreground">Source:</span>
          <StatusBadge tone="neutral" size="sm">
            LOCATION_EXPLORER
          </StatusBadge>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          ID: {business.businessId}
        </span>
      </div>

      {duplicateResult.hasDuplicates ? (
        <div
          role="alert"
          className="space-y-2.5 rounded-xl border border-warning/45 bg-warning/10 p-3.5 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-warning" />
              <div>
                <p className="font-semibold text-foreground">
                  Possible Duplicate Lead Found ({duplicateResult.matches.length})
                </p>
                <p className="text-muted-foreground">
                  Matches existing CRM lead(s) by normalized phone number or
                  provider business ID.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/admin/leads" />}
              className="h-7 shrink-0 gap-1 bg-surface text-xs"
            >
              <span>Review Existing Lead</span>
              <ExternalLink className="size-3" />
            </Button>
          </div>

          <ul className="space-y-1.5 border-t border-warning/30 pt-2">
            {duplicateResult.matches.map((match) => (
              <li
                key={match.lead.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-semibold text-foreground">
                    {match.lead.id}
                  </span>
                  <span className="font-medium text-foreground">
                    {match.lead.businessName}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    ({match.lead.phone})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <LeadStatusBadge status={match.lead.status} />
                  <StatusBadge tone="warning" size="sm">
                    {match.matchedBy.join(" & ")}
                  </StatusBadge>
                </div>
              </li>
            ))}
          </ul>

          <label className="flex cursor-pointer items-center gap-2 border-t border-warning/30 pt-2 font-medium text-foreground">
            <Checkbox
              checked={confirmDuplicate}
              onCheckedChange={(checked) =>
                setConfirmDuplicate(checked === true)
              }
            />
            <span>
              I reviewed the existing lead(s) and still want to add this record.
            </span>
          </label>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-success/25 bg-success/10 px-3 py-2 text-xs text-success">
          <ShieldCheck className="size-4 shrink-0" />
          <span>No duplicate phone number or business ID found in CRM.</span>
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormInput
          control={form.control}
          name="businessName"
          label="Business Name"
          required
        />
        <FormInput
          control={form.control}
          name="phone"
          label="Contact Number"
          placeholder="+91 98450 00000"
          required
        />
        <FormInput
          control={form.control}
          name="fullAddress"
          label="Business Address"
          required
          className="sm:col-span-2"
        />
        <FormSelect
          control={form.control}
          name="category"
          label="Business Category"
          options={categoryOptions}
          required
        />
        <FormSelect
          control={form.control}
          name="requiredService"
          label="Required Service"
          options={serviceOptions}
          required
        />
      </div>

      <Divider spacing="none" />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormSelect
          control={form.control}
          name="priority"
          label="Priority"
          options={priorityOptions}
          required
        />
        <FormSelect
          control={form.control}
          name="assignedEmployeeId"
          label="Assign Employee"
          options={employeeOptions}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={duplicateResult.hasDuplicates && !confirmDuplicate}
          variant={duplicateResult.hasDuplicates ? "secondary" : "default"}
        >
          {duplicateResult.hasDuplicates ? "Add Separate Lead" : "Save to Leads"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AddToLeadDialog({
  open,
  onOpenChange,
  business,
  existingLeads,
  employees,
  onConfirmSave,
}: AddToLeadDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add Business to Leads</DialogTitle>
          <DialogDescription className="sr-only">
            Confirm contact details and ownership to save a NEW CRM lead with
            source LOCATION_EXPLORER.
          </DialogDescription>
        </DialogHeader>

        {open && business ? (
          <AddToLeadFormContent
            key={`${business.businessId}-${business.businessName}-${business.phone ?? ""}`}
            business={business}
            existingLeads={existingLeads}
            employees={employees}
            onClose={() => onOpenChange(false)}
            onConfirmSave={onConfirmSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
