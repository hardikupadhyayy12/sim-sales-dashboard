"use client";

import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type InsightAccent = "cyan" | "emerald" | "amber" | "violet" | "primary" | "danger";

interface InsightCardProps {
  icon: LucideIcon;
  label: string;
  metric: string;
  subtitle: string;
  trend?: "up" | "down";
  accent?: InsightAccent;
}

const ACCENT_STYLES: Record<
  InsightAccent,
  {
    iconBg: string;
    iconColor: string;
    glow: string;
    border: string;
  }
> = {
  cyan: {
    iconBg: "bg-cyan/15",
    iconColor: "text-cyan",
    glow: "hover:shadow-glowCyan",
    border: "hover:border-cyan/40",
  },
  emerald: {
    iconBg: "bg-emerald/15",
    iconColor: "text-emerald-400",
    glow: "hover:shadow-glowEmerald",
    border: "hover:border-emerald/40",
  },
  amber: {
    iconBg: "bg-amber/15",
    iconColor: "text-amber-400",
    glow: "hover:shadow-glowAmber",
    border: "hover:border-amber/40",
  },
  violet: {
    iconBg: "bg-violet/15",
    iconColor: "text-violet-400",
    glow: "hover:shadow-glowViolet",
    border: "hover:border-violet/40",
  },
  primary: {
    iconBg: "bg-primary/15",
    iconColor: "text-primary-light",
    glow: "hover:shadow-glowIndigo",
    border: "hover:border-primary/40",
  },
  danger: {
    iconBg: "bg-rose/15",
    iconColor: "text-rose-400",
    glow: "hover:shadow-bentoHover",
    border: "hover:border-rose/40",
  },
};

export default function InsightCard({
  icon: Icon,
  label,
  metric,
  subtitle,
  trend,
  accent = "cyan",
}: InsightCardProps) {
  const style = ACCENT_STYLES[accent] || ACCENT_STYLES.cyan;

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-bento border border-border/90 bg-card/90 backdrop-blur-xl p-5 shadow-bento transition-all duration-300",
        style.border,
        style.glow,
        "hover:-translate-y-1"
      )}
    >
      <div className="flex items-center justify-between">
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-xl border border-white/5 transition-transform group-hover:scale-105",
            style.iconBg,
            style.iconColor
          )}
        >
          <Icon className="h-5 w-5" strokeWidth={2.2} />
        </div>

        {trend && (
          <span
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold",
              trend === "up"
                ? "bg-emerald/10 border-emerald/30 text-emerald-400"
                : "bg-rose/10 border-rose/30 text-rose-400"
            )}
          >
            {trend === "up" ? (
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.6} />
            ) : (
              <ArrowDownRight className="h-4 w-4" strokeWidth={2.6} />
            )}
          </span>
        )}
      </div>

      <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">
        {label}
      </p>
      
      <p className="mt-1 text-2xl font-black tracking-tight text-foreground tabular-nums sm:text-3xl">
        {metric}
      </p>
      
      <p className="mt-1.5 text-xs text-muted-dark font-medium">
        {subtitle}
      </p>
    </div>
  );
}
