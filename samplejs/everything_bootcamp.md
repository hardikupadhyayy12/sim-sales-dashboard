# everything_bootcamp.md

Complete blueprint to rebuild the **Sales Dashboard** project as plain **HTML + CSS + JavaScript** (no framework, no build step). This file extracts every value, contract, style token, component, and helper the current Next.js app uses, so the same dashboard can be recreated with three files plus a config.

> This is a faithful analysis of the existing codebase. Nothing in the app was changed. Numbers, colors, the API endpoint, and the data snapshot below are copied verbatim from the project.

---

## 1. What the project is

An executive **sales analytics dashboard** for the Indian market (currency INR). For a selected report date it shows:

- 4 KPI cards (today, month-to-date, previous month same-day, previous month)
- a sales-rep leaderboard ranked by MTD revenue
- a "top performer" hero card
- a daily revenue chart and a monthly orders chart
- 4 derived insight cards (avg order value, best/worst day, growth)

**All numbers come from a live API call** keyed by `report_date`. Changing the date re-queries and repaints every number. If the API is unreachable, show a visible error state — no silent fallback to cached data.

---

## 2. Original tech stack (convert FROM → TO)

| Concern | Original | Vanilla replacement |
|---|---|---|
| Framework | Next.js 14 (App Router) + React 18 | plain `index.html` + JS |
| Language | TypeScript | JavaScript (ES2020) |
| Styling | Tailwind CSS 3 + custom theme | one `styles.css` with CSS variables |
| Charts | Recharts 2 | Chart.js CDN (or hand-drawn SVG) |
| Icons | lucide-react | inline SVG / lucide CDN |
| Fonts | next/font Inter | Google Fonts `<link>` |
| Server proxy | `/api/sales` route (hides key, avoids CORS) | see §6 |
| Data fetch | server component + client refresh | `fetch()` in `app.js` |

---

## 3. Original file structure

```
app/
  layout.tsx            root html, Inter font, metadata
  page.tsx              "/" -> redirect to /dashboard
  globals.css           base css + .card component + scrollbar
  dashboard/page.tsx    server: fetchSalesData(DEFAULT) -> <DashboardClient>
  api/sales/route.ts    GET proxy: ?date= -> fetchSalesData -> {data, source}
components/dashboard/
  DashboardClient.tsx   state, layout, refresh, export, insights
  Header.tsx            logo, live pill, date input, refresh, export, user
  KpiCard.tsx           one KPI tile (orders + revenue + trend)
  Leaderboard.tsx       rep table
  TopPerformer.tsx      #1 rep hero
  DailyChart.tsx        revenue-by-day area+line
  MonthlyChart.tsx      orders-by-month area
  InsightCard.tsx       small metric tile
lib/
  api.ts                fetchSalesData(reportDate) -> {data, source}
  fallback-data.ts      FALLBACK_DATA, API_URL, date constants
  utils.ts              formatters + math helpers + csv export
types/dashboard.ts      TS interfaces for the API shape
tailwind.config.ts      color/shadow/radius theme tokens
```

---

## 4. Target vanilla structure (build TO)

```
index.html      markup skeleton + CDN links
styles.css      design tokens + all component styles
app.js          fetch, render, events, csv export
config.js       API_URL + auth key (see §6)  [or .env + tiny proxy]
```
---

## 5. Design tokens (from tailwind.config.ts + globals.css)

Put these on `:root` in `styles.css`.

```css
:root {
  --bg:      #F8F9FB;   /* page background */
  --primary: #FF6B00;   /* VOYX orange */
  --dark:    #111827;   /* dark cards / avatars */
  --card:    #FFFFFF;
  --border:  #E5E7EB;
  --text:    #111827;
  --muted:   #6B7280;
  --success: #22C55E;
  --danger:  #EF4444;

  --radius-card: 20px;
  --shadow-card:  0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.04);
  --shadow-hover: 0 4px 12px rgba(0,0,0,0.06), 0 16px 40px rgba(0,0,0,0.08);

  --font: "Inter", system-ui, sans-serif;
}
```

Font: Inter, weights 400/500/600/700, `display=swap`.
`<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">`

