"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ConfirmDialogProps {
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly trigger?: ReactElement;
  readonly title: string;
  readonly description?: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly variant?: "default" | "danger";
  readonly icon?: ReactNode;
  readonly isLoading?: boolean;
  readonly autoCloseOnConfirm?: boolean;
  readonly onConfirm: () => void | Promise<void>;
  readonly className?: string;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  icon,
  isLoading: externalLoading = false,
  autoCloseOnConfirm = true,
  onConfirm,
  className,
}: ConfirmDialogProps) {
  const isControlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const resolvedOpen = isControlled ? open : internalOpen;
  const busy = externalLoading || isPending;

  const setOpenState = (nextOpen: boolean) => {
    if (busy && !nextOpen) {
      return;
    }
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const handleConfirm = async () => {
    try {
      setIsPending(true);
      await onConfirm();
      if (autoCloseOnConfirm) {
        if (!isControlled) {
          setInternalOpen(false);
        }
        onOpenChange?.(false);
      }
    } finally {
      setIsPending(false);
    }
  };

  const renderedIcon =
    icon ??
    (variant === "danger" ? (
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-danger/20 bg-danger/10 text-danger">
        <AlertTriangle className="size-4" aria-hidden="true" />
      </div>
    ) : null);

  return (
    <Dialog open={resolvedOpen} onOpenChange={setOpenState}>
      {trigger ? <DialogTrigger render={trigger} /> : null}
      <DialogContent
        showCloseButton={!busy}
        className={cn("sm:max-w-md", className)}
      >
        <DialogHeader className="flex-row items-start gap-3">
          {renderedIcon}
          <div className="space-y-1">
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : null}
          </div>
        </DialogHeader>
        <DialogFooter className="mt-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setOpenState(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "destructive" : "default"}
            disabled={busy}
            onClick={() => void handleConfirm()}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>{confirmLabel}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

