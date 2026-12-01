"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Star,
  User,
  X,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { LoadingState } from "@/components/common/loading-state";
import { StatusBadge } from "@/components/common/status-badge";
import { FormInput, FormSelect } from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { SelectOption } from "@/types";
import type { BusinessDiscoveryError } from "../services/business-discovery.service";
import {
  BUSINESS_CATEGORIES,
  type BusinessCategory,
  type DiscoveredBusinessDetails,
  type DiscoveredBusinessSummary,
  type EditableBusinessDetails,
} from "../types/location-explorer.types";

const editDetailsSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || (val.length >= 10 && /^[+\d\s()-]+$/.test(val)),
      { message: "Enter a valid phone number or leave blank" },
    ),
  email: z
    .string()
    .trim()
    .refine((val) => val === "" || z.email().safeParse(val).success, {
      message: "Enter a valid email address or leave blank",
    }),
  category: z.enum(BUSINESS_CATEGORIES),
  formattedAddress: z.string().trim().max(260),
  websiteUri: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) {
          return true;
        }
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Enter a valid http(s) URL" },
    ),
  city: z.string().trim().max(80),
  district: z.string().trim().max(80),
  area: z.string().trim().max(100),
  pincode: z
    .string()
    .trim()
    .refine((val) => val === "" || /^\d{6}$/.test(val), {
      message: "Pincode must be 6 digits",
    }),
  state: z.string().trim().max(80),
});

type EditDetailsValues = z.infer<typeof editDetailsSchema>;

const categoryOptions: readonly SelectOption[] = BUSINESS_CATEGORIES.map(
  (cat) => ({
    label: cat,
    value: cat,
  }),
);

function resolveKnownCategory(raw: string): BusinessCategory {
  const matched = BUSINESS_CATEGORIES.find(
    (item) => item.toLowerCase() === raw.trim().toLowerCase(),
  );
  return matched ?? "Other Businesses";
}

function textOrUnavailable(value?: string | null): string {
  return value && value.trim().length > 0 ? value : "Not Available";
}

export interface BusinessDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly selectedBusiness: DiscoveredBusinessSummary | null;
  readonly businessDetails: DiscoveredBusinessDetails | null;
  readonly isLoading: boolean;
  readonly error: BusinessDiscoveryError | null;
  readonly hasLocalEdits: boolean;
  readonly onRetryFetch: () => void;
  readonly onSaveEditedDetails: (
    businessId: string,
    edited: EditableBusinessDetails,
  ) => void;
  readonly onAddToLeads: (business: DiscoveredBusinessDetails) => void;
}

interface EditBusinessFormProps {
  readonly business: DiscoveredBusinessDetails;
  readonly onCancel: () => void;
  readonly onSave: (edited: EditableBusinessDetails) => void;
}