Base rules (from `globals.css`):
- `* { box-sizing: border-box }`, `html,body { margin:0; padding:0 }`
- body: `background: var(--bg); color: var(--text); font-family: var(--font)`; antialiased.
- `.card { background: var(--card); border-radius: var(--radius-card); border: 1px solid var(--border); padding: 24px; box-shadow: var(--shadow-card); transition: all .3s }`
- `.card-hover:hover { box-shadow: var(--shadow-hover); transform: translateY(-2px) }`
- thin scrollbar for scroll regions: thumb `#e5e7eb`, radius `999px`, 8px.
- date input calendar icon: `opacity:.5; cursor:pointer`.
- fade-up keyframe: `opacity 0->1, translateY(8px->0)`, `.5s cubic-bezier(0.16,1,0.3,1)`.

Layout: page `max-width: 1440px`, centered, padding `24px` (32px ≥sm). KPI grid 4 cols (1/2/4 responsive). Leaderboard row = 2fr / 1fr (table | top performer). Charts = 2 cols. Insights = 4 cols.

---

## 6. API contract (the important part)

**Endpoint** (from `lib/fallback-data.ts`):
```
POST https://sales-dashboard-api.krishna-gupta-cs-aiml25.workers.dev/get_sales
```

**Request headers:**
```
Content-Type: application/json
apikey: <AUTH_KEY>
Authorization: Bearer <AUTH_KEY>
```

**Request body:**
```json
{ "report_date": "2026-05-31" }
```

**Response:** either an object or a 1-element array whose `[0]` is the object. Validate: `payload.kpi_cards` exists AND `Array.isArray(payload.leaderboard_metrics)`. Shape in §7.

**Auth key** comes from `.env` as `supabase_key_auth_key` (an `sb_publishable_...` anon key). `.env.example` shows `supabase_key_auth_key = key`.

> ⚠️ Security note carried over from the original: the key is read **server-side only** in the Next app so it never reaches the browser. In a pure static build there is no server, so calling the Worker directly from `app.js` **exposes the key in client code**. Two honest options:
> - **A (simplest, matches "just html/css/js"):** put the key in `config.js` and call the Worker directly. Fine for a publishable/anon key + demo. The key is visible in devtools — accept that, or restrict the key/Worker by origin.
> - **B (keeps the key private):** keep a tiny proxy (any host) that injects the header, exactly like the original `/api/sales` route. `app.js` then calls your proxy with `?date=`.

**`.env` gotchas (from task.md):** write `supabase_key_auth_key=sb_publishable_...` with **no spaces** around `=`; always `.trim()` the value; ensure `.env` is gitignored (it already is).

---

## 7. Data shape (types/dashboard.ts)

```
DailyMetric   { order_date: "YYYY-MM-DD", no_of_sales: int, total_revenue: float }
MonthlyMetric { year: int, month: 1-12, no_of_sales: int }
KpiCards      { TODAY_SALES, TODAY_REVENUE, mtd_sales, MTD_REVENUE,
                PMSD_SALES, PMSD_REVENUE, PM_SALES, PM_REVENUE }   // all numbers
LeaderboardRow{ sales_representative: string,
                today_sales: int|null, today_revenue: float|null,
                mtd_sales: int, mtd_revenue: float }
SalesData     { daily_metrics[], monthly_metrics[], kpi_cards, leaderboard_metrics[] }
```

Note the exact casing: `TODAY_SALES`, `MTD_REVENUE`, `PMSD_*`, `PM_*` are UPPER; `mtd_sales` is lower. Names may have trailing spaces (`"Talha "`) — always trim for display.
---

## 8. Constants & date rules (fallback-data.ts)

```
DEFAULT_REPORT_DATE = "2026-05-31"   // latest date WITH data; default & max
MIN_REPORT_DATE     = "2026-01-01"   // date picker lower bound
MAX_REPORT_DATE     = "2026-05-31"   // date picker upper bound
```

The date `<input type="date">` uses `min`/`max` above so the user can't pick an empty range. Default to `2026-05-31` (not today — June is empty).

---

## 9. Helper functions (lib/utils.ts) — port verbatim to JS

Locale is fixed: `LOCALE = "en-IN"`, `CURRENCY = "INR"`.

