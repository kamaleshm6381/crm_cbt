"use client";

import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./form-field-wrapper";

export interface FormCheckboxProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  readonly control: Control<TFieldValues>;
  readonly name: TName;
  readonly label: string;
  readonly description?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
}

export function FormCheckbox<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  description,
  required = false,
  disabled = false,
  className,
}: FormCheckboxProps<TFieldValues, TName>) {
  return (
    <FormFieldWrapper
      control={control}
      name={name}
      className={className}
    >
      {({ id, field, invalid, describedBy }) => (
        <div className="flex items-start gap-2.5">
          <Checkbox
            id={id}
            checked={Boolean(field.value)}
            onCheckedChange={(checked) => field.onChange(checked)}
            onBlur={field.onBlur}
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className="mt-0.5"
          />
          <div className="grid gap-1 leading-none">
            <Label
              htmlFor={id}
              className={cn(
                "cursor-pointer font-medium text-foreground",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <span>{label}</span>
              {required ? (
                <span aria-hidden="true" className="text-danger">
                  *
                </span>
              ) : null}
            </Label>
            {description ? (
              <p className="text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
        </div>
      )}
    </FormFieldWrapper>
  );
}

