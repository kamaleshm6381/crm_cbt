"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Pencil,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { leadManagementFormSchema } from "@/features/leads/schemas/lead.schema";
import { notifyCrm } from "@/stores/notification-store";
import { useBusinessDetails } from "../hooks/useBusinessDetails";
import {
  DEFAULT_LOCATION_SEARCH_VALUES,
  useBusinessSearch,
} from "../hooks/useBusinessSearch";
import type { AddToLeadFormValues } from "../schemas/add-to-lead.schema";
import type {
  DiscoveredBusinessDetails,
  DiscoveredBusinessSummary,
  EditableBusinessDetails,
} from "../types/location-explorer.types";
import { AddToLeadDialog } from "./AddToLeadDialog";
import { BusinessDetailsDrawer } from "./BusinessDetailsDrawer";
import { BusinessMap } from "./BusinessMap";
import { BusinessResultsList } from "./BusinessResultsList";
import { LocationSearchPanel } from "./LocationSearchPanel";

type ExplorerIntimation =
  | {
      readonly id: number;
      readonly kind: "lead_added";
      readonly businessName: string;
      readonly leadId: string;
    }
  | {
      readonly id: number;
      readonly kind: "details_updated";
      readonly businessName: string;
      readonly updatedSummary: string;
    };

function normalizeMinTwoChars(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim() ?? "";
  if (trimmed.length >= 2) {
    return trimmed.slice(0, 80);
  }
  const safeFallback = fallback.trim();
  return safeFallback.length >= 2 ? safeFallback.slice(0, 80) : "Local Area";
}

function formatUpdatedFieldsSummary(
  edited: EditableBusinessDetails,
  previous?: DiscoveredBusinessSummary | null,
): string {
  const changed: string[] = [];
  if (!previous || edited.businessName !== previous.businessName) {
    changed.push("Business Name");
  }
  if (!previous || edited.phone !== (previous.phone ?? "")) {
    changed.push("Phone");
  }
  if (!previous || edited.email !== (previous.email ?? "")) {
    changed.push("Email");
  }
  if (!previous || edited.formattedAddress !== previous.formattedAddress) {
    changed.push("Address");
  }
  if (!previous || edited.websiteUri !== (previous.websiteUri ?? "")) {
    changed.push("Website");
  }
  if (!previous || edited.category !== previous.category) {
    changed.push("Category");
  }
  return changed.length > 0
    ? `Updated ${changed.join(", ")}`
    : "Details refreshed locally";
}

