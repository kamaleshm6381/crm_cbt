"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Globe,
  Loader2,
  MapPin,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import {
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/forms";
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
      pincode: "",
      state: "",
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
    pincode: lead.pincode ?? "",
    state: lead.state ?? "",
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
  const watchedPincode =
    useWatch({ control: form.control, name: "pincode" }) ?? "";
  const watchedArea =
    useWatch({ control: form.control, name: "area" }) ?? "";

  const [isGeneratingLocation, setIsGeneratingLocation] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);
  const [suggestedAreas, setSuggestedAreas] = useState<readonly string[]>([]);
  const [detectedState, setDetectedState] = useState<string>("");

  const handleGenerateLocation = async () => {
    const cleanPin = watchedPincode.trim();
    if (!cleanPin) {
      setPincodeError("Enter a PIN code first.");
      return;
    }

    setIsGeneratingLocation(true);
    setPincodeError(null);
    setSuggestedAreas([]);
    setDetectedState("");

    try {
      const res = await fetch(
        `/api/leads/pincode?pincode=${encodeURIComponent(cleanPin)}`,
      );
      const data = (await res.json()) as {
        readonly district?: string;
        readonly town?: string;
        readonly area?: string;
        readonly state?: string;
        readonly areas?: readonly string[];
        readonly googleMapsUrl?: string;
        readonly message?: string;
      };

      if (!res.ok || !data.district) {
        setPincodeError(
          data.message ?? `Could not generate location for "${cleanPin}".`,
        );
        return;
      }

      form.setValue("district", data.district, {
        shouldValidate: true,
        shouldDirty: true,
      });
      form.setValue("town", data.town ?? data.district, {
        shouldValidate: true,
        shouldDirty: true,
      });
      form.setValue("area", data.area ?? data.town ?? data.district, {
        shouldValidate: true,
        shouldDirty: true,
      });
      if (data.state) {
        form.setValue("state", data.state, { shouldDirty: true });
        setDetectedState(data.state);
      }
      if (data.googleMapsUrl && !form.getValues("googleMapsUrl")) {
        form.setValue("googleMapsUrl", data.googleMapsUrl, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      if (data.areas && data.areas.length > 1) {
        setSuggestedAreas(data.areas.slice(0, 6));
      }
    } catch {
      setPincodeError("Unable to reach pincode service. Check connection.");
    } finally {
      setIsGeneratingLocation(false);
    }
  };

  const duplicates = findDuplicateLeads(
    existingLeads,
    watchedPhone,
    watchedBusiness,
    lead?.id,
  );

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
      className="flex flex-col"
      noValidate
    >
      <div className="space-y-3.5 px-6 py-4">
        {duplicates.phoneMatches.length > 0 ||
        duplicates.businessMatches.length > 0 ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-foreground"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {duplicates.phoneMatches.length > 0 ? (
                <span>
                  <strong>Duplicate phone:</strong>{" "}
                  {duplicates.phoneMatches
                    .map((item) => {
                      const owner = getEmployeeById(
                        employees,
                        item.assignedEmployeeId,
                      );
                      return `${item.id} (${item.businessName}${owner ? ` · ${owner.name}` : ""})`;
                    })
                    .join(", ")}
                </span>
              ) : null}
              {duplicates.businessMatches.length > 0 ? (
                <span>
                  <strong>Duplicate business:</strong>{" "}
                  {duplicates.businessMatches
                    .map((item) => `${item.id} (${item.businessName})`)
                    .join(", ")}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Left Column: Business & Contact + Lead Requirements */}
          <div className="space-y-3.5">
            <section className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-center gap-2 border-b border-border/70 pb-2">
                <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Building2 className="size-3.5" aria-hidden="true" />
                </span>
                <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
                  Business & Contact
                </h3>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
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
                  placeholder="Optional"
                  className="sm:col-span-2"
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
            </section>

            <section className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-center gap-2 border-b border-border/70 pb-2">
                <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Briefcase className="size-3.5" aria-hidden="true" />
                </span>
                <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
                  Requirement & Qualification
                </h3>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <FormSelect
                  control={form.control}
                  name="source"
                  label="Lead Source"
                  options={sourceOptions}
                  required
                />
                <FormSelect
                  control={form.control}
                  name="priority"
                  label="Priority"
                  options={priorityOptions}
                  required
                />
                <FormInput
                  control={form.control}
                  name="requiredService"
                  label="Required Service"
                  placeholder="e.g. CRM Suite"
                  required
                />
              </div>

              <FormTextarea
                control={form.control}
                name="description"
                label="Requirement Notes"
                placeholder="Brief summary of customer requirement..."
                rows={2}
                maxLength={500}
              />
            </section>
          </div>

          {/* Right Column: Location & Address + Online Presence */}
          <div className="space-y-3.5">
            <section className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <MapPin className="size-3.5" aria-hidden="true" />
                  </span>
                  <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
                    Location & Address
                  </h3>
                </div>
                {detectedState ? (
                  <StatusBadge tone="success" size="sm">
                    {detectedState}
                  </StatusBadge>
                ) : null}
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div
                  className="min-w-40 flex-1"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleGenerateLocation();
                    }
                  }}
                >
                  <FormInput
                    control={form.control}
                    name="pincode"
                    label="PIN Code"
                    placeholder="Enter 6-digit PIN (e.g. 641002)"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleGenerateLocation()}
                  disabled={isGeneratingLocation}
                  className="h-9 gap-1.5 bg-surface px-3 text-xs font-medium"
                >
                  {isGeneratingLocation ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                  )}
                  <span>
                    {isGeneratingLocation ? "Generating..." : "Generate Location"}
                  </span>
                </Button>
              </div>

              {pincodeError ? (
                <p className="text-[11px] font-medium text-danger">
                  {pincodeError}
                </p>
              ) : null}

              {suggestedAreas.length > 1 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground">
                    Areas:
                  </span>
                  {suggestedAreas.map((areaName) => (
                    <button
                      key={areaName}
                      type="button"
                      onClick={() => {
                        form.setValue("area", areaName, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                        const district = form.getValues("district");
                        const town = form.getValues("town");
                        const pin = form.getValues("pincode") ?? "";
                        form.setValue(
                          "googleMapsUrl",
                          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            [areaName, town, district, pin]
                              .filter(Boolean)
                              .join(", "),
                          )}`,
                          { shouldDirty: true },
                        );
                      }}
                      className={
                        watchedArea === areaName
                          ? "rounded-md border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                          : "rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                      }
                    >
                      {areaName}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="grid gap-2.5 sm:grid-cols-3">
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

              <div className="grid gap-2.5 sm:grid-cols-2">
                <FormInput
                  control={form.control}
                  name="fullAddress"
                  label="Full Address"
                  placeholder="Door No, Street, Landmark"
                />

                <FormInput
                  control={form.control}
                  name="googleMapsUrl"
                  label="Google Maps URL"
                  type="url"
                  placeholder="https://maps.google.com/?q=..."
                />
              </div>
            </section>

            <section className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-center gap-2 border-b border-border/70 pb-2">
                <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Globe className="size-3.5" aria-hidden="true" />
                </span>
                <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
                  Digital Presence
                </h3>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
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
            </section>
          </div>
        </div>
      </div>

      <DialogFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-subtle/40 px-6 py-3">
        <span className="text-xs text-muted-foreground">
          {isEditMode
            ? "Use row selection checklist or row actions to reassign employee."
            : "Assign employee after creation using the leads table checklist."}
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">
            {isEditMode ? "Save Changes" : "Create Lead"}
          </Button>
        </div>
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
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-5xl">
        <DialogHeader className="border-b border-border bg-surface-subtle/50 px-6 py-3.5 pr-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UserPlus className="size-4" aria-hidden="true" />
              </div>
              <DialogTitle className="font-heading text-lg font-semibold">
                {lead ? `Edit Lead · ${lead.id}` : "Add New Lead"}
              </DialogTitle>
            </div>
            {!lead ? (
              <StatusBadge tone="info" size="sm">
                Status: NEW
              </StatusBadge>
            ) : (
              <StatusBadge tone="neutral" size="sm">
                {lead.status}
              </StatusBadge>
            )}
          </div>
          <DialogDescription className="sr-only">
            {lead
              ? "Update business, contact, and location details for this lead."
              : "Capture a new business prospect."}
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
