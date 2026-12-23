"use client";

import type { ReactNode } from "react";
import { ChevronDown, ListFilter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface FilterOption<TValue extends string = string> {
  readonly label: string;
  readonly value: TValue;
  readonly count?: number;
  readonly icon?: ReactNode;
  readonly disabled?: boolean;
}

export interface FilterDropdownProps<TValue extends string = string> {
  readonly label: string;
  readonly options: readonly FilterOption<TValue>[];
  readonly selectedValues: readonly TValue[];
  readonly onChange: (values: TValue[]) => void;
  readonly mode?: "multiple" | "single";
  readonly icon?: ReactNode;
  readonly align?: "start" | "center" | "end";
  readonly clearLabel?: string;
  readonly disabled?: boolean;
  readonly className?: string;
}

export function FilterDropdown<TValue extends string = string>({
  label,
  options,
  selectedValues,
  onChange,
  mode = "multiple",
  icon,
  align = "start",
  clearLabel = "Clear filters",
  disabled = false,
  className,
}: FilterDropdownProps<TValue>) {
  const selectedSet = new Set(selectedValues);
  const selectedCount = selectedValues.length;

  const handleMultipleToggle = (value: TValue) => {
    const next = new Set(selectedSet);
    if (next.has(value)) {
      next.delete(value);
    } else {
      next.add(value);
    }
    onChange(Array.from(next));
  };

  const handleSingleChange = (value: string) => {
    const typedValue = value as TValue;
    if (selectedSet.has(typedValue)) {
      onChange([]);
      return;
    }
    onChange([typedValue]);
  };

  const selectedLabel =
    selectedCount === 1
      ? options.find((opt) => opt.value === selectedValues[0])?.label
      : undefined;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              "h-9 gap-2 border-border bg-surface px-3 text-sm font-medium text-foreground shadow-xs hover:bg-surface-subtle",
              selectedCount > 0 && "border-primary/40 bg-accent/60",
              className,
            )}
          />
        }
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon ?? (
            <ListFilter
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}
          <span className="truncate">{label}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {selectedCount > 0 ? (
            <Badge
              variant="secondary"
              className="rounded-md bg-primary/10 px-1.5 text-[11px] font-semibold text-primary"
            >
              {selectedLabel ?? `${selectedCount} selected`}
            </Badge>
          ) : null}
          <ChevronDown
            className="size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {mode === "multiple" ? (
          options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={selectedSet.has(option.value)}
              disabled={option.disabled}
              closeOnClick={false}
              onCheckedChange={() => handleMultipleToggle(option.value)}
            >
              <span className="flex flex-1 items-center gap-2">
                {option.icon}
                <span className="truncate">{option.label}</span>
              </span>
              {option.count !== undefined ? (
                <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                  {option.count}
                </span>
              ) : null}
            </DropdownMenuCheckboxItem>
          ))
        ) : (
          <DropdownMenuRadioGroup
            value={selectedValues[0] ?? ""}
            onValueChange={handleSingleChange}
          >
            {options.map((option) => (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                <span className="flex flex-1 items-center gap-2">
                  {option.icon}
                  <span className="truncate">{option.label}</span>
                </span>
                {option.count !== undefined ? (
                  <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                    {option.count}
                  </span>
                ) : null}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
        {selectedCount > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onChange([])}
              className="justify-center text-xs font-medium text-muted-foreground"
            >
              {clearLabel}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