```js
const LOCALE = "en-IN", CURRENCY = "INR";

// "₹29,006" (no decimals)
const formatCurrency = n => new Intl.NumberFormat(LOCALE,
  { style:"currency", currency:CURRENCY, maximumFractionDigits:0 }).format(n ?? 0);

// "1,234"
const formatNumber = n => new Intl.NumberFormat(LOCALE).format(n ?? 0);

// "₹29K" — for chart axis ticks
const formatCurrencyCompact = n => new Intl.NumberFormat(LOCALE,
  { style:"currency", currency:CURRENCY, notation:"compact", maximumFractionDigits:1 }).format(n ?? 0);

const trimName = s => (s ?? "").trim();

// percent change -> { value: abs%, direction: "up"|"down"|"flat" }
function pctChange(current, previous) {
  if (!previous) return { value: 0, direction: current > 0 ? "up" : "flat" };
  const change = ((current - previous) / previous) * 100;
  const value = Math.round(Math.abs(change) * 10) / 10;
  return { value, direction: change > 0.05 ? "up" : change < -0.05 ? "down" : "flat" };
}

const aov = (revenue, sales) => sales ? revenue / sales : 0;              // avg order value
const contribution = (rev, total) => total ? (rev / total) * 100 : 0;    // share %

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const monthName = m => MONTHS[(m - 1) % 12] ?? String(m);                 // 1-indexed
const formatDayLabel = iso => { const [,m,d] = iso.split("-"); return `${monthName(+m)} ${+d}`; }; // "May 20"

// "Faizan"->"FA"; "A B"->"AB"
function initials(name) {
  const p = trimName(name).split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  if (p.length === 1) return p[0].slice(0,2).toUpperCase();
  return (p[0][0] + p[1][0]).toUpperCase();
}
```

**CSV export** (browser-native, no lib):
```js
function exportToCsv(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = v => { const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s; };
  const csv = [headers.join(","),
    ...rows.map(r => headers.map(h => esc(r[h])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type:"text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
```

---

## 10. Fetch logic (lib/api.ts + route.ts) — ALWAYS FROM API

**User requirement: all data must come from the live API. No silent fallback to embedded data.**

```js
async function fetchSalesData(reportDate = DEFAULT_REPORT_DATE) {
  const key = AUTH_KEY?.trim();
  const headers = { "Content-Type": "application/json" };
  if (key) { headers["apikey"] = key; headers["Authorization"] = `Bearer ${key}`; }
  
  const res = await fetch(API_URL, {
    method: "POST", headers,
    body: JSON.stringify({ report_date: reportDate }),
    cache: "no-store",
  });
  
  if (!res.ok) throw new Error(`API responded with ${res.status}`);
  
  const json = await res.json();
  const p = Array.isArray(json) ? json[0] : json;
  
  if (!p || !p.kpi_cards || !Array.isArray(p.leaderboard_metrics)) {
    throw new Error("Invalid API response shape");
  }
  
  return { data: p, source: "live" };
}
```

**Error handling:** let errors throw. In your `app.js`, catch at the call site and show a visible error state to the user (e.g., "API Error: unable to load data" with the error message). Never silently show old/cached data as if it were current.

The header pill can stay — it will always show green "Live" when data loads successfully. Remove the grey "Sample" state entirely since we're not using fallback data.
---

## 11. Components — exact spec to reproduce

### Header (Header.tsx)
Sticky top bar (`z-30`), `backdrop-blur`, bottom border, max-width 1440 centered.
- **Left:** 44×44 rounded-2xl **primary** square with a bar-chart icon (white), glow `0 6px 16px rgba(255,107,0,.35)`. Title `Sales Dashboard` (18px semibold). Subtitle `Executive analytics` + a pill.
- **Live pill:** rounded-full, 10px medium, `bg success/10`, text success, filled dot. Always shows "Live" when data loads successfully.
- **Right controls (gap 8–12px):**
  - `<input type="date">` bound to reportDate, `min`/`max` set, h-40, rounded-xl, border, focus ring primary/20. On change → `handleDateChange`.
  - **Refresh** button (outline): rotate-cw icon, spins while `refreshing`; label hidden on mobile; disabled while refreshing.
  - **Export CSV** button (primary fill, orange glow): download icon + "Export CSV". On click → `handleExport`.
  - User block (md+): right-aligned "Krishna Gupta" + "Updated {lastUpdated}", then a 36px gradient avatar "KG".
