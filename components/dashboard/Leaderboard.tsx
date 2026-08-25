"use client";

import { useState, useMemo } from "react";
import {
  ArrowDown,
  ArrowUp,
  Award,
  Crown,
  Medal,
  Search,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import type { LeaderboardRow } from "@/types/dashboard";
import {
  aov,
  cn,
  contribution,
  formatCurrency,
  getAvatarGradient,
  initials,
  trimName,
} from "@/lib/utils";

interface LeaderboardProps {
  rows: LeaderboardRow[];
  totalMtdRevenue: number;
}

type SortField = "mtd_revenue" | "mtd_sales" | "today_revenue" | "today_sales" | "aov" | "sales_representative";
type SortOrder = "asc" | "desc";

export default function Leaderboard({ rows, totalMtdRevenue }: LeaderboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("mtd_revenue");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Top 3 Podium Ranks (calculated from original pre-sorted MTD revenue list)
  const top3 = useMemo(() => rows.slice(0, 3), [rows]);

  // Filtered and sorted data
  const filteredAndSortedRows = useMemo(() => {
    let list = rows.filter((r) =>
      trimName(r.sales_representative)
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase())
    );

    list.sort((a, b) => {
      let valA: string | number = 0;
      let valB: string | number = 0;

      if (sortField === "sales_representative") {
        valA = trimName(a.sales_representative).toLowerCase();
        valB = trimName(b.sales_representative).toLowerCase();
        return sortOrder === "asc"
          ? (valA as string).localeCompare(valB as string)
          : (valB as string).localeCompare(valA as string);
      }

      if (sortField === "mtd_revenue") {
        valA = a.mtd_revenue ?? 0;
        valB = b.mtd_revenue ?? 0;
      } else if (sortField === "mtd_sales") {
        valA = a.mtd_sales ?? 0;
        valB = b.mtd_sales ?? 0;
      } else if (sortField === "today_revenue") {
        valA = a.today_revenue ?? 0;
        valB = b.today_revenue ?? 0;
      } else if (sortField === "today_sales") {
        valA = a.today_sales ?? 0;
        valB = b.today_sales ?? 0;
      } else if (sortField === "aov") {
        valA = aov(a.mtd_revenue, a.mtd_sales);
        valB = aov(b.mtd_revenue, b.mtd_sales);
      }

      return sortOrder === "asc" ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
    });

    return list;
  }, [rows, searchQuery, sortField, sortOrder]);

  const maxContribution = Math.max(
    contribution(rows[0]?.mtd_revenue ?? 0, totalMtdRevenue),
    1
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top 3 Podium Spotlight Cards */}
      {top3.length > 0 && !searchQuery && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          
          {/* Rank 2 (Silver) */}
          {top3[1] && (
            <div className="order-2 md:order-1 relative overflow-hidden rounded-bento border border-slate-700/80 bg-gradient-to-b from-card to-surface p-5 shadow-bento transition-all hover:border-slate-500">
              <div className="flex items-center justify-between">
                <span className="flex h-7 items-center gap-1 rounded-full border border-slate-400/40 bg-slate-300/10 px-2.5 py-0.5 text-xs font-bold text-slate-300">
                  <Medal className="h-3.5 w-3.5" />
                  Rank #2 Silver
                </span>
                <span className="text-[10px] font-mono text-muted">
                  {contribution(top3[1].mtd_revenue, totalMtdRevenue).toFixed(1)}% Share
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr text-sm font-bold text-white shadow-md ring-2 ring-slate-400/50", getAvatarGradient(top3[1].sales_representative))}>
                  {initials(top3[1].sales_representative)}
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{trimName(top3[1].sales_representative)}</h3>
                  <p className="text-xs text-muted">MTD {top3[1].mtd_sales} Orders</p>
                </div>
              </div>

              <div className="mt-4 border-t border-border/80 pt-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-muted">MTD Revenue</span>
                  <p className="text-base font-bold text-foreground tabular-nums">{formatCurrency(top3[1].mtd_revenue)}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-muted">Today Rev</span>
                  <p className="text-xs font-semibold text-emerald-400 tabular-nums">
                    {top3[1].today_revenue != null ? formatCurrency(top3[1].today_revenue) : "—"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Rank 1 (Gold Champion) */}
          {top3[0] && (
            <div className="order-1 md:order-2 relative overflow-hidden rounded-bento border border-amber-500/50 bg-gradient-to-b from-card via-card to-amber-950/20 p-5 shadow-glowAmber transition-all hover:border-amber-400">
              <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-amber-500/20 blur-2xl" />
              
              <div className="flex items-center justify-between">
                <span className="flex h-7 items-center gap-1.5 rounded-full border border-amber-400 bg-amber-400/20 px-3 py-0.5 text-xs font-extrabold text-amber-300">
                  <Crown className="h-4 w-4 text-amber-400 animate-bounce" />
                  #1 MVP Champion
                </span>
                <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                  {contribution(top3[0].mtd_revenue, totalMtdRevenue).toFixed(1)}% Share
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <div className={cn("flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr text-base font-extrabold text-white shadow-xl ring-2 ring-amber-400", getAvatarGradient(top3[0].sales_representative))}>
                  {initials(top3[0].sales_representative)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-lg font-extrabold text-foreground">{trimName(top3[0].sales_representative)}</h3>
                    <Trophy className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="text-xs text-muted-light font-medium">MTD {top3[0].mtd_sales} Total Orders</p>
                </div>
              </div>

              <div className="mt-4 border-t border-amber-500/20 pt-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-amber-300/80 font-medium">Top MTD Revenue</span>
                  <p className="text-xl font-black text-amber-300 tabular-nums">{formatCurrency(top3[0].mtd_revenue)}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-muted">Today Revenue</span>
                  <p className="text-sm font-bold text-emerald-400 tabular-nums">
                    {top3[0].today_revenue != null ? formatCurrency(top3[0].today_revenue) : "—"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Rank 3 (Bronze) */}
          {top3[2] && (
            <div className="order-3 relative overflow-hidden rounded-bento border border-amber-700/60 bg-gradient-to-b from-card to-surface p-5 shadow-bento transition-all hover:border-amber-600">
              <div className="flex items-center justify-between">
                <span className="flex h-7 items-center gap-1 rounded-full border border-amber-600/40 bg-amber-600/10 px-2.5 py-0.5 text-xs font-bold text-amber-400">
                  <Award className="h-3.5 w-3.5" />
                  Rank #3 Bronze
                </span>
                <span className="text-[10px] font-mono text-muted">
                  {contribution(top3[2].mtd_revenue, totalMtdRevenue).toFixed(1)}% Share
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr text-sm font-bold text-white shadow-md ring-2 ring-amber-700/50", getAvatarGradient(top3[2].sales_representative))}>
                  {initials(top3[2].sales_representative)}
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{trimName(top3[2].sales_representative)}</h3>
                  <p className="text-xs text-muted">MTD {top3[2].mtd_sales} Orders</p>
                </div>
              </div>

              <div className="mt-4 border-t border-border/80 pt-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-muted">MTD Revenue</span>
                  <p className="text-base font-bold text-foreground tabular-nums">{formatCurrency(top3[2].mtd_revenue)}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-muted">Today Rev</span>
                  <p className="text-xs font-semibold text-emerald-400 tabular-nums">
                    {top3[2].today_revenue != null ? formatCurrency(top3[2].today_revenue) : "—"}
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Main Leaderboard Table Bento Card */}
      <div className="flex flex-col rounded-bento border border-border/90 bg-card/90 backdrop-blur-xl p-6 shadow-bento transition-all">
        
        {/* Table Header & Search Input */}
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/30 text-primary-light">
                <Users className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold tracking-tight text-foreground">
                Sales Representative Matrix
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Live breakdown of rep volume, conversion revenue, and volume share
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="text"
                placeholder="Search representative..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-surface/90 pl-9 pr-3 text-xs text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <span className="hidden whitespace-nowrap rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted sm:inline-block">
              {filteredAndSortedRows.length} Active Reps
            </span>
          </div>
        </div>

        {/* Scrollable Table */}
        <div className="thin-scroll -mx-6 overflow-x-auto px-6">
          <table className="w-full min-w-[760px] border-separate border-spacing-0">
            <thead>
              <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-muted border-b border-border">
                
                <th className="bg-surface/60 px-3.5 py-3 rounded-l-xl">
                  #
                </th>
                
                <th
                  onClick={() => handleSort("sales_representative")}
                  className="bg-surface/60 px-3.5 py-3 cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Representative</span>
                    {sortField === "sales_representative" && (
                      sortOrder === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSort("today_sales")}
                  className="bg-surface/60 px-3.5 py-3 text-right cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>Today Orders</span>
                    {sortField === "today_sales" && (
                      sortOrder === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSort("today_revenue")}
                  className="bg-surface/60 px-3.5 py-3 text-right cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>Today Rev</span>
                    {sortField === "today_revenue" && (
                      sortOrder === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSort("mtd_sales")}
                  className="bg-surface/60 px-3.5 py-3 text-right cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>MTD Orders</span>
                    {sortField === "mtd_sales" && (
                      sortOrder === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSort("mtd_revenue")}
                  className="bg-surface/60 px-3.5 py-3 text-right cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>MTD Revenue</span>
                    {sortField === "mtd_revenue" && (
                      sortOrder === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSort("aov")}
                  className="bg-surface/60 px-3.5 py-3 text-right cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>AOV</span>
                    {sortField === "aov" && (
                      sortOrder === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
                    )}
                  </div>
                </th>

                <th className="bg-surface/60 px-3.5 py-3 rounded-r-xl">
                  Contribution Share
                </th>

              </tr>
            </thead>
            
            <tbody className="divide-y divide-border/60">
              {filteredAndSortedRows.length > 0 ? (
                filteredAndSortedRows.map((row, i) => {
                  const rank = i + 1;
                  const share = contribution(row.mtd_revenue, totalMtdRevenue);
                  const name = trimName(row.sales_representative);
                  const rowAov = aov(row.mtd_revenue, row.mtd_sales);

                  return (
                    <tr
                      key={name + i}
                      className={cn(
                        "group transition-colors hover:bg-surface/80",
                        rank === 1 && "bg-amber-500/[0.03]",
                        rank === 2 && "bg-slate-400/[0.02]",
                        rank === 3 && "bg-amber-700/[0.02]"
                      )}
                    >
                      {/* Rank Badge */}
                      <td className="px-3.5 py-3.5">
                        <span
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black transition-transform group-hover:scale-105",
                            rank === 1
                              ? "bg-amber-400 text-amber-950 shadow-glowAmber"
                              : rank === 2
                              ? "bg-slate-300 text-slate-900"
                              : rank === 3
                              ? "bg-amber-600 text-white"
                              : "bg-surface border border-border text-muted font-medium"
                          )}
                        >
                          {rank}
                        </span>
                      </td>

                      {/* Rep Name & Avatar */}
                      <td className="px-3.5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm ring-1 ring-white/10",
                              getAvatarGradient(name)
                            )}
                          >
                            {initials(name)}
                          </span>
                          <div>
                            <span className="flex items-center gap-1.5 font-semibold text-foreground text-xs sm:text-sm">
                              {name}
                              {rank === 1 && (
                                <Crown className="h-3.5 w-3.5 text-amber-400" />
                              )}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Today Orders */}
                      <td className="px-3.5 py-3.5 text-right tabular-nums text-xs sm:text-sm text-foreground">
                        {row.today_sales != null ? (
                          <span className="font-semibold text-cyan">{row.today_sales}</span>
                        ) : (
                          <span className="text-muted-dark">—</span>
                        )}
                      </td>

                      {/* Today Revenue */}
                      <td className="px-3.5 py-3.5 text-right tabular-nums text-xs sm:text-sm text-foreground">
                        {row.today_revenue != null ? (
                          <span className="font-semibold text-emerald-400">
                            {formatCurrency(row.today_revenue)}
                          </span>
                        ) : (
                          <span className="text-muted-dark">—</span>
                        )}
                      </td>

                      {/* MTD Orders */}
                      <td className="px-3.5 py-3.5 text-right tabular-nums text-xs sm:text-sm font-medium text-foreground">
                        {row.mtd_sales}
                      </td>

                      {/* MTD Revenue */}
                      <td className="px-3.5 py-3.5 text-right tabular-nums text-xs sm:text-sm font-bold text-foreground">
                        {formatCurrency(row.mtd_revenue)}
                      </td>

                      {/* AOV */}
                      <td className="px-3.5 py-3.5 text-right tabular-nums text-xs text-muted">
                        {formatCurrency(rowAov)}
                      </td>

                      {/* Contribution Share Bar */}
                      <td className="px-3.5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-full max-w-[100px] overflow-hidden rounded-full bg-surface">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-primary to-cyan transition-all duration-700"
                              style={{
                                width: `${Math.max((share / maxContribution) * 100, 5)}%`,
                              }}
                            />
                          </div>
                          <span className="w-10 text-right text-xs font-bold tabular-nums text-muted">
                            {share.toFixed(1)}%
                          </span>
                        </div>
                      </td>

                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-muted">
                    No representatives found matching &ldquo;{searchQuery}&rdquo;
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
