"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import {
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/forms";
import { Divider } from "@/components/layout/divider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SelectOption } from "@/types";
import {
  leadManagementFormSchema,
  type LeadManagementFormValues,
} from "../schemas/lead.schema";
import {
  LEAD_MANAGEMENT_PRIORITIES,
  LEAD_MANAGEMENT_SOURCES,
  type LeadEmployee,
  type LeadRecord,
} from "../types/lead.types";
import {
  buildAssignableEmployeeOptions,
  findDuplicateLeads,
  getEmployeeById,
} from "../utils/lead-helpers";

const sourceOptions: readonly SelectOption[] = LEAD_MANAGEMENT_SOURCES.map(
  (source) => ({
    label: source,
    value: source,
  }),
);

const priorityOptions: readonly SelectOption[] = LEAD_MANAGEMENT_PRIORITIES.map(
  (priority) => ({
    label: priority,
    value: priority,
  }),
);

export interface LeadFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead?: LeadRecord | null;
  readonly existingLeads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onSubmit: (values: LeadManagementFormValues) => void;
}

function getDefaultValues(lead?: LeadRecord | null): LeadManagementFormValues {
  if (!lead) {
    return {
      businessName: "",
      businessCategory: "",
      contactPerson: "",
      phone: "",
      alternatePhone: "",
      district: "",
      town: "",
      area: "",
      fullAddress: "",
      googleMapsUrl: "",
      websiteUrl: "",
      instagramUrl: "",
      source: "Google Maps",
      requiredService: "",
      priority: "Medium",
      description: "",
      assignedEmployeeId: "",
    };
  }

  return {
    businessName: lead.businessName,
    businessCategory: lead.businessCategory,
    contactPerson: lead.contactPerson,
    phone: lead.phone,
    alternatePhone: lead.alternatePhone ?? "",
    district: lead.district,
    town: lead.town,
    area: lead.area,
    fullAddress: lead.fullAddress ?? "",
    googleMapsUrl: lead.googleMapsUrl ?? "",
    websiteUrl: lead.websiteUrl ?? "",
    instagramUrl: lead.instagramUrl ?? "",
    source: lead.source,
    requiredService: lead.requiredService,
    priority: lead.priority,
    description: lead.description ?? "",
    assignedEmployeeId: lead.assignedEmployeeId ?? "",
  };
}

export interface LeadFormContentProps {
  readonly lead?: LeadRecord | null;
  readonly existingLeads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly onCancel: () => void;
  readonly onSubmit: (values: LeadManagementFormValues) => void;
}

