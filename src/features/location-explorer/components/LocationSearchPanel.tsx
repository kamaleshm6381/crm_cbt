"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCcw, Search } from "lucide-react";
import { useForm } from "react-hook-form";
import { FormInput, FormSelect } from "@/components/forms";
import { ContentCard } from "@/components/layout/content-card";
import { Button } from "@/components/ui/button";
import type { SelectOption } from "@/types";
import {
  locationSearchSchema,
  type LocationSearchFormValues,
} from "../schemas/location-search.schema";
import { BUSINESS_CATEGORIES } from "../types/location-explorer.types";

const categoryOptions: readonly SelectOption[] = BUSINESS_CATEGORIES.map(
  (category) => ({
    label: category,
    value: category,
  }),
);

export interface LocationSearchPanelProps {
  readonly defaultValues: LocationSearchFormValues;
  readonly isSearching?: boolean;
  readonly hasSearched?: boolean;
  readonly onSearch: (values: LocationSearchFormValues) => void;
  readonly onClear: () => void;
}

export function LocationSearchPanel({
  defaultValues,
  isSearching = false,
  hasSearched = false,
  onSearch,
  onClear,
}: LocationSearchPanelProps) {
  const form = useForm<LocationSearchFormValues>({
    resolver: zodResolver(locationSearchSchema),
    defaultValues,
  });

  const handleReset = () => {
    form.reset(defaultValues);
    onClear();
  };

  return (
    <ContentCard
      title="Search Businesses"
      description="Filter by District, Pincode, and Particular Location, choose a Business Category, and search OpenStreetMap data."
    >
      <form
        onSubmit={form.handleSubmit(onSearch)}
        className="space-y-4"
        noValidate
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <FormInput
            control={form.control}
            name="district"
            label="District"
            placeholder="e.g. Coimbatore"
          />
          <FormInput
            control={form.control}
            name="pincode"
            label="Pincode"
            placeholder="e.g. 641002"
            maxLength={6}
          />
          <FormInput
            control={form.control}
            name="particularLocation"
            label="Particular Location"
            placeholder="e.g. RS Puram, Gandhipuram"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <FormSelect
              control={form.control}
              name="category"
              label="Business Category"
              options={categoryOptions}
              required
            />
          </div>

          <div className="lg:col-span-4">
            <FormInput
              control={form.control}
              name="keyword"
              label="Keyword (Optional)"
              placeholder="e.g. Family Dining, Pharmacy"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-3 lg:justify-end">
            {hasSearched ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-9 gap-1.5 bg-surface"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Clear</span>
              </Button>
            ) : null}
            <Button
              type="submit"
              disabled={isSearching}
              className="h-9 flex-1 gap-1.5 sm:flex-initial sm:px-5"
            >
              <Search className="size-4" aria-hidden="true" />
              <span>{isSearching ? "Searching..." : "Search"}</span>
            </Button>
          </div>
        </div>
      </form>
    </ContentCard>
  );
}
