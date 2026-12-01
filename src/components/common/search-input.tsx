"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

export interface SearchInputProps {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string) => void;
  readonly onDebouncedChange?: (value: string) => void;
  readonly debounceMs?: number;
  readonly placeholder?: string;
  readonly clearable?: boolean;
  readonly disabled?: boolean;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly inputClassName?: string;
}

export function SearchInput({
  value,
  defaultValue = "",
  onValueChange,
  onDebouncedChange,
  debounceMs = 300,
  placeholder = "Search...",
  clearable = true,
  disabled = false,
  ariaLabel,
  className,
  inputClassName,
}: SearchInputProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = isControlled ? value : internalValue;
  const debouncedValue = useDebounce(currentValue, debounceMs);
  const isFirstRender = useRef(true);
  const lastEmittedRef = useRef(currentValue);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (debouncedValue !== lastEmittedRef.current) {
      lastEmittedRef.current = debouncedValue;
      onDebouncedChange?.(debouncedValue);
    }
  }, [debouncedValue, onDebouncedChange]);

  const handleChange = (nextValue: string) => {
    if (!isControlled) {
      setInternalValue(nextValue);
    }
    onValueChange?.(nextValue);
  };

  const handleClear = () => {
    lastEmittedRef.current = "";
    if (!isControlled) {
      setInternalValue("");
    }
    onValueChange?.("");
    onDebouncedChange?.("");
  };

  return (
    <div className={cn("relative flex items-center", className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground"
      />
      <Input
        type="search"
        value={currentValue}
        onChange={(event) => handleChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={ariaLabel ?? placeholder}
        className={cn(
          "h-9 bg-surface pl-8 shadow-xs [&::-webkit-search-cancel-button]:hidden",
          clearable && currentValue ? "pr-8" : "pr-3",
          inputClassName,
        )}
      />
      {clearable && currentValue && !disabled ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-1.5 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </Button>
      ) : null}
    </div>
  );
}