export function LeadFormContent({
  lead,
  existingLeads,
  employees,
  onCancel,
  onSubmit,
}: LeadFormContentProps) {
  const isEditMode = Boolean(lead);

  const form = useForm<LeadManagementFormValues>({
    resolver: zodResolver(leadManagementFormSchema),
    defaultValues: getDefaultValues(lead),
  });

  const watchedPhone =
    useWatch({ control: form.control, name: "phone" }) ?? "";
  const watchedBusiness =
    useWatch({ control: form.control, name: "businessName" }) ?? "";

  const duplicates = findDuplicateLeads(
    existingLeads,
    watchedPhone,
    watchedBusiness,
    lead?.id,
  );

  const employeeOptions = buildAssignableEmployeeOptions(employees, {
    currentAssigneeId: lead?.assignedEmployeeId,
    includeUnassigned: true,
    formatMode: "territory",
  });

  const handleValidSubmit = (values: LeadManagementFormValues) => {
    onSubmit(values);
    if (!isEditMode) {
      form.reset(getDefaultValues(null));
    }
    onCancel();
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleValidSubmit)}
      className="space-y-5"
      noValidate
    >
      {duplicates.phoneMatches.length > 0 ||
      duplicates.businessMatches.length > 0 ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-foreground"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            {duplicates.phoneMatches.length > 0 ? (
              <p>
                <strong>Duplicate phone warning:</strong> Matches{" "}
                {duplicates.phoneMatches
                  .map((item) => {
                    const owner = getEmployeeById(
                      employees,
                      item.assignedEmployeeId,
                    );
                    return `${item.id} (${item.businessName}${owner ? ` · ${owner.name}` : ""})`;
                  })
                  .join(", ")}
                .
              </p>
            ) : null}
            {duplicates.businessMatches.length > 0 ? (
              <p>
                <strong>Duplicate business warning:</strong> Existing record{" "}
                {duplicates.businessMatches
                  .map((item) => `${item.id} (${item.businessName})`)
                  .join(", ")}
                .
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Business Details
        </p>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormInput
            control={form.control}
            name="businessName"
            label="Business Name"
            placeholder="e.g. Sri Lakshmi Textiles"
            required
          />
          <FormInput
            control={form.control}
            name="businessCategory"
            label="Business Category"
            placeholder="e.g. Apparel & Manufacturing"
            required
          />
          <FormInput
            control={form.control}
            name="contactPerson"
            label="Contact Person"
            placeholder="e.g. Raghavendra Rao (optional)"
          />
          <FormInput
            control={form.control}
            name="phone"
            label="Phone Number"
            type="tel"
            placeholder="+91 98450 11234"
            required
          />
          <FormInput
            control={form.control}
            name="alternatePhone"
            label="Alternate Phone"
            type="tel"
            placeholder="+91 98450 11235"
          />
        </div>
      </div>

      <Divider spacing="none" />

      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Location Details
        </p>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <FormInput
            control={form.control}
            name="district"
            label="District"
            placeholder="e.g. Ernakulam"
            required
          />
          <FormInput
            control={form.control}
            name="town"
            label="Town"
            placeholder="e.g. Kochi"
            required
          />
          <FormInput
            control={form.control}
            name="area"
            label="Area"
            placeholder="e.g. Edappally"
            required
          />
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormInput
            control={form.control}
            name="fullAddress"
            label="Full Address"
            placeholder="Door No, Street, Landmark, PIN"
          />
          <FormInput
            control={form.control}
            name="googleMapsUrl"
            label="Google Maps URL"
            type="url"
            placeholder="https://maps.google.com/?q=..."
          />
        </div>
      </div>

      <Divider spacing="none" />

      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Online Presence
        </p>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormInput
            control={form.control}
            name="websiteUrl"
            label="Website URL"
            type="url"
            placeholder="https://company.in"
          />
          <FormInput
            control={form.control}
            name="instagramUrl"
            label="Instagram URL"
            type="url"
            placeholder="https://instagram.com/company"
          />
        </div>
      </div>

      <Divider spacing="none" />

      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Lead Details
        </p>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <FormSelect
            control={form.control}
            name="source"
            label="Lead Source"
            options={sourceOptions}
            required
          />
          <FormInput
            control={form.control}
            name="requiredService"
            label="Required Service"
            placeholder="e.g. Multi-Branch CRM"
            required
          />
          <FormSelect
            control={form.control}
            name="priority"
            label="Lead Priority"
            options={priorityOptions}
            required
          />
        </div>
        <FormTextarea
          control={form.control}
          name="description"
          label="Description / Notes"
          placeholder="Requirement summary, showroom count, or key notes..."
          rows={3}
          maxLength={500}
          showCount
        />
      </div>

      <Divider spacing="none" />

      <div className="space-y-3">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Assignment
        </p>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormSelect
            control={form.control}
            name="assignedEmployeeId"
            label="Assigned Employee"
            options={employeeOptions}
            placeholder="Select employee"
          />
          {!isEditMode ? (
            <div className="flex items-end pb-1">
              <p className="text-xs text-muted-foreground">
                New leads start with status{" "}
                <span className="font-mono font-semibold text-foreground">
                  NEW
                </span>{" "}
                until a call activity is recorded.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {isEditMode ? "Save Changes" : "Create Lead"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LeadFormDialog({
  open,
  onOpenChange,
  lead,
  existingLeads,
  employees,
  onSubmit,
}: LeadFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {lead ? `Edit Lead · ${lead.id}` : "Add New Lead"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {lead
              ? "Update business details, location, or assigned representative."
              : "Capture a new business prospect. Duplicate phone numbers and business names are flagged automatically."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <LeadFormContent
            key={lead?.id ?? "new"}
            lead={lead}
            existingLeads={existingLeads}
            employees={employees}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

