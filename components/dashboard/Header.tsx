"use client";

import { useState, useEffect } from "react";
import {
  Activity,
  Calendar,
  ChevronDown,
  Download,
  Flame,
  Radio,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { QUICK_DATE_PRESETS } from "@/lib/constants";

interface HeaderProps {
  reportDate: string;
  onDateChange: (date: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  refreshing: boolean;
  minDate?: string;
  maxDate?: string;
  lastUpdated?: string;
}

export default function Header({
  reportDate,
  onDateChange,
  onRefresh,
  onExport,
  refreshing,
  minDate,
  maxDate,
  lastUpdated,
}: HeaderProps) {
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-xl transition-colors">
      <div className="mx-auto max-w-[1536px] px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          
          {/* Brand Identity & Live Status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary via-indigo-600 to-cyan-500 shadow-glowIndigo">
                <Flame className="h-6 w-6 text-white" strokeWidth={2.4} />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background"></span>
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-foreground">
                    Apex<span className="bg-gradient-to-r from-primary-light to-cyan bg-clip-text text-transparent">Pulse</span>
                  </h1>
                  <span className="hidden rounded-md border border-cyan/30 bg-cyan/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan sm:inline-block">
                    v2.4 Live
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span>Executive Revenue Intelligence</span>
                  <span className="text-border-light">•</span>
                  <span className="flex items-center gap-1 text-emerald-400 font-medium">
                    <Radio className="h-3 w-3 animate-pulse" />
                    Supabase PostgREST
                  </span>
                </div>
              </div>
            </div>

            {/* Live Clock / Sync status */}
            <div className="hidden items-center gap-2 rounded-xl border border-border bg-surface/60 px-3 py-1.5 text-xs text-muted md:flex">
              <Activity className="h-3.5 w-3.5 text-cyan" />
              <span>Synced: <span className="font-mono text-foreground font-medium">{lastUpdated || currentTime}</span></span>
            </div>
          </div>

          {/* Date Controls & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            
            {/* Quick Date Presets */}
            <div className="hidden items-center gap-1 rounded-xl border border-border/80 bg-surface/80 p-1 xl:flex">
              {QUICK_DATE_PRESETS.map((preset) => {
                const isActive = reportDate === preset.date;
                return (
                  <button
                    key={preset.date}
                    onClick={() => onDateChange(preset.date)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
                      isActive
                        ? "bg-primary text-white shadow-sm"
                        : "text-muted hover:bg-white/5 hover:text-foreground"
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Date Input */}
            <div className="relative flex items-center">
              <input
                type="date"
                value={reportDate}
                min={minDate}
                max={maxDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="h-10 rounded-xl border border-border bg-surface/90 px-3.5 text-xs font-medium text-foreground outline-none transition-all hover:border-border-light focus:border-primary focus:ring-2 focus:ring-primary/20"
                title="Select Report Date"
              />
            </div>

            {/* Sync / Refresh Button */}
            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface/90 px-3.5 text-xs font-medium text-foreground transition-all hover:border-primary/50 hover:bg-primary/10 hover:text-primary-light disabled:cursor-not-allowed disabled:opacity-50"
              title="Refresh Live Data"
            >
              <RotateCw
                className={cn("h-4 w-4 text-cyan", refreshing && "animate-spin text-primary-light")}
                strokeWidth={2.2}
              />
              <span className="hidden sm:inline">Sync Data</span>
            </button>

            {/* Export CSV Button */}
            <button
              onClick={onExport}
              className="flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-indigo-600 px-4 text-xs font-medium text-white shadow-glowIndigo transition-all hover:from-primary-hover hover:to-indigo-700 hover:shadow-lg active:scale-95"
              title="Download Leaderboard as CSV"
            >
              <Download className="h-4 w-4" strokeWidth={2.2} />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            {/* Executive Profile Avatar */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-border/80">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 text-xs font-bold text-white shadow-inner ring-1 ring-white/20">
                EX
              </div>
              <div className="hidden text-left xl:block">
                <div className="text-xs font-semibold text-foreground leading-tight">Executive Admin</div>
                <div className="text-[10px] text-muted leading-tight">HQ Operations</div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </header>
  );
}
