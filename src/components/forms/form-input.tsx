"use client";

import type { HTMLInputTypeAttribute, ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./form-field-wrapper";

export interface FormInputProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  readonly control: Control<TFieldValues>;
  readonly name: TName;
  readonly label: string;
  readonly description?: string;
  readonly rightLabel?: ReactNode;
  readonly required?: boolean;
  readonly type?: HTMLInputTypeAttribute;
  readonly placeholder?: string;
  readonly autoComplete?: string;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly startIcon?: ReactNode;
  readonly endIcon?: ReactNode;
  readonly min?: string | number;
  readonly max?: string | number;
  readonly step?: string | number;
  readonly maxLength?: number;
  readonly className?: string;
  readonly inputClassName?: string;
}

export function FormInput<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  description,
  rightLabel,
  required,
  type = "text",
  placeholder,
  autoComplete,
  disabled = false,
  readOnly = false,
  startIcon,
  endIcon,
  min,
  max,
  step,
  maxLength,
  className,
  inputClassName,
}: FormInputProps<TFieldValues, TName>) {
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
          {startIcon ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 flex items-center text-muted-foreground"
            >
              {startIcon}
            </span>
          ) : null}
          <Input
            id={id}
            ref={field.ref}
            name={field.name}
            type={type}
            value={
              field.value === undefined || field.value === null
                ? ""
                : String(field.value)
            }
            onChange={(event) => field.onChange(event.target.value)}
            onBlur={field.onBlur}
            placeholder={placeholder}
            autoComplete={autoComplete}
            disabled={disabled}
            readOnly={readOnly}
            min={min}
            max={max}
            step={step}
            maxLength={maxLength}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={cn(
              "h-9 bg-surface shadow-xs",
              Boolean(startIcon) && "pl-8",
              Boolean(endIcon) && "pr-8",
              inputClassName,
            )}
          />
          {endIcon ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 flex items-center text-muted-foreground"
            >
              {endIcon}
            </span>
          ) : null}
        </div>
      )}
    </FormFieldWrapper>
  );
}

