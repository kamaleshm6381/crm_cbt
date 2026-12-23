import {
  Building2,
  CheckCircle2,
  FileText,
  IndianRupee,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";

export interface ConvertedLeadsKpiGridProps {
  readonly totalConverted: number;
  readonly pendingQuotationCount: number;
  readonly movedToClientsCount: number;
  readonly quotationPortfolioInr: number;
  readonly isLoading?: boolean;
}

export function ConvertedLeadsKpiGrid({
  totalConverted,
  pendingQuotationCount,
  movedToClientsCount,
  quotationPortfolioInr,
  isLoading = false,
}: ConvertedLeadsKpiGridProps) {
  return (
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Converted"
        value={totalConverted.toLocaleString("en-US")}
        icon={<CheckCircle2 className="size-5" />}
        tone="primary"
        isLoading={isLoading}
      />

      <StatCard
        label="Pending Quotation"
        value={pendingQuotationCount.toLocaleString("en-US")}
        icon={<FileText className="size-5" />}
        tone={pendingQuotationCount > 0 ? "warning" : "default"}
        trend={{
          value:
            pendingQuotationCount > 0
              ? "Ready for quotation"
              : "All quoted",
          direction: pendingQuotationCount > 0 ? "up" : "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Moved to Clients"
        value={movedToClientsCount.toLocaleString("en-US")}
        icon={<Building2 className="size-5" />}
        tone="success"
        isLoading={isLoading}
      />

      <StatCard
        label="Quotation Portfolio"
        value={formatInrAmount(quotationPortfolioInr)}
        icon={<IndianRupee className="size-5" />}
        tone="default"
        isLoading={isLoading}
      />
    </ResponsiveGrid>
  );
}
