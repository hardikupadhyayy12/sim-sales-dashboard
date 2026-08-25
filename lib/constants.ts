// Live Supabase endpoint + date bounds.
// All values render from a live POST to this RPC, keyed by report_date.
export const API_URL =
  process.env.SUPABASE_URL ||
  "https://bmmkgcfcusixjixqwrfw.supabase.co/rest/v1/rpc/get_sale_dashboard";

export const API_KEY =
  process.env.SUPABASE_KEY ||
  "sb_publishable__7K_UmZ387SNmP0JsR1CpA_PgZDFD_k";

// Default report date requested by user: 2026-05-20
export const DEFAULT_REPORT_DATE =
  process.env.DEFAULT_REPORT_DATE || "2026-05-20";

// Bounds for the date picker based on data coverage
export const MIN_REPORT_DATE = "2026-01-01";
export const MAX_REPORT_DATE = "2026-05-31";

export const QUICK_DATE_PRESETS = [
  { label: "20 May (Default)", date: "2026-05-20" },
  { label: "31 May (Month End)", date: "2026-05-31" },
  { label: "15 May (Mid-Month)", date: "2026-05-15" },
  { label: "01 May (Month Start)", date: "2026-05-01" },
  { label: "10 Apr (Prev Month)", date: "2026-04-10" },
];
