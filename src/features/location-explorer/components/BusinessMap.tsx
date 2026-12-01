"use client";

import dynamic from "next/dynamic";
import { LoadingState } from "@/components/common/loading-state";
import { ContentCard } from "@/components/layout/content-card";
import type {
  DiscoveredBusinessSummary,
  GeocodedLocationCenter,
} from "../types/location-explorer.types";

const DynamicLeafletMapCanvas = dynamic(
  () => import("./LeafletMapCanvas").then((mod) => mod.LeafletMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] w-full items-center justify-center bg-surface-subtle sm:h-[560px]">
        <LoadingState variant="inline" label="Loading OpenStreetMap..." />
      </div>
    ),
  },
);

export interface BusinessMapProps {
  readonly businesses: readonly DiscoveredBusinessSummary[];
  readonly geocodedLocation: GeocodedLocationCenter | null;
  readonly selectedBusinessId: string | null;
  readonly isLoading: boolean;
  readonly onSelectBusiness: (business: DiscoveredBusinessSummary) => void;
}

export function BusinessMap({
  businesses,
  geocodedLocation,
  selectedBusinessId,
  isLoading,
  onSelectBusiness,
}: BusinessMapProps) {
  return (
    <ContentCard
      title="Interactive Map (OpenStreetMap)"
      description={
        geocodedLocation
          ? `Centered near ${geocodedLocation.displayName}`
          : "Click any marker to inspect business details, or select a business from the list."
      }
      noPadding
    >
      <div className="relative h-[420px] w-full sm:h-[560px]">
        {isLoading ? (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center rounded-b-xl bg-background/75 backdrop-blur-[1px]">
            <LoadingState
              variant="inline"
              label="Searching businesses on map..."
            />
          </div>
        ) : null}

        <DynamicLeafletMapCanvas
          businesses={businesses}
          geocodedLocation={geocodedLocation}
          selectedBusinessId={selectedBusinessId}
          onSelectBusiness={onSelectBusiness}
        />
      </div>
    </ContentCard>
  );
}
