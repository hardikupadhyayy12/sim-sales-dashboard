"use client";

import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { cn, formatCurrency, formatNumber, type TrendResult } from "@/lib/utils";

export type KpiVariant = "cyan" | "emerald" | "amber" | "violet" | "primary";

interface KpiCardProps {
  title: string;
  icon: LucideIcon;
  orders: number;
  revenue: number;
  trend?: TrendResult;
  trendLabel?: string;
  variant?: KpiVariant;
  highlight?: boolean;
  benchmarkLabel?: string;
}

const VARIANT_CONFIGS: Record<
  KpiVariant,
  {
    glow: string;
    iconBg: string;
    iconText: string;
    borderHover: string;
    accentBadge: string;
    progressFill: string;
  }
> = {
  cyan: {
    glow: "shadow-glowCyan",
    iconBg: "bg-cyan/15 border border-cyan/30",
    iconText: "text-cyan",
    borderHover: "hover:border-cyan/50",
    accentBadge: "bg-cyan/10 text-cyan border-cyan/20",
    progressFill: "bg-gradient-to-r from-cyan to-blue-500",
  },
  emerald: {
    glow: "shadow-glowEmerald",
    iconBg: "bg-emerald/15 border border-emerald/30",
    iconText: "text-emerald-400",
    borderHover: "hover:border-emerald/50",
    accentBadge: "bg-emerald/10 text-emerald-400 border-emerald/20",
    progressFill: "bg-gradient-to-r from-emerald to-teal-400",
  },
  amber: {
    glow: "shadow-glowAmber",
    iconBg: "bg-amber/15 border border-amber/30",
    iconText: "text-amber-400",
    borderHover: "hover:border-amber/50",
    accentBadge: "bg-amber/10 text-amber-400 border-amber/20",
    progressFill: "bg-gradient-to-r from-amber to-orange-500",
  },
  violet: {
    glow: "shadow-glowViolet",
    iconBg: "bg-violet/15 border border-violet/30",
    iconText: "text-violet-400",
    borderHover: "hover:border-violet/50",
    accentBadge: "bg-violet/10 text-violet-400 border-violet/20",
    progressFill: "bg-gradient-to-r from-violet to-fuchsia-500",
  },
  primary: {
    glow: "shadow-glowIndigo",
    iconBg: "bg-primary/15 border border-primary/30",
    iconText: "text-primary-light",
    borderHover: "hover:border-primary/50",
    accentBadge: "bg-primary/10 text-primary-light border-primary/20",
    progressFill: "bg-gradient-to-r from-primary to-indigo-400",
  },
};

export default function KpiCard({
  title,
  icon: Icon,
  orders,
  revenue,
  trend,
  trendLabel,
  variant = "cyan",
  highlight = false,
  benchmarkLabel,
}: KpiCardProps) {
  const config = VARIANT_CONFIGS[variant];

  const TrendIcon =
    trend?.direction === "up"
      ? ArrowUpRight
      : trend?.direction === "down"
      ? ArrowDownRight
      : Minus;

  const trendColorClass =
    trend?.direction === "up"
      ? "text-emerald-400 bg-emerald/10 border-emerald/30"
      : trend?.direction === "down"
      ? "text-rose-400 bg-rose/10 border-rose/30"
      : "text-muted bg-white/5 border-white/10";

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-bento border border-border/90 bg-card/90 backdrop-blur-xl p-5 sm:p-6 shadow-bento transition-all duration-300",
        config.borderHover,
        highlight && config.glow
      )}
    >
      {/* Subtle top ambient glow gradient */}
      <div
        className={cn(
          "pointer-events-none absolute -top-16 -right-16 h-36 w-36 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40",
          variant === "cyan" && "bg-cyan",
          variant === "emerald" && "bg-emerald",
          variant === "amber" && "bg-amber",
          variant === "violet" && "bg-violet",
          variant === "primary" && "bg-primary"
        )}
      />

      {/* Card Header: Icon + Trend Badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
              config.iconBg,
              config.iconText
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {title}
            </p>
            {benchmarkLabel && (
              <p className="text-[10px] text-muted-dark font-medium">
                {benchmarkLabel}
              </p>
            )}
          </div>
        </div>

        {trend ? (
          <div
            className={cn(
              "flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-md transition-all",
              trendColorClass
            )}
          >
            <TrendIcon className="h-3.5 w-3.5" strokeWidth={2.6} />
            <span>{trend.value}%</span>
          </div>
        ) : trendLabel ? (
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-muted">
            {trendLabel}
          </span>
        ) : null}
      </div>

      {/* Metric 1: Order Volume */}
      <div className="mt-4 flex items-baseline justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl tabular-nums">
            {formatNumber(orders)}
          </span>
          <span className="text-xs font-medium text-muted uppercase tracking-wide">
            Orders
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="my-3.5 border-t border-border/80" />

      {/* Metric 2: Revenue */}
      <div className="flex items-end justify-between">
        <div>
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Total Revenue
          </span>
          <p className="text-lg font-bold tracking-tight text-foreground sm:text-xl tabular-nums">
            {formatCurrency(revenue)}
          </p>
        </div>

        {trend && trendLabel && (
          <div className="text-right">
            <span className="text-[10px] font-medium text-muted-dark">
              {trendLabel}
            </span>
          </div>
        )}
      </div>

      {/* Micro progress visualizer line */}
      <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-surface">
        <div
          className={cn("h-full w-full rounded-full transition-all duration-700", config.progressFill)}
          style={{ width: "100%" }}
        />
      </div>
    </div>
  );
}
