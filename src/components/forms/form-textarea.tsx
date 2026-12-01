"use client";

import type { ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./form-field-wrapper";

export interface FormTextareaProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  readonly control: Control<TFieldValues>;
  readonly name: TName;
  readonly label: string;
  readonly description?: string;
  readonly rightLabel?: ReactNode;
  readonly required?: boolean;
  readonly placeholder?: string;
  readonly rows?: number;
  readonly maxLength?: number;
  readonly showCount?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly className?: string;
  readonly textareaClassName?: string;
}

export function FormTextarea<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  description,
  rightLabel,
  required,
  placeholder,
  rows = 3,
  maxLength,
  showCount = false,
  disabled = false,
  readOnly = false,
  className,
  textareaClassName,
}: FormTextareaProps<TFieldValues, TName>) {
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
      {({ id, field, invalid, describedBy }) => {
        const valueString =
          field.value === undefined || field.value === null
            ? ""
            : String(field.value);

        return (
          <div className="space-y-1">
            <Textarea
              id={id}
              ref={field.ref}
              name={field.name}
              rows={rows}
              value={valueString}
              onChange={(event) => field.onChange(event.target.value)}
              onBlur={field.onBlur}
              placeholder={placeholder}
              maxLength={maxLength}
              disabled={disabled}
              readOnly={readOnly}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={cn("bg-surface shadow-xs", textareaClassName)}
            />
            {showCount && maxLength !== undefined ? (
              <p className="text-right text-xs text-muted-foreground tabular-nums">
                {valueString.length}/{maxLength}
              </p>
            ) : null}
          </div>
        );
      }}
    </FormFieldWrapper>
  );
}

