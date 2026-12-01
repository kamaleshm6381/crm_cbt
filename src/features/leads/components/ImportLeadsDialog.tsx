"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { LeadRecord } from "../types/lead.types";
import { parseLeadsCsv } from "../utils/lead-csv";

const SAMPLE_CSV = `Business Name,Business Category,Contact Person,Phone Number,District,Town,Area,Lead Source,Required Service,Priority
Mysore Silk House,Retail & Textiles,Arjun Urs,+91 98455 77112,Mysuru,Mysuru,Devaraja Mohalla,Google Maps,Store POS & Lead CRM,High
Dakshin Agro Foods,Food Processing,Meera Shetty,+91 98440 22991,Dakshina Kannada,Mangaluru,Hampankatta,Website,Distributor Follow-up CRM,Medium`;

export interface ImportLeadsDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly existingLeads: readonly LeadRecord[];
  readonly onImport: (
    rows: ReadonlyArray<
      Omit<
        LeadRecord,
        "id" | "createdAt" | "updatedAt" | "lastActivityAt" | "status"
      >
    >,
  ) => void;
}

export function ImportLeadsDialog({
  open,
  onOpenChange,
  existingLeads,
  onImport,
}: ImportLeadsDialogProps) {
  const [csvText, setCsvText] = useState("");

  const parsedRows = useMemo(
    () => parseLeadsCsv(csvText, existingLeads),
    [csvText, existingLeads],
  );

  const validRows = parsedRows.filter((row) => row.valid && row.data);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    setCsvText(text);
  };

  const handleConfirmImport = () => {
    const payload = validRows
      .map((row) => row.data)
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
    onImport(payload);
    setCsvText("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import Leads from CSV</DialogTitle>
          <DialogDescription className="sr-only">
            Upload or paste CSV rows with Business Name, Contact Person, and
            Phone Number columns. Rows are validated locally with duplicate
            checks.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground shadow-xs hover:bg-surface-subtle">
              <Upload className="size-3.5" aria-hidden="true" />
              <span>Choose CSV file</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => void handleFileUpload(event)}
                className="sr-only"
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="gap-1.5 text-xs text-primary"
            >
              <FileSpreadsheet className="size-3.5" aria-hidden="true" />
              <span>Load Sample Indian CSV</span>
            </Button>
          </div>

          <Textarea
            value={csvText}
            onChange={(event) => setCsvText(event.target.value)}
            rows={5}
            placeholder="Paste CSV text here (header row + data rows)..."
            className="bg-surface font-mono text-xs shadow-xs"
          />

          {parsedRows.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">
                  Validation Preview ({parsedRows.length} rows)
                </span>
                <span className="text-muted-foreground">
                  {validRows.length} ready to import
                </span>
              </div>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-subtle text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Row</th>
                      <th className="px-3 py-2 font-medium">Business</th>
                      <th className="px-3 py-2 font-medium">Phone</th>
                      <th className="px-3 py-2 font-medium">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {parsedRows.map((row) => (
                      <tr key={row.rowNumber}>
                        <td className="px-3 py-2 text-muted-foreground tabular-nums">
                          #{row.rowNumber}
                        </td>
                        <td className="px-3 py-2 font-medium text-foreground">
                          {row.businessName}
                        </td>
                        <td className="px-3 py-2 tabular-nums">{row.phone}</td>
                        <td className="px-3 py-2">
                          {!row.valid ? (
                            <StatusBadge tone="danger" size="sm">
                              {row.error}
                            </StatusBadge>
                          ) : row.duplicateWarning ? (
                            <StatusBadge tone="warning" size="sm">
                              {row.duplicateWarning}
                            </StatusBadge>
                          ) : (
                            <StatusBadge tone="success" size="sm">
                              Valid
                            </StatusBadge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={validRows.length === 0}
            onClick={handleConfirmImport}
          >
            Import {validRows.length > 0 ? `${validRows.length} Leads` : "Leads"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

