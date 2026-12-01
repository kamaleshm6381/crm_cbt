"use client";

import { Globe, Mail, MapPin, Phone, Search } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { StatusBadge } from "@/components/common/status-badge";
import { ContentCard } from "@/components/layout/content-card";
import { Button } from "@/components/ui/button";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { cn } from "@/lib/utils";
import type { DiscoveredBusinessSummary } from "../types/location-explorer.types";
import { checkLeadDuplicatesForBusiness } from "../utils/normalize-phone";

export interface BusinessResultsListProps {
  readonly businesses: readonly DiscoveredBusinessSummary[];
  readonly selectedBusinessId: string | null;
  readonly editedBusinessIds?: ReadonlySet<string>;
  readonly existingLeads: readonly LeadRecord[];
  readonly hasSearched: boolean;
  readonly isLoading: boolean;
  readonly providerLabel: string | null;
  readonly onSelectBusiness: (business: DiscoveredBusinessSummary) => void;
}

export function BusinessResultsList({
  businesses,
  selectedBusinessId,
  editedBusinessIds,
  existingLeads,
  hasSearched,
  isLoading,
  providerLabel,
  onSelectBusiness,
}: BusinessResultsListProps) {
  return (
    <ContentCard
      title={`Business Results${hasSearched ? ` (${businesses.length})` : ""}`}
      description="Select a business to focus its marker on the map and inspect full details."
      noPadding
      footer={
        businesses.length > 0 && providerLabel ? (
          <p className="w-full text-right text-[11px] font-medium text-muted-foreground">
            Source: {providerLabel}
          </p>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="p-4">
          <LoadingState
            variant="list"
            count={5}
            label="Searching OpenStreetMap & business directory..."
          />
        </div>
      ) : !hasSearched ? (
        <div className="p-4">
          <EmptyState
            compact
            icon={<Search className="size-5" />}
            title="Start a location search"
            description="Enter a location, choose a business category, and click Search to view results."
          />
        </div>
      ) : businesses.length === 0 ? (
        <div className="p-4">
          <EmptyState
            compact
            title="No matching businesses found"
            description="Try a broader city or area name, select Other Businesses, or clear the optional keyword."
          />
        </div>
      ) : (
        <ul className="max-h-[560px] divide-y divide-border overflow-y-auto">
          {businesses.map((business, index) => {
            const isSelected = business.businessId === selectedBusinessId;
            const dupes = checkLeadDuplicatesForBusiness(existingLeads, {
              businessId: business.businessId,
              phone: business.phone,
            });
            const matchedLead = dupes.matches[0]?.lead;

            return (
              <li
                key={business.businessId}
                className={cn(
                  "cursor-pointer p-4 transition-colors",
                  isSelected
                    ? "bg-accent/60 ring-1 ring-primary/35 ring-inset"
                    : "hover:bg-muted/40",
                )}
                onClick={() => onSelectBusiness(business)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {index + 1}
                      </span>
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {business.businessName}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone="neutral" size="sm">
                        {business.category}
                      </StatusBadge>
                      {editedBusinessIds?.has(business.businessId) ? (
                        <StatusBadge tone="warning" size="sm">
                          Edited
                        </StatusBadge>
                      ) : null}
                      {matchedLead ? (
                        <StatusBadge tone="success" size="sm" dot>
                          In Leads · {matchedLead.id}
                        </StatusBadge>
                      ) : null}
                    </div>

                    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" />
                      <span>
                        {business.formattedAddress || "Address not available"}
                      </span>
                    </p>

                    <p className="flex items-center gap-1.5 text-xs text-foreground tabular-nums">
                      <Phone className="size-3.5 shrink-0 text-muted-foreground" />
                      <span>{business.phone ?? "Not Available"}</span>
                    </p>

                    {business.email ? (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Mail className="size-3.5 shrink-0" />
                        <span className="truncate">{business.email}</span>
                      </p>
                    ) : null}

                    {business.websiteUri ? (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Globe className="size-3.5 shrink-0" />
                        <span className="truncate">{business.websiteUri}</span>
                      </p>
                    ) : null}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isSelected ? "default" : "outline"}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelectBusiness(business);
                    }}
                    className="h-8 shrink-0 text-xs"
                  >
                    {isSelected ? "Selected" : "Select"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </ContentCard>
  );
}
