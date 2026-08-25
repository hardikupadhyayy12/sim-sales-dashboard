"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  Gauge,
  History,
  Layers,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import type { SalesData } from "@/types/dashboard";
import { getSalesData } from "@/lib/actions";
import {
  aov,
  contribution,
  exportToCsv,
  formatCurrency,
  formatCurrencyCompact,
  formatDayLabel,
  formatFullDate,
  formatNumber,
  monthName,
  pctChange,
  trimName,
} from "@/lib/utils";
import {
  DEFAULT_REPORT_DATE,
  MIN_REPORT_DATE,
  MAX_REPORT_DATE,
} from "@/lib/constants";
import Header from "./Header";
import KpiCard from "./KpiCard";
import Leaderboard from "./Leaderboard";
import DailyChart from "./DailyChart";
import MonthlyChart from "./MonthlyChart";
import InsightCard from "./InsightCard";

interface DashboardClientProps {
  initialData: SalesData | null;
  initialError?: string;
}

export default function DashboardClient({
  initialData,
  initialError,
}: DashboardClientProps) {
  const [data, setData] = useState<SalesData | null>(initialData);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [reportDate, setReportDate] = useState(DEFAULT_REPORT_DATE);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>(
    new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Month name driven by reportDate
  const currentMonthNum = Number(reportDate.split("-")[1]);
  const mtdLabel = `${monthName(currentMonthNum).toUpperCase()} MTD VELOCITY`;

  // Sorted leaderboard by MTD revenue
  const sortedLeaderboard = useMemo(
    () =>
      data
        ? [...data.leaderboard_metrics].sort(
            (a, b) => b.mtd_revenue - a.mtd_revenue
          )
        : [],
    [data]
  );

  const totalMtdRevenue = useMemo(
    () =>
      data
        ? data.leaderboard_metrics.reduce((sum, r) => sum + r.mtd_revenue, 0)
        : 0,
    [data]
  );

  const totalMtdSales = useMemo(
    () =>
      data
        ? data.leaderboard_metrics.reduce((sum, r) => sum + r.mtd_sales, 0)
        : 0,
    [data]
  );

  // Executive derived insights
  const insights = useMemo(() => {
    if (!data) return null;
    const k = data.kpi_cards;
    const avgOrderValue = aov(k.MTD_REVENUE, k.mtd_sales);
    
    const sortedByRev = [...data.daily_metrics].sort(
      (a, b) => b.total_revenue - a.total_revenue
    );
    const best = sortedByRev[0];
    const worst = sortedByRev[sortedByRev.length - 1];

    const first = data.monthly_metrics[0];
    const last = data.monthly_metrics[data.monthly_metrics.length - 1];
    const growth =
      first && last ? pctChange(last.no_of_sales, first.no_of_sales) : null;

    const mtdVsPmsd = pctChange(k.MTD_REVENUE, k.PMSD_REVENUE);

    return { avgOrderValue, best, worst, growth, mtdVsPmsd };
  }, [data]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  async function refresh(date = reportDate) {
    setRefreshing(true);
    try {
      const result = await getSalesData(date);
      if (!result.ok) throw new Error(result.error);
      setData(result.data);
      setError(null);
      setLastUpdated(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      showToast(`Data successfully synchronized for ${formatDayLabel(date)}`);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Failed to load live data");
    } finally {
      setRefreshing(false);
    }
  }

  function handleDateChange(date: string) {
    setReportDate(date);
    refresh(date);
  }

  function handleExportCsv() {
    if (!data || sortedLeaderboard.length === 0) {
      showToast("No data available to export");
      return;
    }

    const exportRows = sortedLeaderboard.map((row, index) => ({
      Rank: index + 1,
      Representative: trimName(row.sales_representative),
      "Today Orders": row.today_sales ?? 0,
      "Today Revenue (INR)": row.today_revenue ?? 0,
      "MTD Orders": row.mtd_sales,
      "MTD Revenue (INR)": row.mtd_revenue,
      "AOV (INR)": Number(aov(row.mtd_revenue, row.mtd_sales).toFixed(2)),
      "Contribution %": Number(
        contribution(row.mtd_revenue, totalMtdRevenue).toFixed(2)
      ),
    }));

    exportToCsv(exportRows, `apex-pulse-sales-${reportDate}.csv`);
    showToast(`Exported leaderboard (${exportRows.length} reps) as CSV`);
  }

  return (
    <div className="min-h-screen bg-background text-foreground bg-grid-pattern pb-16">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl border border-cyan/40 bg-surface/95 px-4 py-3 text-xs font-semibold text-foreground shadow-2xl backdrop-blur-xl ring-1 ring-white/10 animate-fade-up">
          <CheckCircle2 className="h-4 w-4 text-cyan" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <Header
        reportDate={reportDate}
        onDateChange={handleDateChange}
        onRefresh={() => refresh()}
        onExport={handleExportCsv}
        refreshing={refreshing}
        minDate={MIN_REPORT_DATE}
        maxDate={MAX_REPORT_DATE}
        lastUpdated={lastUpdated}
      />

      <main className="mx-auto max-w-[1536px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        
        {/* Error State Banner */}
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-bento border border-rose-500/40 bg-rose-950/20 p-5 text-sm text-rose-300 shadow-bento backdrop-blur-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" strokeWidth={2.2} />
              <div>
                <p className="font-bold text-rose-200">Failed to communicate with Supabase RPC</p>
                <p className="mt-1 text-xs text-rose-300/80 leading-relaxed">
                  {error}. Verify your connection or endpoint credentials and click retry.
                </p>
              </div>
            </div>
            <button
              onClick={() => refresh()}
              className="rounded-xl border border-rose-400/30 bg-rose-500/20 px-3.5 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
            >
              Retry Sync
            </button>
          </div>
        )}

        {data && insights ? (
          <>
            {/* Executive Overview Banner */}
            <div className="relative overflow-hidden rounded-bento border border-border/80 bg-gradient-to-r from-card via-surface to-card p-5 sm:p-6 shadow-bento">
              <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
              
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Active Analytics Window
                    </span>
                  </div>
                  <h2 className="mt-1 text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                    Performance for {formatFullDate(reportDate)}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Month-to-Date Net Revenue: <span className="font-bold text-foreground">{formatCurrency(data.kpi_cards.MTD_REVENUE)}</span> across <span className="font-bold text-foreground">{formatNumber(data.kpi_cards.mtd_sales)} orders</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="rounded-xl border border-border bg-surface/80 px-4 py-2 text-center">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted">MTD Avg Order</span>
                    <p className="text-sm font-extrabold text-cyan tabular-nums">
                      {formatCurrency(insights.avgOrderValue)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-surface/80 px-4 py-2 text-center">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted">Pacing vs LM</span>
                    <p className="text-sm font-extrabold text-emerald-400 tabular-nums">
                      {insights.mtdVsPmsd.direction === "up" ? "+" : ""}{insights.mtdVsPmsd.value}%
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Bento KPI Cards */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              
              {/* Card 1: Today Performance */}
              <KpiCard
                title="Today Performance"
                icon={Zap}
                orders={data.kpi_cards.TODAY_SALES}
                revenue={data.kpi_cards.TODAY_REVENUE}
                variant="cyan"
                highlight={true}
                benchmarkLabel="Real-time daily run"
                trendLabel="today so far"
              />

              {/* Card 2: Month to Date */}
              <KpiCard
                title={mtdLabel}
                icon={CalendarDays}
                orders={data.kpi_cards.mtd_sales}
                revenue={data.kpi_cards.MTD_REVENUE}
                variant="emerald"
                highlight={true}
                benchmarkLabel="Cumulative current month"
                trend={insights.mtdVsPmsd}
                trendLabel="vs same day LM"
              />

              {/* Card 3: Previous Month Same Day */}
              <KpiCard
                title="Prev Month (Same Day)"
                icon={CalendarClock}
                orders={data.kpi_cards.PMSD_SALES}
                revenue={data.kpi_cards.PMSD_REVENUE}
                variant="amber"
                benchmarkLabel="Pacing checkpoint"
                trendLabel="through this date"
              />

              {/* Card 4: Previous Month Full */}
              <KpiCard
                title="Prior Full Month"
                icon={History}
                orders={data.kpi_cards.PM_SALES ?? 0}
                revenue={data.kpi_cards.PM_REVENUE ?? 0}
                variant="violet"
                benchmarkLabel="Full cycle baseline"
                trendLabel="30-day aggregate"
              />
            </section>

            {/* Rep Leaderboard Section & Podium */}
            <section>
              <Leaderboard
                rows={sortedLeaderboard}
                totalMtdRevenue={totalMtdRevenue}
              />
            </section>

            {/* Analytics Charts Grid */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <DailyChart data={data.daily_metrics} />
              <MonthlyChart data={data.monthly_metrics} />
            </section>

            {/* Executive Derived Insights Bento Section */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold tracking-tight text-foreground">
                    Executive Strategic Insights
                  </h3>
                  <p className="text-xs text-muted">
                    Automated telemetry insights derived from order patterns and historical deltas
                  </p>
                </div>
                <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted">
                  4 Active Signals
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                
                <InsightCard
                  icon={DollarSign}
                  label="Average Basket (AOV)"
                  metric={formatCurrency(insights.avgOrderValue)}
                  subtitle="Average ticket across MTD sales"
                  accent="primary"
                />

                <InsightCard
                  icon={TrendingUp}
                  label="Peak Revenue Day"
                  metric={insights.best ? formatCurrency(insights.best.total_revenue) : "—"}
                  subtitle={
                    insights.best
                      ? `${formatDayLabel(insights.best.order_date)} (${insights.best.no_of_sales} orders)`
                      : "No recorded days"
                  }
                  trend="up"
                  accent="cyan"
                />

                <InsightCard
                  icon={TrendingDown}
                  label="Lowest Revenue Day"
                  metric={
                    insights.worst ? formatCurrency(insights.worst.total_revenue) : "—"
                  }
                  subtitle={
                    insights.worst
                      ? `${formatDayLabel(insights.worst.order_date)} (${insights.worst.no_of_sales} orders)`
                      : "No recorded days"
                  }
                  trend="down"
                  accent="amber"
                />

                <InsightCard
                  icon={insights.growth?.direction === "down" ? Gauge : Activity}
                  label="Cycle Trajectory"
                  metric={insights.growth ? `${insights.growth.direction === "up" ? "+" : ""}${insights.growth.value}%` : "—"}
                  subtitle="First tracked month vs latest"
                  trend={insights.growth?.direction === "down" ? "down" : "up"}
                  accent={insights.growth?.direction === "down" ? "danger" : "emerald"}
                />

              </div>
            </section>

            {/* Dashboard Footer */}
            <footer className="mt-8 border-t border-border/80 pt-6 text-center text-xs text-muted flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
                <span>Apex Pulse Platform · Live RPC Connection</span>
              </div>
              <p>
                Telemetric report for <span className="font-semibold text-foreground">{formatDayLabel(reportDate)}, {reportDate.split("-")[0]}</span>
              </p>
              <div className="text-muted-dark font-mono text-[11px]">
                API: Supabase RPC / get_sale_dashboard
              </div>
            </footer>
          </>
        ) : (
          !error && (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/30 text-primary-light animate-bounce">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-foreground">
                Connecting to Live Database…
              </h3>
              <p className="mt-1 text-xs text-muted">
                Executing RPC query for {formatDayLabel(reportDate)}
              </p>
            </div>
          )
        )}
      </main>
    </div>
  );
}