export function LocationExplorerView() {
  const { leads, employees, addLead } = useLeadsManagement();

  const {
    submittedQuery,
    businesses,
    geocodedLocation,
    providerLabel,
    hasSearched,
    isLoading: isSearching,
    isFetching,
    error: searchError,
    executeSearch,
    refetch,
    clearSearch,
  } = useBusinessSearch();

  const [selectedBusiness, setSelectedBusiness] =
    useState<DiscoveredBusinessSummary | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addToLeadBusiness, setAddToLeadBusiness] =
    useState<DiscoveredBusinessDetails | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<ExplorerIntimation | null>(
    null,
  );
  const noticeCounterRef = useRef(0);

  const {
    businessDetails,
    editedMap,
    hasLocalEdits,
    isLoading: isLoadingDetails,
    error: detailsError,
    refetch: refetchDetails,
    saveEditedDetails,
  } = useBusinessDetails(selectedBusiness);

  const editedBusinessIds = useMemo(
    () => new Set(Object.keys(editedMap)),
    [editedMap],
  );

  const displayBusinesses = useMemo(
    () =>
      businesses.map((item) => {
        const edited = editedMap[item.businessId];
        if (!edited) {
          return item;
        }
        return {
          ...item,
          businessName: edited.businessName,
          phone: edited.phone || undefined,
          email: edited.email || undefined,
          category: edited.category,
          formattedAddress: edited.formattedAddress,
          websiteUri: edited.websiteUri || undefined,
          city: edited.city || undefined,
          district: edited.district || undefined,
          area: edited.area || undefined,
          pincode: edited.pincode || undefined,
          state: edited.state || undefined,
        };
      }),
    [businesses, editedMap],
  );

  const handleSelectBusiness = (business: DiscoveredBusinessSummary) => {
    setSelectedBusiness(business);
    setDrawerOpen(true);
  };

  const handleSaveEditedDetails = (
    businessId: string,
    edited: EditableBusinessDetails,
  ) => {
    const previous =
      displayBusinesses.find((item) => item.businessId === businessId) ?? null;
    saveEditedDetails(businessId, edited);

    const updatedSummary = formatUpdatedFieldsSummary(edited, previous);
    noticeCounterRef.current += 1;
    setBannerNotice({
      id: noticeCounterRef.current,
      kind: "details_updated",
      businessName: edited.businessName,
      updatedSummary,
    });
    notifyCrm({
      title: "Business Details Updated",
      message: `${edited.businessName} — ${updatedSummary}.`,
      tone: "info",
      category: "location_explorer",
    });
  };

  const handleConfirmSaveLead = (
    business: DiscoveredBusinessDetails,
    values: AddToLeadFormValues,
  ): boolean => {
    setSaveError(null);
    const searchLocationFallback =
      submittedQuery?.particularLocation ||
      submittedQuery?.district ||
      submittedQuery?.pincode ||
      "Coimbatore";
    const resolvedDistrict = normalizeMinTwoChars(
      business.district ??
        geocodedLocation?.district ??
        (submittedQuery?.district || undefined),
      searchLocationFallback,
    );
    const resolvedTown = normalizeMinTwoChars(
      business.city ?? geocodedLocation?.city,
      resolvedDistrict,
    );
    const resolvedArea = normalizeMinTwoChars(
      business.area ??
        geocodedLocation?.area ??
        (submittedQuery?.particularLocation || undefined),
      resolvedTown,
    );

    const alternatePhone =
      business.secondaryPhone && business.secondaryPhone !== values.phone
        ? business.secondaryPhone
        : "";
    const noteParts = [
      `Discovered via Location Explorer (${business.providerLabel}, ID: ${business.businessId}).`,
      business.email ? `Email: ${business.email}` : "",
    ].filter(Boolean);

    const leadCandidate = {
      businessName: values.businessName,
      businessCategory: values.category,
      contactPerson: business.operator || "Owner / Manager",
      phone: values.phone,
      alternatePhone,
      district: resolvedDistrict,
      town: resolvedTown,
      area: resolvedArea,
      fullAddress: values.fullAddress,
      googleMapsUrl: "",
      websiteUrl: business.websiteUri ?? "",
      instagramUrl: "",
      source: "LOCATION_EXPLORER" as const,
      requiredService: values.requiredService,
      priority: values.priority,
      description: noteParts.join(" "),
      assignedEmployeeId: values.assignedEmployeeId,
    };

    const validatedLead = leadManagementFormSchema.safeParse(leadCandidate);
    if (!validatedLead.success) {
      setSaveError(
        validatedLead.error.issues[0]?.message ??
          "Could not validate lead details before saving.",
      );
      return false;
    }

    const createdLeadId = addLead(validatedLead.data, {
      discoveredBusinessId: business.businessId,
      pincode:
        business.pincode ??
        geocodedLocation?.pincode ??
        (submittedQuery?.pincode || undefined),
      state: business.state ?? geocodedLocation?.state,
    });

    noticeCounterRef.current += 1;
    setBannerNotice({
      id: noticeCounterRef.current,
      kind: "lead_added",
      leadId: createdLeadId,
      businessName: values.businessName,
    });
    setAddToLeadBusiness(null);
    setDrawerOpen(false);
    return true;
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="OpenStreetMap & Leaflet Discovery"
        title="Location Explorer"
        description="Search businesses by location and category on OpenStreetMap, inspect verified details, and convert prospects into CRM leads."
        badge={
          providerLabel ? (
            <StatusBadge tone="neutral" size="sm">
              {providerLabel}
            </StatusBadge>
          ) : null
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Location Explorer" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/admin/leads" />}
            className="h-9 gap-1.5 bg-surface shadow-xs"
          >
            <span>Lead Management</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        }
      />

      {bannerNotice ? (
        <div
          role="status"
          className={
            bannerNotice.kind === "lead_added"
              ? "flex flex-col gap-2 rounded-xl border border-success/35 bg-success/10 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
              : "flex flex-col gap-2 rounded-xl border border-info/35 bg-info/10 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
          }
        >
          <div className="flex items-start gap-2.5 sm:items-center">
            {bannerNotice.kind === "lead_added" ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success sm:mt-0" />
            ) : (
              <Pencil className="mt-0.5 size-4 shrink-0 text-info sm:mt-0" />
            )}
            <p className="text-foreground">
              {bannerNotice.kind === "lead_added" ? (
                <>
                  Added{" "}
                  <span className="font-semibold">
                    {bannerNotice.businessName}
                  </span>{" "}
                  to Lead Management as{" "}
                  <span className="font-mono font-semibold">
                    {bannerNotice.leadId}
                  </span>{" "}
                  (Status: <span className="font-mono font-semibold">NEW</span>{" "}
                  · Source:{" "}
                  <span className="font-mono font-semibold">
                    LOCATION_EXPLORER
                  </span>
                  ).
                </>
              ) : (
                <>
                  Updated{" "}
                  <span className="font-semibold">
                    {bannerNotice.businessName}
                  </span>{" "}
                  — {bannerNotice.updatedSummary}. Ready to add to Lead
                  Management.
                </>
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {bannerNotice.kind === "lead_added" ? (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/admin/leads" />}
                className="h-8 gap-1 bg-surface text-xs"
              >
                <span>View in Leads</span>
                <ArrowRight className="size-3.5" />
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setBannerNotice(null)}
              aria-label="Dismiss notification"
              className="size-7 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </div>
      ) : null}

      {saveError ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-sm text-foreground"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-danger" />
            <span>{saveError}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setSaveError(null)}
            aria-label="Dismiss save error"
            className="size-7"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      ) : null}

      <LocationSearchPanel
        defaultValues={DEFAULT_LOCATION_SEARCH_VALUES}
        isSearching={isSearching || isFetching}
        hasSearched={hasSearched}
        onSearch={(values) => {
          setSelectedBusiness(null);
          setDrawerOpen(false);
          setSaveError(null);
          executeSearch(values);
        }}
        onClear={() => {
          setSelectedBusiness(null);
          setDrawerOpen(false);
          setSaveError(null);
          clearSearch();
        }}
      />

      {searchError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-warning/45 bg-warning/10 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-warning" />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">
                Business Discovery Notice
              </p>
              <p className="text-xs text-muted-foreground">
                {searchError.message}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="h-8 shrink-0 bg-surface text-xs"
          >
            {isFetching ? "Retrying..." : "Retry Search"}
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <BusinessResultsList
            businesses={displayBusinesses}
            selectedBusinessId={selectedBusiness?.businessId ?? null}
            editedBusinessIds={editedBusinessIds}
            existingLeads={leads}
            hasSearched={hasSearched}
            isLoading={isSearching || isFetching}
            providerLabel={providerLabel}
            onSelectBusiness={handleSelectBusiness}
          />
        </div>

        <div className="lg:col-span-7">
          <BusinessMap
            businesses={displayBusinesses}
            geocodedLocation={geocodedLocation}
            selectedBusinessId={selectedBusiness?.businessId ?? null}
            isLoading={isSearching || isFetching}
            onSelectBusiness={handleSelectBusiness}
          />
        </div>
      </div>

      <BusinessDetailsDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        selectedBusiness={selectedBusiness}
        businessDetails={businessDetails}
        isLoading={isLoadingDetails}
        error={detailsError}
        hasLocalEdits={hasLocalEdits}
        onRetryFetch={() => void refetchDetails()}
        onSaveEditedDetails={handleSaveEditedDetails}
        onAddToLeads={(details) => setAddToLeadBusiness(details)}
      />

      <AddToLeadDialog
        open={addToLeadBusiness !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setAddToLeadBusiness(null);
          }
        }}
        business={addToLeadBusiness}
        existingLeads={leads}
        employees={employees}
        onConfirmSave={handleConfirmSaveLead}
      />
    </div>
  );
}
