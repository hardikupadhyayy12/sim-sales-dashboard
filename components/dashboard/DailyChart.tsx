"use client";

import { useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, BarChart2, Layers, TrendingUp } from "lucide-react";
import type { DailyMetric } from "@/types/dashboard";
import {
  cn,
  formatCurrency,
  formatCurrencyCompact,
  formatDayLabel,
  formatNumber,
} from "@/lib/utils";

interface DailyChartProps {
  data: DailyMetric[];
}

type ChartMode = "revenue" | "orders" | "combined";

interface TooltipProps {
  active?: boolean;
  payload?: { payload: DailyMetric & { day: number } }[];
}

function CustomDailyTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const aov = p.no_of_sales > 0 ? p.total_revenue / p.no_of_sales : 0;

  return (
    <div className="rounded-xl border border-border-light/80 bg-surface/95 p-3.5 shadow-2xl backdrop-blur-xl ring-1 ring-white/10 min-w-[190px]">
      <div className="flex items-center justify-between border-b border-border/80 pb-2 mb-2">
        <span className="text-xs font-bold text-foreground">
          {formatDayLabel(p.order_date)}
        </span>
        <span className="text-[10px] font-mono text-muted">
          Day {p.day}
        </span>
      </div>
      
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="h-2 w-2 rounded-full bg-cyan" />
            Revenue
          </span>
          <span className="font-bold text-foreground tabular-nums">
            {formatCurrency(p.total_revenue)}
          </span>
        </div>
        
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Orders
          </span>
          <span className="font-bold text-foreground tabular-nums">
            {formatNumber(p.no_of_sales)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-1.5 text-[11px]">
          <span className="text-muted">Avg / Order</span>
          <span className="font-semibold text-primary-light tabular-nums">
            {formatCurrency(aov)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function DailyChart({ data }: DailyChartProps) {
  const [mode, setMode] = useState<ChartMode>("revenue");

  const chartData = data.map((d) => ({
    ...d,
    day: Number(d.order_date.split("-")[2]),
  }));

  // Calculations for summary chips
  const totalRev = data.reduce((sum, d) => sum + d.total_revenue, 0);
  const avgDailyRev = data.length > 0 ? totalRev / data.length : 0;
  const bestDay = [...data].sort((a, b) => b.total_revenue - a.total_revenue)[0];

  return (
    <div className="flex h-full flex-col rounded-bento border border-border/90 bg-card/90 backdrop-blur-xl p-6 shadow-bento transition-all hover:border-border-light">
      
      {/* Chart Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan/10 border border-cyan/30 text-cyan">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold tracking-tight text-foreground">
              Daily Revenue & Order Flow
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Day-by-day telemetry for active month
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-surface/80 p-1">
          <button
            onClick={() => setMode("revenue")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
              mode === "revenue"
                ? "bg-cyan text-slate-950 font-bold shadow-sm"
                : "text-muted hover:text-foreground hover:bg-white/5"
            )}
          >
            <Activity className="h-3 w-3" />
            <span>Revenue</span>
          </button>
          <button
            onClick={() => setMode("orders")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
              mode === "orders"
                ? "bg-emerald-400 text-slate-950 font-bold shadow-sm"
                : "text-muted hover:text-foreground hover:bg-white/5"
            )}
          >
            <BarChart2 className="h-3 w-3" />
            <span>Orders</span>
          </button>
          <button
            onClick={() => setMode("combined")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
              mode === "combined"
                ? "bg-primary text-white font-bold shadow-sm"
                : "text-muted hover:text-foreground hover:bg-white/5"
            )}
          >
            <Layers className="h-3 w-3" />
            <span>Dual Axis</span>
          </button>
        </div>
      </div>

      {/* Summary Micro-Badges */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-border/80 bg-surface/50 p-2.5">
          <span className="text-[10px] uppercase tracking-wider text-muted font-medium">
            Daily Average
          </span>
          <p className="text-xs font-bold text-foreground tabular-nums sm:text-sm">
            {formatCurrency(avgDailyRev)}
          </p>
        </div>
        <div className="rounded-xl border border-border/80 bg-surface/50 p-2.5">
          <span className="text-[10px] uppercase tracking-wider text-muted font-medium">
            Peak Day
          </span>
          <p className="text-xs font-bold text-cyan tabular-nums sm:text-sm">
            {bestDay ? `${formatDayLabel(bestDay.order_date)} (${formatCurrencyCompact(bestDay.total_revenue)})` : "—"}
          </p>
        </div>
        <div className="hidden rounded-xl border border-border/80 bg-surface/50 p-2.5 sm:block">
          <span className="text-[10px] uppercase tracking-wider text-muted font-medium">
            Active Data Points
          </span>
          <p className="text-xs font-bold text-emerald-400 tabular-nums sm:text-sm">
            {data.length} Days Recorded
          </p>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="mt-4 h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
          >
            <defs>
              <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06B6D4" stopOpacity={0.35} />
                <stop offset="90%" stopColor="#06B6D4" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="emeraldGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                <stop offset="90%" stopColor="#10B981" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818CF8" stopOpacity={0.8} />
                <stop offset="100%" stopColor="#6366F1" stopOpacity={0.2} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#1E2A44"
            />
            
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#94A3B8", fontSize: 11 }}
              tickFormatter={(v) => `D${v}`}
              interval="preserveStartEnd"
            />

            {/* Left Y Axis (Revenue) */}
            {(mode === "revenue" || mode === "combined") && (
              <YAxis
                yAxisId="left"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#06B6D4", fontSize: 11 }}
                tickFormatter={(v) => formatCurrencyCompact(v)}
                width={52}
              />
            )}

            {/* Right Y Axis (Orders) */}
            {(mode === "orders" || mode === "combined") && (
              <YAxis
                yAxisId={mode === "combined" ? "right" : "left"}
                orientation={mode === "combined" ? "right" : "left"}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#10B981", fontSize: 11 }}
                tickFormatter={(v) => formatNumber(v)}
                width={40}
              />
            )}

            <Tooltip content={<CustomDailyTooltip />} cursor={{ stroke: "#2A3A5E" }} />

            {/* Mode: Revenue */}
            {mode === "revenue" && (
              <>
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="total_revenue"
                  stroke="none"
                  fill="url(#cyanGradient)"
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="total_revenue"
                  stroke="#06B6D4"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{
                    r: 6,
                    fill: "#06B6D4",
                    stroke: "#080C14",
                    strokeWidth: 2,
                  }}
                  animationDuration={1000}
                />
              </>
            )}

            {/* Mode: Orders */}
            {mode === "orders" && (
              <>
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="no_of_sales"
                  stroke="none"
                  fill="url(#emeraldGradient)"
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="no_of_sales"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#10B981", stroke: "#080C14", strokeWidth: 1.5 }}
                  activeDot={{
                    r: 6,
                    fill: "#10B981",
                    stroke: "#080C14",
                    strokeWidth: 2,
                  }}
                  animationDuration={1000}
                />
              </>
            )}

            {/* Mode: Combined Dual Axis */}
            {mode === "combined" && (
              <>
                <Bar
                  yAxisId="right"
                  dataKey="no_of_sales"
                  fill="url(#barGradient)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="total_revenue"
                  stroke="#06B6D4"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: "#06B6D4",
                    stroke: "#080C14",
                    strokeWidth: 2,
                  }}
                  animationDuration={1000}
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