- `lastUpdated` = `new Date().toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"})`, refreshed after each successful fetch.

### KpiCard (KpiCard.tsx) — rendered 4×
Props: `title, icon, orders, revenue, trend?, trendLabel?, dark?`.
- Container: rounded-card, border, p-24, shadow, hover lift. `dark` variant = `bg dark`, white text, white/10 borders.
- Top row: 36px rounded-xl icon chip (primary on tint bg). If `trend`, a pill top-right: arrow-up (success) / arrow-down (danger) / minus (muted) + `{value}%`.
- Title (uppercase-ish label, muted).
- Big `formatNumber(orders)` (30px semibold) + "orders".
- Divider, then "Revenue" label + `formatCurrency(revenue)` (18px), and `trendLabel` on the right.

The 4 instances (from DashboardClient):
| # | title | icon | orders | revenue | trend | trendLabel | dark |
|---|---|---|---|---|---|---|---|
| 1 | `TODAY PERFORMANCE` | Zap | `TODAY_SALES` | `TODAY_REVENUE` | — | `today so far` | ✅ |
| 2 | `{MONTH} MTD` (e.g. `MAY MTD`) | CalendarDays | `mtd_sales` | `MTD_REVENUE` | `pctChange(MTD_REVENUE, PMSD_REVENUE)` | `vs same day LM` | |
| 3 | `PREV MONTH (SAME DAY)` | CalendarClock | `PMSD_SALES` | `PMSD_REVENUE` | — | `through this day` | |
| 4 | `PREV MONTH` | History | `PM_SALES` | `PM_REVENUE` | — | `full month total` | |

`{MONTH}` = `monthName(+reportDate.split("-")[1]).toUpperCase()`.

### Leaderboard (Leaderboard.tsx)
Card, header "Sales Leaderboard" + "Ranked by month-to-date revenue" + a `{n} reps` pill. Horizontally scrollable table, `min-width: 720px`.
Columns: **Rank | Representative | Today | Today Rev | MTD | MTD Rev | AOV | Contribution**.
- Rows arrive **pre-sorted by `mtd_revenue` desc**.
- Rank badge: 1=amber, 2=slate, 3=orange, else muted; top-3 rows get faint primary tint.
- Representative cell: 32px avatar with `initials(name)` (rank 1 = gradient, else dark) + name; rank 1 gets a crown icon.
- Today / Today Rev: show `—` (muted) when null. Today Rev uses `formatCurrency`.
- MTD int; MTD Rev `formatCurrency` bold.
- AOV = `formatCurrency(aov(mtd_revenue, mtd_sales))`, muted.
- Contribution: bar (`share / maxContribution * 100`, min 4%) + `{share.toFixed(1)}%`, where `share = contribution(mtd_revenue, totalMtdRevenue)` and `maxContribution = max(share of row[0], 1)`.

### TopPerformer (TopPerformer.tsx)
Dark card, two blurred primary glows. "Top Performer" pill (trophy). Centered 80px gradient avatar with a `1` badge, name, "Sales Representative". A white/6 box "MTD Revenue" → `formatCurrency(top.mtd_revenue)` in primary (30px bold). Two mini stats: Orders `formatNumber(mtd_sales)` and Contribution `{share.toFixed(1)}%`. `top = sortedLeaderboard[0]`; render nothing if empty.

### DailyChart (DailyChart.tsx)
Card "Daily Sales" / "Revenue & orders this month" + primary Revenue legend dot. 280px chart.
- X = day-of-month (`+order_date.split("-")[2]`), `preserveStartEnd`.
- Y = `formatCurrencyCompact`.
- Orange line (`#FF6B00`, width 2.5, no dots, active dot r5 white stroke) over `total_revenue`, with an area gradient fill `#FF6B00` 0.18→0.
- Grid: dashed `3 3`, horizontal only, `#E5E7EB`. Axis text `#6B7280` 12px, no axis/tick lines.
- Tooltip: day label, Revenue (`formatCurrency`) with primary dot, Orders (`no_of_sales`) with dark dot.

