"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarRange, Sparkles } from "lucide-react";
import type { MonthlyMetric } from "@/types/dashboard";
import { formatNumber, monthName, pctChange } from "@/lib/utils";

interface MonthlyChartProps {
  data: MonthlyMetric[];
}

interface TooltipProps {
  active?: boolean;
  payload?: { payload: MonthlyMetric & { label: string; prevMonthSales?: number } }[];
}

function CustomMonthlyTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const trend = p.prevMonthSales ? pctChange(p.no_of_sales, p.prevMonthSales) : null;

  return (
    <div className="rounded-xl border border-border-light/80 bg-surface/95 p-3.5 shadow-2xl backdrop-blur-xl ring-1 ring-white/10 min-w-[180px]">
      <div className="flex items-center justify-between border-b border-border/80 pb-2 mb-2">
        <span className="text-xs font-bold text-foreground">
          {p.label} {p.year}
        </span>
        <span className="text-[10px] text-muted">Monthly Cycle</span>
      </div>
      
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            Total Orders
          </span>
          <span className="font-bold text-foreground tabular-nums">
            {formatNumber(p.no_of_sales)}
          </span>
        </div>

        {trend && (
          <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-1.5 text-[11px]">
            <span className="text-muted">MoM Velocity</span>
            <span
              className={`font-semibold tabular-nums ${
                trend.direction === "up"
                  ? "text-emerald-400"
                  : trend.direction === "down"
                  ? "text-rose-400"
                  : "text-muted"
              }`}
            >
              {trend.direction === "up" ? "+" : ""}{trend.value}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MonthlyChart({ data }: MonthlyChartProps) {
  const chartData = data.map((d, index) => ({
    ...d,
    label: monthName(d.month),
    prevMonthSales: index > 0 ? data[index - 1].no_of_sales : undefined,
  }));

  const totalYtdOrders = data.reduce((sum, d) => sum + d.no_of_sales, 0);
  const latestMonth = data[data.length - 1];

  return (
    <div className="flex h-full flex-col rounded-bento border border-border/90 bg-card/90 backdrop-blur-xl p-6 shadow-bento transition-all hover:border-border-light">
      
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet/10 border border-violet/30 text-violet-400">
              <CalendarRange className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold tracking-tight text-foreground">
              Monthly Volume & Velocity
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Multi-month historical momentum
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet/30 bg-violet/10 px-3 py-1 text-xs font-semibold text-violet-300">
            <Sparkles className="h-3 w-3" />
            {data.length} Months Tracked
          </span>
        </div>
      </div>

      {/* Summary Micro-Badges */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-2">
        <div className="rounded-xl border border-border/80 bg-surface/50 p-2.5">
          <span className="text-[10px] uppercase tracking-wider text-muted font-medium">
            YTD Cumulative Volume
          </span>
          <p className="text-xs font-bold text-foreground tabular-nums sm:text-sm">
            {formatNumber(totalYtdOrders)} Orders
          </p>
        </div>
        <div className="rounded-xl border border-border/80 bg-surface/50 p-2.5">
          <span className="text-[10px] uppercase tracking-wider text-muted font-medium">
            Active Month Volume
          </span>
          <p className="text-xs font-bold text-violet-400 tabular-nums sm:text-sm">
            {latestMonth ? `${monthName(latestMonth.month)} (${formatNumber(latestMonth.no_of_sales)})` : "—"}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="mt-4 h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="violetGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.4} />
                <stop offset="90%" stopColor="#8B5CF6" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#1E2A44"
            />
            
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#94A3B8", fontSize: 11 }}
            />
            
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#A78BFA", fontSize: 11 }}
              tickFormatter={(v) => formatNumber(v)}
              width={42}
            />

            <Tooltip content={<CustomMonthlyTooltip />} cursor={{ stroke: "#2A3A5E" }} />

            <Area
              type="monotone"
              dataKey="no_of_sales"
              stroke="#8B5CF6"
              strokeWidth={2.5}
              fill="url(#violetGradient)"
              dot={{ r: 4, fill: "#8B5CF6", stroke: "#080C14", strokeWidth: 2 }}
              activeDot={{
                r: 6,
                fill: "#A78BFA",
                stroke: "#080C14",
                strokeWidth: 2,
              }}
              animationDuration={1000}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
