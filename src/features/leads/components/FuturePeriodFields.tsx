"use client";

import { CalendarClock } from "lucide-react";
import type { Control, FieldValues, Path, UseFormSetValue } from "react-hook-form";
import { FormDatePicker, FormInput } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { addFutureMonthsIso } from "../utils/lead-helpers";

export interface FuturePeriodFieldsProps<TFieldValues extends FieldValues> {
  readonly control: Control<TFieldValues>;
  readonly setValue: UseFormSetValue<TFieldValues>;
  readonly todayDate: string;
}

const FUTURE_PRESETS: ReadonlyArray<{
  readonly label: string;
  readonly periodLabel: string;
  readonly months: number | null;
}> = [
  { label: "No Date (Optional)", periodLabel: "", months: null },
  { label: "3 Months", periodLabel: "After 3 Months", months: 3 },
  { label: "6 Months", periodLabel: "After 6 Months", months: 6 },
  { label: "1 Year", periodLabel: "After 1 Year", months: 12 },
  { label: "2 Years", periodLabel: "After 2 Years", months: 24 },
];

export function FuturePeriodFields<TFieldValues extends FieldValues>({
  control,
  setValue,
  todayDate,
}: FuturePeriodFieldsProps<TFieldValues>) {
  const dateField = "futureContactDate" as Path<TFieldValues>;
  const labelField = "futurePeriodLabel" as Path<TFieldValues>;

  return (
    <div className="space-y-3 rounded-xl border border-info/30 bg-accent/35 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <CalendarClock className="size-4 text-primary" />
          <span>Future Contact Time Period (Optional)</span>
        </div>
        <span className="text-[11px] text-muted-foreground">
          Alert triggers automatically when date arrives
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FUTURE_PRESETS.map((preset) => (
          <Button
            key={preset.label}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const nextDate =
                preset.months !== null
                  ? addFutureMonthsIso(preset.months, todayDate)
                  : "";
              setValue(dateField, nextDate as never, { shouldValidate: true });
              setValue(labelField, preset.periodLabel as never, {
                shouldValidate: true,
              });
            }}
            className="h-7 bg-surface px-2.5 text-xs"
          >
            {preset.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormDatePicker
          control={control}
          name={dateField}
          label="Future Contact Date (Optional)"
          min={todayDate}
        />
        <FormInput
          control={control}
          name={labelField}
          label="Period Note (Optional)"
          placeholder="e.g. After 1 year when vendor contract ends"
        />
      </div>
    </div>
  );
}