### MonthlyChart (MonthlyChart.tsx)
Card "Monthly Sales" / "Order volume trend" + Orders legend. 280px area chart.
- X = `monthName(month)`. Y = plain. Orange area, gradient 0.28→0.02, dots r3 + active r5.
- Tooltip: `{monthName} {year}` + Sales `formatNumber(no_of_sales)`.
- Only months present in data are drawn (Jan–May in the snapshot).

### InsightCard (InsightCard.tsx) — rendered 4×
Small card: icon chip (accent primary/success/danger tint), optional up/down trend circle, `label` (muted), `metric` (24px semibold), `subtitle` (muted).
The 4 instances:
| icon | label | metric | subtitle | trend | accent |
|---|---|---|---|---|---|
| DollarSign | `Average Order Value` | `formatCurrency(aov(MTD_REVENUE, mtd_sales))` | `Across MTD orders` | — | primary |
| TrendingUp | `Best Sales Day` | `formatCurrency(best.total_revenue)` or `—` | `formatDayLabel(best.order_date)` | up | success |
| TrendingDown | `Worst Sales Day` | `formatCurrency(worst.total_revenue)` or `—` | `formatDayLabel(worst.order_date)` | down | danger |
| Activity/Gauge | `Sales Growth` | `{growth.value}%` or `—` | `First vs latest month` | up/down | success/danger |

`best`/`worst` = daily_metrics sorted by `total_revenue` desc, first/last.
`growth` = `pctChange(monthly[last].no_of_sales, monthly[0].no_of_sales)`; direction picks Gauge+danger when down, else Activity+success.

Footer: `Sales Dashboard · Data for {formatDayLabel(reportDate)}, {year}`.
---

## 12. App behaviour / state (DashboardClient.tsx)

State to hold in `app.js`: `data`, `reportDate` (init `DEFAULT_REPORT_DATE`), `refreshing`, `lastUpdated`, `error`.

Derived (recompute on every render/repaint):
- `sortedLeaderboard` = `[...leaderboard_metrics].sort((a,b) => b.mtd_revenue - a.mtd_revenue)`.
- `totalMtdRevenue` = sum of `mtd_revenue`.
- `mtdLabel` = `${monthName(+reportDate.split("-")[1]).toUpperCase()} MTD`.
- insights: `avgOrderValue`, `best`, `worst`, `growth` (see §11 InsightCard).

Events:
- **date change** → set `reportDate`, then `refresh(date)`.
- **refresh()** → set `refreshing=true`, clear `error`; call `fetchSalesData(reportDate)`; on success set `data`/`lastUpdated`; on error set `error={message, visible:true}`; always clear `refreshing`.
- **export** → build rows from `sortedLeaderboard` then `exportToCsv(rows, `leaderboard-${reportDate}.csv`)`.

**Error handling:** when `fetchSalesData` throws, catch and set `error`. Display a visible error banner/state in the UI (e.g., red banner at top: "API Error: {error.message}. Try refreshing or check your connection."). Never silently show old data as current.

CSV row shape (exact keys/order):
```
Rank, Representative, "Today Orders", "Today Revenue",
"MTD Orders", "MTD Revenue", AOV, "Contribution %"
```
where `AOV = +aov(mtd_revenue, mtd_sales).toFixed(2)` and
`Contribution % = +contribution(mtd_revenue, totalMtdRevenue).toFixed(2)`,
`today_sales/today_revenue` default to `0` when null.

Init flow: on load call `fetchSalesData(DEFAULT_REPORT_DATE)` → paint. (Original did this server-side for first paint; a static page just does it in `app.js` on `DOMContentLoaded`.)

---

## 13. API constants

```js
const API_URL = "https://sales-dashboard-api.krishna-gupta-cs-aiml25.workers.dev/get_sales";
const DEFAULT_REPORT_DATE = "2026-05-31";  // latest date WITH data; default & max
const MIN_REPORT_DATE = "2026-01-01";      // date picker lower bound
const MAX_REPORT_DATE = "2026-05-31";      // date picker upper bound
```

