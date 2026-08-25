import type { SalesData } from "@/types/dashboard";
import { API_URL, API_KEY, DEFAULT_REPORT_DATE } from "@/lib/constants";

/** POST { report_date } straight to the Supabase RPC. Server-side only. */
export async function fetchSalesData(
  reportDate: string = DEFAULT_REPORT_DATE
): Promise<SalesData> {
  // Guard rail: Supabase 401s a `sb_secret_` key sent from a browser, and the key
  // would be exposed in the bundle anyway. Fail loudly at the source instead.
  if (typeof window !== "undefined") {
    throw new Error(
      "fetchSalesData must run on the server — call the getSalesData Server Action instead"
    );
  }

  if (!API_URL) {
    throw new Error("SUPABASE_URL is not set");
  }

  const headers: HeadersInit = { "Content-Type": "application/json" };


  // Supabase (PostgREST) requires the key in an `apikey` header; it also wants
  // it as a Bearer token for row-level-security/role resolution.
  if (API_KEY) {
    headers["apikey"] = API_KEY;
    headers["Authorization"] = `Bearer ${API_KEY}`;
  }

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ report_date: reportDate }),
      cache: "no-store",
    });
  } catch (err) {
    // A bad/deleted Supabase project ref fails here with an opaque "fetch failed"
    // long before any key is validated — name the host so it's obvious which it is.
    const host = (() => {
      try {
        return new URL(API_URL).host;
      } catch {
        return API_URL || "(empty API_URL)";
      }
    })();
    const cause = err instanceof Error ? err.message : String(err);
    throw new Error(`Could not reach ${host} (${cause})`);
  }

  if (!res.ok) {
    // Surface the API's own error body — Supabase/PostgREST explains key and RPC
    // problems there (e.g. "Invalid API key", "function does not exist").
    const detail = await res.text().catch(() => "");
    const trimmed = detail.trim().slice(0, 300);
    throw new Error(
      `API responded ${res.status}${trimmed ? ` — ${trimmed}` : ""}`
    );
  }

  const json = await res.json();
  const payload = Array.isArray(json) ? json[0] : json;
  if (!payload || !payload.kpi_cards || !Array.isArray(payload.leaderboard_metrics)) {
    throw new Error("Unexpected API shape");
  }
  return payload as SalesData;
}
