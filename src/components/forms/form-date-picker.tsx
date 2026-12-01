"use client";

import type { ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./form-field-wrapper";

export interface FormDatePickerProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  readonly control: Control<TFieldValues>;
  readonly name: TName;
  readonly label: string;
  readonly description?: string;
  readonly rightLabel?: ReactNode;
  readonly required?: boolean;
  readonly min?: string;
  readonly max?: string;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly inputClassName?: string;
}

export function FormDatePicker<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  description,
  rightLabel,
  required,
  min,
  max,
  disabled = false,
  className,
  inputClassName,
}: FormDatePickerProps<TFieldValues, TName>) {
  return (
    <FormFieldWrapper
      control={control}
      name={name}
      label={label}
      description={description}
      rightLabel={rightLabel}
      required={required}
      className={className}
    >
      {({ id, field, invalid, describedBy }) => (
        <div className="relative flex items-center">
          <Calendar
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground"
          />
          <Input
            id={id}
            ref={field.ref}
            name={field.name}
            type="date"
            value={
              field.value === undefined || field.value === null
                ? ""
                : String(field.value)
            }
            onChange={(event) => field.onChange(event.target.value)}
            onBlur={field.onBlur}
            min={min}
            max={max}
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={cn("h-9 bg-surface pl-8 shadow-xs", inputClassName)}
          />
        </div>
      )}
    </FormFieldWrapper>
  );
}

