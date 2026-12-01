import type { LocationCluster } from "@/types";

export const mockLocations: readonly LocationCluster[] = [
  {
    id: "loc-1",
    city: "San Francisco",
    state: "CA",
    country: "USA",
    latitude: 37.7749,
    longitude: -122.4194,
    activeLeadsCount: 18,
    activeCustomersCount: 9,
    pipelineValue: 312000,
  },
  {
    id: "loc-2",
    city: "Austin",
    state: "TX",
    country: "USA",
    latitude: 30.2672,
    longitude: -97.7431,
    activeLeadsCount: 14,
    activeCustomersCount: 6,
    pipelineValue: 248000,
  },
  {
    id: "loc-3",
    city: "Seattle",
    state: "WA",
    country: "USA",
    latitude: 47.6062,
    longitude: -122.3321,
    activeLeadsCount: 11,
    activeCustomersCount: 5,
    pipelineValue: 184000,
  },
  {
    id: "loc-4",
    city: "New York",
    state: "NY",
    country: "USA",
    latitude: 40.7128,
    longitude: -74.006,
    activeLeadsCount: 22,
    activeCustomersCount: 12,
    pipelineValue: 410000,
  },
] as const;

