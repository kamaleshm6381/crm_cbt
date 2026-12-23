"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";
import { ContentCard } from "@/components/layout/content-card";
import type {
  ClientBillRecord,
  ClientPaymentRecord,
} from "../types/client.types";
import { formatInrAmount } from "../utils/client.utils";

function CurrencyChartTooltip({
  active,
  payload,
  label,
}: Partial<TooltipContentProps<ValueType, NameType>>) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="min-w-44 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-elevated">
      {label ? (
        <p className="mb-1.5 font-semibold text-foreground">{String(label)}</p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${String(entry.dataKey ?? idx)}-${idx}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{
                  backgroundColor:
                    entry.color ?? "var(--color-chart-1, #2563eb)",
                }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-foreground tabular-nums">
              {formatInrAmount(Number(entry.value) || 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface ClientPaymentChartsProps {
  readonly bills: readonly ClientBillRecord[];
  readonly payments: readonly ClientPaymentRecord[];
}

export function ClientPaymentCharts({
  bills,
  payments,
}: ClientPaymentChartsProps) {
  const activeBills = useMemo(
    () => bills.filter((b) => !b.isPreservedHistorical),
    [bills],
  );

  const monthlySeries = useMemo(() => {
    const map = new Map<
      string,
      { month: string; collected: number; outstanding: number }
    >();

    for (const pay of payments) {
      const monthKey = pay.paymentDate.slice(0, 7);
      const curr = map.get(monthKey) ?? {
        month: monthKey,
        collected: 0,
        outstanding: 0,
      };
      curr.collected += pay.paidAmountInr;
      map.set(monthKey, curr);
    }

    for (const bill of activeBills) {
      const monthKey = bill.dueDate.slice(0, 7);
      const curr = map.get(monthKey) ?? {
        month: monthKey,
        collected: 0,
        outstanding: 0,
      };
      curr.outstanding += bill.balanceInr;
      map.set(monthKey, curr);
    }

    return [...map.values()]
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [activeBills, payments]);

  const statusBreakdown = useMemo(() => {
    const collected = activeBills.reduce((s, b) => s + b.paidAmountInr, 0);
    const pending = activeBills
      .filter((b) => b.status === "PENDING" || b.status === "PARTIAL")
      .reduce((s, b) => s + b.balanceInr, 0);
    const overdue = activeBills
      .filter((b) => b.status === "OVERDUE")
      .reduce((s, b) => s + b.balanceInr, 0);

    return [
      { name: "Collected", value: collected, fill: "var(--color-chart-2)" },
      {
        name: "Pending / Partial",
        value: pending,
        fill: "var(--color-chart-3)",
      },
      { name: "Overdue", value: overdue, fill: "var(--color-chart-5)" },
    ].filter((item) => item.value > 0);
  }, [activeBills]);

  const totalPortfolio = statusBreakdown.reduce((s, x) => s + x.value, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <ContentCard
        title="Collection vs Outstanding Trend"
        className="lg:col-span-2"
      >
        <div className="h-60 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={monthlySeries}
              margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border)"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip content={(props) => <CurrencyChartTooltip {...props} />} />
              <Bar
                dataKey="collected"
                name="Collected"
                fill="var(--color-chart-2)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="outstanding"
                name="Outstanding Balance"
                fill="var(--color-chart-3)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ContentCard>

      <ContentCard title="Outstanding Balance Split">
        <div className="flex flex-col gap-3">
          <div className="relative h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  content={(props) => <CurrencyChartTooltip {...props} />}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-medium text-muted-foreground uppercase">
                Total Value
              </span>
              <span className="font-heading text-sm font-bold text-foreground tabular-nums">
                {formatInrAmount(totalPortfolio)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-border/70 pt-2.5 text-xs">
            {statusBreakdown.map((entry) => (
              <div
                key={entry.name}
                className="flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: entry.fill }}
                  />
                  {entry.name}
                </span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatInrAmount(entry.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </ContentCard>
    </div>
  );
}
