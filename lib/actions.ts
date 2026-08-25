"use server";

import type { SalesData } from "@/types/dashboard";
import { fetchSalesData } from "@/lib/api";
import { DEFAULT_REPORT_DATE, MIN_REPORT_DATE, MAX_REPORT_DATE } from "@/lib/constants";

/**
 * Server Action: the dashboard's only data path for the client.
 *
 * The client component calls this like a normal async function — Next runs it on
 * the server, so the `sb_secret_` key stays out of the browser (Supabase 401s any
 * secret key sent from a browser User-Agent). There is no /api route to proxy
 * through; the Supabase RPC is called directly, just from the server side.
 *
 * Returns a result object rather than throwing: an uncaught Server Action error
 * reaches the client as an opaque "unexpected response", which would hide the
 * real Supabase message from the error banner.
 */
export async function getSalesData(
  reportDate: string
): Promise<{ ok: true; data: SalesData } | { ok: false; error: string }> {
  // Validate here too — a Server Action is a public endpoint, so the date picker's
  // min/max attributes are not a real constraint on what can arrive.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(reportDate)
    ? reportDate
    : DEFAULT_REPORT_DATE;
  const clamped =
    date < MIN_REPORT_DATE || date > MAX_REPORT_DATE ? DEFAULT_REPORT_DATE : date;

  try {
    return { ok: true, data: await fetchSalesData(clamped) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to load data",
    };
  }
}