function EditBusinessForm({
  business,
  onCancel,
  onSave,
}: EditBusinessFormProps) {
  const form = useForm<EditDetailsValues>({
    resolver: zodResolver(editDetailsSchema),
    defaultValues: {
      businessName: business.businessName,
      phone: business.phone ?? "",
      email: business.email ?? "",
      category: resolveKnownCategory(business.category),
      formattedAddress: business.formattedAddress,
      websiteUri: business.websiteUri ?? "",
      city: business.city ?? "",
      district: business.district ?? "",
      area: business.area ?? "",
      pincode: business.pincode ?? "",
      state: business.state ?? "",
    },
  });

  const handleSubmit = (values: EditDetailsValues) => {
    onSave({
      businessId: business.businessId,
      businessName: values.businessName,
      phone: values.phone,
      email: values.email,
      category: values.category,
      formattedAddress: values.formattedAddress,
      websiteUri: values.websiteUri,
      city: values.city,
      district: values.district,
      area: values.area,
      pincode: values.pincode,
      state: values.state,
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormInput
          control={form.control}
          name="businessName"
          label="Business Name"
          required
        />
        <FormSelect
          control={form.control}
          name="category"
          label="Business Category"
          options={categoryOptions}
          required
        />
        <FormInput
          control={form.control}
          name="phone"
          label="Phone Number"
          placeholder="+91 98450 00000"
        />
        <FormInput
          control={form.control}
          name="email"
          label="Email"
          placeholder="contact@business.in"
        />
        <FormInput
          control={form.control}
          name="websiteUri"
          label="Website"
          placeholder="https://example.in"
          className="sm:col-span-2"
        />
      </div>

      <FormInput
        control={form.control}
        name="formattedAddress"
        label="Full Address"
      />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormInput control={form.control} name="area" label="Area" />
        <FormInput control={form.control} name="city" label="City" />
        <FormInput control={form.control} name="district" label="District" />
        <FormInput control={form.control} name="pincode" label="Pincode" />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm">
          Apply Changes
        </Button>
      </div>
    </form>
  );
}

export function BusinessDetailsDrawer({
  open,
  onOpenChange,
  selectedBusiness,
  businessDetails,
  isLoading,
  error,
  hasLocalEdits,
  onRetryFetch,
  onSaveEditedDetails,
  onAddToLeads,
}: BusinessDetailsDrawerProps) {
  const [editingBusinessId, setEditingBusinessId] = useState<string | null>(
    null,
  );
  const [justUpdatedBusinessId, setJustUpdatedBusinessId] = useState<
    string | null
  >(null);

  if (!selectedBusiness) {
    return null;
  }

  const effectiveBusiness = businessDetails ?? selectedBusiness;
  const isEditing =
    businessDetails !== null && editingBusinessId === businessDetails.businessId;
  const showUpdatedAlert =
    businessDetails !== null &&
    !isEditing &&
    justUpdatedBusinessId === businessDetails.businessId;

  const openingLines = businessDetails?.openingHoursLines?.length
    ? businessDetails.openingHoursLines
    : businessDetails?.openingHoursText
      ? [businessDetails.openingHoursText]
      : null;

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setEditingBusinessId(null);
          setJustUpdatedBusinessId(null);
        }
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent side="right" className="w-full sm:max-w-xl">
        <SheetHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <StatusBadge tone="neutral" size="sm">
              {effectiveBusiness.category}
            </StatusBadge>
            <StatusBadge tone="info" size="sm">
              {effectiveBusiness.providerLabel}
            </StatusBadge>
            {hasLocalEdits ? (
              <StatusBadge tone="warning" size="sm">
                Edited Locally
              </StatusBadge>
            ) : null}
          </div>

          <SheetTitle className="text-lg">
            {effectiveBusiness.businessName}
          </SheetTitle>
          <SheetDescription>
            {textOrUnavailable(effectiveBusiness.formattedAddress)}
          </SheetDescription>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Button
              type="button"
              size="sm"
              disabled={!businessDetails || isLoading}
              onClick={() => {
                if (businessDetails) {
                  onAddToLeads(businessDetails);
                }
              }}
              className="h-8 gap-1.5"
            >
              <BookmarkPlus className="size-3.5" aria-hidden="true" />
              <span>Add to Leads</span>
            </Button>

            {businessDetails ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setJustUpdatedBusinessId(null);
                  setEditingBusinessId(
                    isEditing ? null : businessDetails.businessId,
                  );
                }}
                className="h-8 gap-1.5 bg-surface"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                <span>{isEditing ? "View Details" : "Edit Details"}</span>
              </Button>
            ) : null}

            {effectiveBusiness.osmUrl ? (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <a
                    href={effectiveBusiness.osmUrl}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
                className="h-8 gap-1.5 bg-surface"
              >
                <MapPin className="size-3.5" aria-hidden="true" />
                <span>OpenStreetMap</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <LoadingState
              variant="list"
              count={5}
              label="Loading business details..."
            />
          ) : error ? (
            <div className="rounded-xl border border-danger/35 bg-danger/10 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
                <div className="space-y-2">
                  <p className="font-semibold text-foreground">
                    Unable to retrieve business details
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {error.message}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRetryFetch}
                    className="h-8 bg-surface text-xs"
                  >
                    Retry Details Fetch
                  </Button>
                </div>
              </div>
            </div>
          ) : isEditing && businessDetails ? (
            <EditBusinessForm
              key={businessDetails.businessId}
              business={businessDetails}
              onCancel={() => setEditingBusinessId(null)}
              onSave={(edited) => {
                onSaveEditedDetails(businessDetails.businessId, edited);
                setEditingBusinessId(null);
                setJustUpdatedBusinessId(businessDetails.businessId);
              }}
            />
          ) : businessDetails ? (
            <div className="space-y-5">
              {showUpdatedAlert ? (
                <div
                  role="status"
                  className="flex items-start justify-between gap-2 rounded-lg border border-success/35 bg-success/10 px-3.5 py-2.5 text-xs text-foreground"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                    <div>
                      <p className="font-semibold">Business Details Updated</p>
                      <p className="text-muted-foreground">
                        Changes saved for{" "}
                        <span className="font-medium text-foreground">
                          {businessDetails.businessName}
                        </span>
                        . Review below or click Add to Leads.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setJustUpdatedBusinessId(null)}
                    aria-label="Dismiss edit confirmation"
                    className="size-6 shrink-0"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              ) : null}

              {!businessDetails.phone ? (
                <div className="rounded-lg border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs text-muted-foreground">
                  This listing does not have a phone number mapped in{" "}
                  {businessDetails.providerLabel}. Use{" "}
                  <span className="font-semibold text-foreground">
                    Edit Details
                  </span>{" "}
                  above or enter a verified contact number when saving to Leads.
                </div>
              ) : null}

              <dl className="grid gap-3.5 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">
                    Business Name
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {businessDetails.businessName}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">
                    Phone Number
                  </dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-foreground tabular-nums">
                    <Phone className="size-3.5 text-muted-foreground" />
                    <span>{textOrUnavailable(businessDetails.phone)}</span>
                  </dd>
                </div>

                {businessDetails.secondaryPhone ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Secondary Phone
                    </dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-foreground tabular-nums">
                      <Phone className="size-3.5 text-muted-foreground" />
                      <span>{businessDetails.secondaryPhone}</span>
                    </dd>
                  </div>
                ) : null}

                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5">
                    <Mail className="size-3.5 shrink-0 text-muted-foreground" />
                    {businessDetails.email ? (
                      <a
                        href={`mailto:${businessDetails.email}`}
                        className="truncate text-primary hover:underline"
                      >
                        {businessDetails.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">
                        Not Available
                      </span>
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">
                    Owner / Operator
                  </dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-foreground">
                    <User className="size-3.5 shrink-0 text-muted-foreground" />
                    <span>{textOrUnavailable(businessDetails.operator)}</span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">Category</dt>
                  <dd className="mt-0.5 text-foreground">
                    {businessDetails.category}
                  </dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">
                    Full Address
                  </dt>
                  <dd className="mt-0.5 text-foreground">
                    {textOrUnavailable(businessDetails.formattedAddress)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">Website</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5">
                    <Globe className="size-3.5 shrink-0 text-muted-foreground" />
                    {businessDetails.websiteUri ? (
                      <a
                        href={businessDetails.websiteUri}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-primary hover:underline"
                      >
                        {businessDetails.websiteUri}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">
                        Not Available
                      </span>
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">Rating</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-foreground">
                    <Star className="size-3.5 text-amber-500" />
                    <span>
                      {businessDetails.rating !== undefined
                        ? `${businessDetails.rating}${
                            businessDetails.userRatingCount !== undefined
                              ? ` (${businessDetails.userRatingCount} reviews)`
                              : ""
                          }`
                        : "Not Available"}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">
                    Latitude &amp; Longitude
                  </dt>
                  <dd className="mt-0.5 flex items-center gap-1 font-mono text-xs text-foreground">
                    <Compass className="size-3.5 text-muted-foreground" />
                    <span>
                      {`${businessDetails.location.latitude.toFixed(6)}, ${businessDetails.location.longitude.toFixed(6)}`}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">
                    Provider Business ID
                  </dt>
                  <dd className="mt-0.5 break-all font-mono text-xs text-muted-foreground">
                    {businessDetails.businessId}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">Source</dt>
                  <dd className="mt-0.5 text-foreground">
                    {businessDetails.providerLabel}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-muted-foreground">Pincode</dt>
                  <dd className="mt-0.5 font-mono text-foreground">
                    {textOrUnavailable(businessDetails.pincode)}
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-border p-4">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <Clock className="size-3.5" aria-hidden="true" />
                  <span>Opening Hours</span>
                </h4>
                {openingLines ? (
                  <ul className="space-y-1 text-xs text-foreground">
                    {openingLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Not Available
                  </p>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <SheetFooter className="border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            type="button"
            disabled={!businessDetails || isLoading}
            onClick={() => {
              if (businessDetails) {
                onAddToLeads(businessDetails);
              }
            }}
            className="gap-1.5"
          >
            <BookmarkPlus className="size-4" aria-hidden="true" />
            <span>Add to Leads</span>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
