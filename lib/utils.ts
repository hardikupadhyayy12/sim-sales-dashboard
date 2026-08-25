/** Join class names, dropping falsy values. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/** Trim trailing/leading whitespace from names (API returns e.g. "Talha "). */
export function trimName(name: string): string {
  return (name ?? "").trim();
}

// Locale and currency for the Indian market
export const LOCALE = "en-IN";
export const CURRENCY = "INR";

/** Full currency, e.g. 29006.4 -> "₹29,006". */
export function formatCurrency(n: number | null | undefined): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(n ?? 0);
}

/** Plain number with thousands separators. */
export function formatNumber(n: number | null | undefined): string {
  return new Intl.NumberFormat(LOCALE).format(n ?? 0);
}

/** Compact currency for axis ticks & chips, e.g. 29006 -> "₹29.0K" or "₹1.4L". */
export function formatCurrencyCompact(n: number | null | undefined): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n ?? 0);
}

export interface TrendResult {
  value: number; // absolute percentage, e.g. 12.4
  direction: "up" | "down" | "flat";
  rawDiff?: number;
}

/** Percentage change of current vs previous. */
export function pctChange(current: number, previous: number): TrendResult {
  if (!previous) {
    return { value: 0, direction: current > 0 ? "up" : "flat", rawDiff: current };
  }
  const diff = current - previous;
  const change = (diff / previous) * 100;
  const rounded = Math.round(Math.abs(change) * 10) / 10;
  return {
    value: rounded,
    direction: change > 0.05 ? "up" : change < -0.05 ? "down" : "flat",
    rawDiff: diff,
  };
}

/** Average order value. */
export function aov(revenue: number, sales: number): number {
  if (!sales) return 0;
  return revenue / sales;
}

/** Contribution share as a percentage (0-100). */
export function contribution(revenue: number, totalRevenue: number): number {
  if (!totalRevenue) return 0;
  return (revenue / totalRevenue) * 100;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const FULL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** 1-indexed month number -> short name. */
export function monthName(month: number): string {
  return MONTHS[(month - 1) % 12] ?? String(month);
}

/** 1-indexed month number -> full name. */
export function fullMonthName(month: number): string {
  return FULL_MONTHS[(month - 1) % 12] ?? String(month);
}

/** "2026-05-20" -> "May 20, 2026". */
export function formatFullDate(isoDate: string): string {
  if (!isoDate || !isoDate.includes("-")) return isoDate;
  const [y, m, d] = isoDate.split("-");
  return `${monthName(Number(m))} ${Number(d)}, ${y}`;
}

/** "2026-05-20" -> "May 20". */
export function formatDayLabel(isoDate: string): string {
  if (!isoDate || !isoDate.includes("-")) return isoDate;
  const [, m, d] = isoDate.split("-");
  return `${monthName(Number(m))} ${Number(d)}`;
}

/** Initials from a name, e.g. "Faizan" -> "FA". */
export function initials(name: string): string {
  const parts = trimName(name).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** Generate consistent vibrant gradient colors for avatar badges based on name string */
export function getAvatarGradient(name: string): string {
  const gradients = [
    "from-indigo-500 to-purple-600",
    "from-cyan-500 to-blue-600",
    "from-emerald-500 to-teal-600",
    "from-violet-500 to-fuchsia-600",
    "from-amber-500 to-orange-600",
    "from-rose-500 to-pink-600",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return gradients[Math.abs(hash) % gradients.length];
}

/** Export an array of records to a downloaded CSV file (browser only). */
export function exportToCsv(
  rows: Record<string, string | number | null>[],
  filename: string
): void {
  if (rows.length === 0 || typeof window === "undefined") return;
  const headers = Object.keys(rows[0]);
  const escape = (val: string | number | null) => {
    const s = val == null ? "" : String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
