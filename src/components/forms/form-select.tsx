"use client";

import type { ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { SelectOption } from "@/types";
import { FormFieldWrapper } from "./form-field-wrapper";

export interface FormSelectProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  readonly control: Control<TFieldValues>;
  readonly name: TName;
  readonly label: string;
  readonly options: readonly SelectOption[];
  readonly placeholder?: string;
  readonly description?: string;
  readonly rightLabel?: ReactNode;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly triggerClassName?: string;
}

export function FormSelect<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  options,
  placeholder = "Select an option",
  description,
  rightLabel,
  required,
  disabled = false,
  className,
  triggerClassName,
}: FormSelectProps<TFieldValues, TName>) {
  const selectItems = options.map((opt) => ({
    label: opt.label,
    value: opt.value,
  }));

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
        <Select
          items={selectItems}
          value={
            field.value !== undefined && field.value !== null && field.value !== ""
              ? String(field.value)
              : null
          }
          onValueChange={(nextValue) => {
            field.onChange(nextValue ?? "");
          }}
          disabled={disabled}
        >
          <SelectTrigger
            id={id}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onBlur={field.onBlur}
            className={cn("h-9 w-full bg-surface shadow-xs", triggerClassName)}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent align="start">
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormFieldWrapper>
  );
}

