# task.md — Sales Dashboard: flaws, flows & fix plan

Goal (from user):
1. **Every value on the dashboard must come from a live database call** (via the Cloudflare Worker endpoint + provided API key). No value may be static.
2. **KPI cards are functions of the selected date** — changing the date must re-query and update every number.
3. **Reproduce exactly the components in the screenshot — not more, not less.** Keep the UI simple.
4. Fix the DB RPC `get_sale_dashboard` hardcoded-date bug via migration.

Decisions locked in:
- **Data source:** keep the Cloudflare Worker route + endpoint, authenticated with `supabase_key_auth_key` from `.env`.
- **Scope:** every component in the screenshot; remove components not in the screenshot.
- **RPC bug:** fix in the DB.

Legend: 🔴 breaks the "live data" requirement · 🟠 wrong/misleading · 🟡 cleanup · ✅ already done earlier.

---

## FLOW 1 — Data fetch & date-selection (WHY the KPI cards don't update)

**Call chain today**
- Initial load: `app/dashboard/page.tsx` (server) → `fetchSalesData(DEFAULT_REPORT_DATE)` → `lib/api.ts` POSTs `{report_date}` to `API_URL` (Worker) with `apikey`/`Bearer` headers → returns `{data, source}` → `<DashboardClient initialData>`.
- Date change: `Header` `<input type=date onChange>` → `handleDateChange(date)` → `setReportDate(date)` + `refresh(date)` → client `fetch('/api/sales?date=…')` → `app/api/sales/route.ts` → `fetchSalesData(date)` → Worker → `setData(json.data)`.

**Root causes — why numbers don't change when the date changes:**

- 🔴 **F1.1 Silent fallback masks every failure.** `lib/api.ts` wraps the whole fetch in `try/catch` and on ANY error returns `FALLBACK_DATA` (a static snapshot) with `source:"fallback"`. If the Worker is down, rejects the publishable key, or ignores `report_date`, the user sees identical static numbers for every date and no error. **This is the primary reason "data is not updating."**
  - Fix: surface failures. Keep a fallback ONLY for first paint, but when a user-initiated date refresh fails, set an explicit error/empty state and show it (the "Live/Sample" pill already exists in `Header` — make it loud, e.g. "Sample data — API unreachable").

- 🔴 **F1.2 Cannot tell if the Worker honors `report_date`.** Needs a live probe (Bash/network currently blocked by classifier). Action item: once Bash is back, run two POSTs to `API_URL` with different `report_date` values and diff the `kpi_cards`. If identical → the Worker itself ignores the param and must be fixed server-side (Worker calls `get_sale_dashboard(report_date)`), not in the frontend.

- 🟠 **F1.3 `.env` key format & type.** `.env` line is `supabase_key_auth_key = sb_publishable_…` — note the **spaces around `=`** (dotenv usually tolerates, but risky) and it's an **`sb_publishable_`** key (anon-tier), not a secret. Confirm the Worker accepts this key. `lib/api.ts` reads `process.env.supabase_key_auth_key?.trim()` — the `.trim()` covers trailing space in the value but not the spaces around `=`.
  - Fix: normalize `.env` to `supabase_key_auth_key=sb_publishable_…` (no spaces); confirm the Worker's expected header name (`apikey` vs `Authorization`).

- 🟠 **F1.4 Server vs client fetch duplication.** `page.tsx` fetches server-side for first paint; `DashboardClient.refresh()` re-fetches client-side via `/api/sales`. Both call the same Worker but through different code paths. Keep, but ensure both pass `report_date` and both report `source` honestly.

- 🟡 **F1.5 No loading state on refresh.** `refreshing` drives only the spinner icon; cards keep showing stale numbers with no skeleton. Acceptable (simple UI) but note it.

**FLOW 1 fixes (minimal):**
1. Make date-change failures visible (error/empty state), stop silently serving static data as if live.
2. Probe the Worker for `report_date` sensitivity; if it ignores the param, fix the Worker.
3. Clean the `.env` format; verify header/key contract with the Worker.

---

## FLOW 2 — Screenshot parity (build exactly what the SS shows)

**Present / partial / missing vs the screenshot:**