**No fallback data** — per user requirement, all data comes from the API. If the API fails, show a visible error state (see §10).
---

## 14. Env / config for the vanilla build

**Option A — `config.js` (client-direct, simplest):**
```js
// config.js  — do NOT commit a real secret; publishable/anon key only
const AUTH_KEY = "sb_publishable_xxxxxxxxxxxxxxxxxxxxxxxx"; // trim()'d before use
```
`.gitignore` should list `config.js`. Ship a `config.example.js` with a placeholder (mirrors the repo's `.env.example` = `supabase_key_auth_key = key`).

**Option B — keep `.env` + a tiny proxy (key stays private):**
```
# .env  (no spaces around =, gitignored)
supabase_key_auth_key=sb_publishable_xxxxxxxxxxxxxxxxxxxx
```
A minimal proxy (Node/Cloudflare Worker/any host) reads that env var, adds `apikey` + `Authorization: Bearer`, forwards `{report_date}` to `API_URL`, returns `{data, source}`. `app.js` then calls `GET /api/sales?date=YYYY-MM-DD` — identical to the original route. Use this if the dashboard is public.

Existing `.env.example` in repo: `supabase_key_auth_key = key` (note the spaces — normalise to no spaces in your real `.env`).

---

## 15. Minimal HTML skeleton

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sales Dashboard</title>
  <link rel="stylesheet" href="styles.css">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
</head>
<body>
  <header id="header"><!-- logo, pill, date input, refresh, export, user --></header>
  <main>
    <section id="kpis"    class="grid-4"></section>
    <section id="mid"     class="grid-3"><div id="leaderboard"></div><div id="top-performer"></div></section>
    <section id="charts"  class="grid-2"><canvas id="dailyChart"></canvas><canvas id="monthlyChart"></canvas></section>
    <section id="insights" class="grid-4"></section>
    <footer id="footer"></footer>
  </main>
  <script src="config.js"></script>
  <script src="app.js"></script>
</body>
</html>
```

Render pattern in `app.js`: build innerHTML strings (or DOM nodes) for KPIs/leaderboard/insights from the derived data; init two Chart.js instances for the charts and `update()` them on refresh. Wire the header's date `input`, refresh, and export buttons to the handlers in §12.

---

## 16. Build order checklist

1. `styles.css` — paste tokens (§5), write `.card`, grids, header, table, pills, error banner.
2. `index.html` — skeleton (§15) with the section containers + error state element.
3. `app.js` — constants (§13), helpers (§9), `fetchSalesData` (§10), render functions per component (§11), state + events + CSV + error handling (§12), `DOMContentLoaded` → initial fetch + paint.
4. `config.js` (§14 A) or a proxy (§14 B) for the key.
5. Charts via Chart.js: daily = line+area on `total_revenue` by day; monthly = area on `no_of_sales` by month. Colors/format per §11.
6. Verify: default date loads; changing date refetches and repaints all cards; Export downloads `leaderboard-<date>.csv`; API error shows visible error banner.

---

## 17. Known issues from the original (task.md) — backend fixes

These are server-side issues documented in the original codebase. The vanilla rebuild doesn't need to fix them (they're not frontend bugs), but you should be aware:

- **RPC `get_sale_dashboard` date bug (DB):** `PMSD_SALES`/`PMSD_REVENUE` were pinned to a hardcoded `2026-05-18` instead of the selected `report_date`, so "PREV MONTH (SAME DAY)" returns wrong values for other dates. Fix in the database RPC, not in HTML/JS.
- **Worker `report_date` sensitivity:** if the Worker ignores the `report_date` param, every date returns identical numbers. Test by posting two different dates and comparing responses. Fix server-side if needed.
- `.env` key had spaces around `=` in the original — normalize to no spaces.

The frontend contract in this document is complete and correct as-is.

---

## Summary

This blueprint captures everything the Next.js app does, down to exact colors, formatters, component layouts, API contracts, and data validation. Build `index.html` + `styles.css` + `app.js` + `config.js` following §5–§16, call the live API with proper error handling, and the result will match the original dashboard functionally and visually — just without the framework overhead.

