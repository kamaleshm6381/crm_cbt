"use client";

import { useId, type ReactNode } from "react";
import {
  Controller,
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface FormFieldRenderProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  readonly id: string;
  readonly field: ControllerRenderProps<TFieldValues, TName>;
  readonly invalid: boolean;
  readonly describedBy?: string;
}

export interface FormFieldWrapperProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  readonly control: Control<TFieldValues>;
  readonly name: TName;
  readonly label?: string;
  readonly description?: string;
  readonly rightLabel?: ReactNode;
  readonly required?: boolean;
  readonly className?: string;
  readonly children: (
    props: FormFieldRenderProps<TFieldValues, TName>,
  ) => ReactNode;
}

export function FormFieldWrapper<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  description,
  rightLabel,
  required = false,
  className,
  children,
}: FormFieldWrapperProps<TFieldValues, TName>) {
  const fieldId = useId();
  const descriptionId = `${fieldId}-description`;
  const errorId = `${fieldId}-error`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const errorMessage = fieldState.error?.message;
        const invalid = Boolean(errorMessage);
        const describedBy = errorMessage
          ? errorId
          : description
            ? descriptionId
            : undefined;

        return (
          <div className={cn("flex flex-col gap-1.5", className)}>
            {label || rightLabel ? (
              <div className="flex items-center justify-between gap-2">
                {label ? (
                  <Label htmlFor={fieldId} className="text-foreground">
                    <span>{label}</span>
                    {required ? (
                      <span aria-hidden="true" className="text-danger">
                        *
                      </span>
                    ) : null}
                  </Label>
                ) : (
                  <span />
                )}
                {rightLabel ? (
                  <div className="text-xs text-muted-foreground">
                    {rightLabel}
                  </div>
                ) : null}
              </div>
            ) : null}
            {children({ id: fieldId, field, invalid, describedBy })}
            {description && !errorMessage ? (
              <p id={descriptionId} className="text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
            {errorMessage ? (
              <p id={errorId} role="alert" className="text-xs text-danger">
                {errorMessage}
              </p>
            ) : null}
          </div>
        );
      }}
    />
  );
}