| Screenshot element | Status | Where | Gap |
|---|---|---|---|
| VOYX logo + branding | 🔴 missing | `Header.tsx` | Shows a generic "Sales Dashboard" + BarChart3 icon; needs VOYX wordmark (orange). |
| Date display "30 Jun 2026" | 🟠 partial | `Header.tsx` | Present as a date input; SS shows a compact pill. Keep input (functional) but style to match. |
| Tabs "Dashboard \| Wallet Summary" | 🔴 missing | — | No tabs. SS has two. Wallet Summary has **no data** in DB → render tab but empty/"no data" state. |
| "Download CSV" button | ✅ present | `Header.tsx` `onExport` | Rename label to "Download CSV" (currently "Export CSV"). |
| "Voyx Admin / Logout" | 🟠 partial | `Header.tsx` | Shows "Krishna Gupta / KG"; change to "Voyx Admin" + Logout affordance (static ok, no auth in scope). |
| KPI card 1 "TODAY PERFORMANCE" (dark) | ✅ done | `DashboardClient`+`KpiCard` | Label & dark style set earlier. |
| KPI card 2 "{MONTH} MTD" | ✅ done | same | Dynamic month label wired. |
| KPI card 3 "PREV MONTH (SAME DAY)" | ✅ done | same | |
| KPI card 4 "PREV MONTH" | ✅ done | same | |
| DAILY LEADERBOARD table | 🟠 partial | `Leaderboard.tsx` | Columns differ — see below. |
| — col `#` (rank) | ✅ | | |
| — col `SALES_R` | ✅ (Representative) | | rename header to match SS terse style. |
| — col `#DAY` (today orders) | ✅ (Today) | | |
| — col `#MTD` | ✅ (MTD) | | |
| — col `MTD REV` | ✅ | | |
| — col `ARPU` | 🔴 missing | | ARPU = `mtd_revenue / mtd_sales` (derivable; today shown as "AOV"—rename/confirm formula = per-user avg). |
| — col `TARGET` (progress bar) | 🔴 missing, **no data source** | | No targets table/column in DB. Needs a `targets` table OR mark "needs data". DO NOT fake. |
| — col `#PV_MONTH` (prev-month sales/rep) | 🔴 missing, **needs RPC** | | Per-rep previous-month order count; extend `get_sale_dashboard` leaderboard CTE. |
| TOP DESTINATIONS panel | 🔴 missing, **needs RPC** | — | Derivable from `orders→products.coverageDestinations` (Thailand=1578, Vietnam=199, Japan=116…). Needs new RPC field/endpoint + panel component. |
| DAILY SUMMARY line chart | ✅ present | `DailyChart.tsx` | Matches (orange line). |
| MONTHLY SUMMARY line chart | 🟠 partial | `MonthlyChart.tsx` | SS x-axis runs Nov 25→Jun 26; DB only has Jan–May 26. Show real months only (don't pad empty Nov/Dec/Jun). |

**Extra components NOT in the screenshot → REMOVE (user said "not more, not less"):**
- 🟡 **F2.x InsightCard row** (Average Order Value / Best Day / Worst Day / Sales Growth) — 4 cards, `InsightCard.tsx` + block in `DashboardClient`. Not in SS → remove.
- 🟡 **F2.y TopPerformer card** (`TopPerformer.tsx`) — the big "Top Performer" hero panel. Not in SS (SS uses the space for TOP DESTINATIONS) → replace with TOP DESTINATIONS.

**FLOW 2 fixes:** rebrand header to VOYX + tabs + admin/logout; leaderboard columns → `# / SALES_R / #DAY / #MTD / MTD REV / ARPU / TARGET / #PV_MONTH`; add TOP DESTINATIONS panel; remove InsightCard + TopPerformer; monthly chart shows only months with data.

---

## FLOW 3 — Correctness of the numbers (all DB-driven)

- ✅ **F3.1 Currency INR** — fixed earlier (`en-IN`/`INR`, no hardcoded `$`).
- ✅ **F3.2 Default date = 2026-05-31** (latest date with data) and date picker clamped to `2026-01-01…2026-05-31`.
- 🔴 **F3.3 RPC hardcoded date bug (DB).** `get_sale_dashboard` computes `PMSD_SALES`/`PMSD_REVENUE` with a filter pinned to `DATE '2026-05-18'` instead of `report_date`. So "PREV MONTH (SAME DAY)" is wrong for any other selected date. **Fix via migration**: replace the literal with `(report_date - INTERVAL '1 month')::date` day-of-month logic; recompute PMSD cumulatively to the same day-of-month in the previous month.
- 🟠 **F3.4 `#PV_MONTH` needs adding to the RPC** leaderboard CTE (per-rep previous full-month order count).
- 🟠 **F3.5 TOP DESTINATIONS needs a data path** — either extend `get_sale_dashboard` with a `destinations` json block or a second RPC `get_top_destinations(report_date)`. Data derivable, must be a real query (no static list).
- 🟠 **F3.6 TARGET has no source** — decision needed (see open question Q1).

**FLOW 3 fixes:** one migration fixing PMSD + adding `#PV_MONTH` + destinations aggregation; frontend reads the new fields — nothing hardcoded.

---

## FLOW 4 — Cleanup (dead code / redundancy)

- ✅ **F4.1** `formatCurrencyCompact` was dead → now used by `DailyChart` axis. Done.
- ✅ **F4.2** Triple re-sort of leaderboard → sorted once in `DashboardClient`. Done.
- 🟡 **F4.3** Remove `InsightCard.tsx` + its imports/usage (not in SS).
- 🟡 **F4.4** Remove `TopPerformer.tsx` + its imports/usage (replaced by TOP DESTINATIONS).
- 🟡 **F4.5** After removals, prune now-unused imports in `DashboardClient.tsx` (lucide icons: `DollarSign, TrendingUp, TrendingDown, Gauge, Activity, History?`, `aov`, `contribution`, `formatDayLabel` if unused, the `insights` useMemo).
- 🟡 **F4.6** `.env`: fix `key = value` spacing; ensure `.env` is gitignored (contains a publishable key).
- 🟡 **F4.7** `lib/fallback-data.ts` is large; keep (needed for first-paint), but label clearly as "first-paint snapshot only, never shown as Live".
- 🟡 **F4.8** `nowTime()` uses client clock on a server-rendered component boundary — fine (client component), just noted.

---

## Execution order (once classifier/Bash is back)
1. **DB migration** (FLOW 3): fix PMSD hardcoded date; add `#PV_MONTH`; add destinations aggregation. Re-test `get_sale_dashboard` for 2+ dates.
2. **Probe Worker** (FLOW 1.2): confirm it honors `report_date` and returns the new fields; update the Worker if it ignores the param.
3. **Frontend data layer** (FLOW 1): make failures visible; guarantee every value is from the response.
4. **Screenshot parity** (FLOW 2): header rebrand + tabs, leaderboard columns, TOP DESTINATIONS panel, remove InsightCard/TopPerformer, monthly chart real-months-only.
5. **Cleanup** (FLOW 4): delete dead components + prune imports; `tsc --noEmit` + `next build` must stay green.

---

## OPEN QUESTIONS (please answer before I start editing)

- **Q1 — TARGET column:** the screenshot's TARGET progress bars have **no source in the database**. Options: (a) create a `targets` table (per rep, per month) and I seed reasonable values you can edit; (b) render the column as "—/no target set" until data exists; (c) omit the column. Which?
- **Q2 — Wallet Summary tab:** SS shows it but the DB has **no wallet data**. Render the tab with an empty "no data" state, or omit the tab? (You said "not more, not less" — the tab IS in the SS, but its data isn't in the DB.)
- **Q3 — TOP DESTINATIONS granularity:** derive from `products.coverageDestinations` (e.g. "Thailand [True]" vs "Thailand" are different products/operators). Group by raw coverage string (matches SS rows like "Thailand [True] 328") — confirm that's the grouping you want, filtered to the selected month?
- **Q4 — `#PV_MONTH` definition:** previous full-month order count per rep (yes/no), or previous-month same-day cumulative per rep?
- **Q5 — Worker API editability:** do you have access to edit the Cloudflare Worker code? If the probe shows it ignores `report_date` or lacks the new fields (destinations, #PV_MONTH), the fix must go in the Worker — can you edit it, or should the frontend call Supabase RPC directly as a fallback path?
