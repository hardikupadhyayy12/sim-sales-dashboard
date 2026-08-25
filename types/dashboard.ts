export interface DailyMetric {
  order_date: string;
  no_of_sales: number;
  total_revenue: number;
}

export interface MonthlyMetric {
  year: number;
  month: number;
  no_of_sales: number;
}

export interface KpiCards {
  TODAY_SALES: number;
  TODAY_REVENUE: number;
  mtd_sales: number;
  MTD_REVENUE: number;
  PMSD_SALES: number;
  PMSD_REVENUE: number;
  PM_SALES: number | null;
  PM_REVENUE: number | null;
}

export interface LeaderboardRow {
  sales_representative: string;
  today_sales: number | null;
  today_revenue: number | null;
  mtd_sales: number;
  mtd_revenue: number;
}

export interface SalesData {
  daily_metrics: DailyMetric[];
  monthly_metrics: MonthlyMetric[];
  kpi_cards: KpiCards;
  leaderboard_metrics: LeaderboardRow[];
}
