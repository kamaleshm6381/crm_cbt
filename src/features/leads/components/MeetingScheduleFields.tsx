"use client";

import { MapPin, Video } from "lucide-react";
import {
  useWatch,
  type Control,
  type FieldPath,
  type FieldValues,
  type UseFormSetValue,
} from "react-hook-form";
import { FormDatePicker, FormInput } from "@/components/forms";
import { cn } from "@/lib/utils";
import type { LeadMeetingMode } from "../types/lead.types";

export interface MeetingScheduleFieldsProps<
  TFieldValues extends FieldValues,
> {
  readonly control: Control<TFieldValues>;
  readonly setValue: UseFormSetValue<TFieldValues>;
  readonly todayDate: string;
  readonly locationFieldName: FieldPath<TFieldValues>;
}

const MODE_CHOICES: ReadonlyArray<{
  readonly value: LeadMeetingMode;
  readonly title: string;
  readonly subtitle: string;
  readonly icon: typeof MapPin;
}> = [
  {
    value: "IN_PERSON",
    title: "In-Person Visit",
    subtitle: "Direct Meet · Client Office / On-Site",
    icon: MapPin,
  },
  {
    value: "ONLINE",
    title: "Virtual Meeting",
    subtitle: "Online Meet · Google Meet / Zoom",
    icon: Video,
  },
];

export function MeetingScheduleFields<TFieldValues extends FieldValues>({
  control,
  setValue,
  todayDate,
  locationFieldName,
}: MeetingScheduleFieldsProps<TFieldValues>) {
  const modePath = "meetingMode" as FieldPath<TFieldValues>;
  const datePath = "meetingDate" as FieldPath<TFieldValues>;
  const timePath = "meetingTime" as FieldPath<TFieldValues>;

  const selectedMode = useWatch({
    control,
    name: modePath,
  }) as LeadMeetingMode | undefined;
  const activeMode: LeadMeetingMode = selectedMode ?? "IN_PERSON";

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-foreground">
          Meeting Format <span className="text-danger">*</span>
        </span>
        <div
          role="radiogroup"
          aria-label="Meeting format"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          {MODE_CHOICES.map((option) => {
            const Icon = option.icon;
            const isSelected = activeMode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() =>
                  setValue(modePath, option.value as never, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected
                    ? "border-primary/50 bg-primary/8 ring-1 ring-primary/35"
                    : "border-border bg-surface hover:bg-surface-subtle",
                )}
              >
                <Icon
                  className={cn(
                    "mt-0.5 size-4 shrink-0",
                    isSelected ? "text-primary" : "text-muted-foreground",
                  )}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    {option.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {option.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormDatePicker
          control={control}
          name={datePath}
          label="Meeting Date"
          min={todayDate}
          required
        />
        <FormInput
          control={control}
          name={timePath}
          label="Meeting Time"
          type="time"
          required
        />
      </div>

      <FormInput
        control={control}
        name={locationFieldName}
        label={
          activeMode === "IN_PERSON"
            ? "Visit Venue / Client Address"
            : "Video Meeting Link / Platform"
        }
        placeholder={
          activeMode === "IN_PERSON"
            ? "e.g. Client Office, RS Puram, Coimbatore"
            : "e.g. Google Meet link or Zoom ID"
        }
        required
      />
    </div>
  );
}
