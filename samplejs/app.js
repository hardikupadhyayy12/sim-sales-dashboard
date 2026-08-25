// app.js — Sales Dashboard logic (vanilla rebuild)
// All data comes from the live API; no fallback data.

/* ==========================================================================
   Constants & locale
   ========================================================================== */
const LOCALE = "en-IN";
const CURRENCY = "INR";
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/* ==========================================================================
   Formatters (§9)
   ========================================================================== */
const formatCurrency = n => new Intl.NumberFormat(LOCALE, {
  style: "currency", currency: CURRENCY, maximumFractionDigits: 0
}).format(n ?? 0);

const formatNumber = n => new Intl.NumberFormat(LOCALE).format(n ?? 0);

const formatCurrencyCompact = n => new Intl.NumberFormat(LOCALE, {
  style: "currency", currency: CURRENCY, notation: "compact", maximumFractionDigits: 1
}).format(n ?? 0);

const trimName = s => (s ?? "").trim();

// Escape text before injecting into innerHTML (defends against markup in API strings).
const escapeHtml = s => String(s ?? "").replace(/[&<>"']/g, c => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

function pctChange(current, previous) {
  if (!previous) return { value: 0, direction: current > 0 ? "up" : "flat" };
  const change = ((current - previous) / previous) * 100;
  const value = Math.round(Math.abs(change) * 10) / 10;
  return { value, direction: change > 0.05 ? "up" : change < -0.05 ? "down" : "flat" };
}

const aov = (revenue, sales) => sales ? revenue / sales : 0;
const contribution = (rev, total) => total ? (rev / total) * 100 : 0;

const monthName = m => MONTHS[(m - 1) % 12] ?? String(m);
const formatDayLabel = iso => {
  const [, m, d] = iso.split("-");
  return `${monthName(+m)} ${+d}`;
};

function initials(name) {
  const parts = trimName(name).split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/* ==========================================================================
   CSV export (§9)
   ========================================================================== */
function exportToCsv(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = v => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [
    headers.join(","),
    ...rows.map(r => headers.map(h => esc(r[h])).join(","))
  ].join("\n");

  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ==========================================================================
   Fetch sales data (§10)
   ========================================================================== */
async function fetchSalesData(reportDate = DEFAULT_REPORT_DATE) {
  const key = (typeof AUTH_KEY === "string" ? AUTH_KEY : "").trim();
  const headers = { "Content-Type": "application/json" };
  if (key) {
    headers["apikey"] = key;
    headers["Authorization"] = `Bearer ${key}`;
  }

  const res = await fetch(API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ report_date: reportDate }),
    cache: "no-store",
  });

  if (!res.ok) throw new Error(`API responded with ${res.status}`);

  const json = await res.json();
  const payload = Array.isArray(json) ? json[0] : json;

  if (!payload || !payload.kpi_cards || !Array.isArray(payload.leaderboard_metrics)) {
    throw new Error("Invalid API response shape");
  }

  return { data: payload, source: "live" };
}

/* ==========================================================================
   Global state
   ========================================================================== */
let currentData = null;
let currentReportDate = DEFAULT_REPORT_DATE;
let refreshing = false;
let dailyChartInstance = null;
let monthlyChartInstance = null;

/* ==========================================================================
   Render functions
   ========================================================================== */

// KPI card (§11)
function renderKpiCard({ title, icon, orders, revenue, trend, trendLabel, dark }) {
  const trendHtml = trend
    ? `<span class="kpi-trend trend-${trend.direction}">
         ${trend.direction === "up" ? "↑" : trend.direction === "down" ? "↓" : "–"} ${trend.value}%
       </span>`
    : "";

  const iconSvgs = {
    Zap: `<line x1="13" y1="2" x2="3" y2="14"></line><line x1="23" y1="10" x2="13" y2="22"></line><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>`,
    CalendarDays: `<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="M8 14h.01"></path><path d="M12 14h.01"></path><path d="M16 14h.01"></path><path d="M8 18h.01"></path><path d="M12 18h.01"></path><path d="M16 18h.01"></path>`,
    CalendarClock: `<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"></path><path d="M16 2v4"></path><path d="M8 2v4"></path><path d="M3 10h5"></path><path d="M17.5 17.5 16 16.25V14"></path><circle cx="16" cy="16" r="6"></circle>`,
    History: `<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><polyline points="12 7 12 12 15 15"></polyline>`,
  };

  return `
    <div class="card ${dark ? "card-dark" : ""} card-hover fade-up">
      <div class="kpi-top">
        <div class="kpi-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            ${iconSvgs[icon] || ""}
          </svg>
        </div>
        ${trendHtml}
      </div>
      <div class="kpi-label">${escapeHtml(title)}</div>
      <div class="kpi-value">
        <span class="kpi-orders">${formatNumber(orders)}</span>
        <span class="kpi-orders-unit">orders</span>
      </div>
      <div class="kpi-divider"></div>
      <div class="kpi-rev-row">
        <span class="kpi-rev-label">Revenue</span>
        <span class="kpi-rev-value">${formatCurrency(revenue)}</span>
      </div>
      ${trendLabel ? `<div class="kpi-rev-row" style="margin-top:4px"><span class="kpi-trend-label">${escapeHtml(trendLabel)}</span></div>` : ""}
    </div>
  `;
}

// Leaderboard (§11)
function renderLeaderboard(leaderboard) {
  if (!leaderboard.length) return '<div class="card"><p>No leaderboard data</p></div>';

  const totalMtd = leaderboard.reduce((sum, r) => sum + (r.mtd_revenue || 0), 0);
  const maxContrib = Math.max(contribution(leaderboard[0]?.mtd_revenue, totalMtd), 1);

  const rows = leaderboard.map((rep, idx) => {
    const rank = idx + 1;
    const rankClass = rank === 1 ? "rank-1" : rank === 2 ? "rank-2" : rank === 3 ? "rank-3" : "rank-other";
    const rowClass = rank <= 3 ? "lb-row-top" : "";
    const avatarClass = rank === 1 ? "rep-avatar gradient" : "rep-avatar";
    const crown = rank === 1 ? `<span class="crown">👑</span>` : "";
    const todayOrders = rep.today_sales != null ? formatNumber(rep.today_sales) : '<span class="muted-cell">—</span>';
    const todayRev = rep.today_revenue != null ? formatCurrency(rep.today_revenue) : '<span class="muted-cell">—</span>';
    const avgOrderValue = aov(rep.mtd_revenue, rep.mtd_sales);
    const share = contribution(rep.mtd_revenue, totalMtd);
    const barWidth = Math.max((share / maxContrib) * 100, 4);

    return `
      <tr class="${rowClass}">
        <td><span class="rank-badge ${rankClass}">${rank}</span></td>
        <td>
          <div class="rep-cell">
            <div class="${avatarClass}">${escapeHtml(initials(rep.sales_representative))}</div>
            <span class="rep-name">${escapeHtml(trimName(rep.sales_representative))} ${crown}</span>
          </div>
        </td>
        <td class="num">${todayOrders}</td>
        <td class="num">${todayRev}</td>
        <td class="num">${formatNumber(rep.mtd_sales)}</td>
        <td class="num bold-cell">${formatCurrency(rep.mtd_revenue)}</td>
        <td class="num muted-cell">${formatCurrency(avgOrderValue)}</td>
        <td class="num">
          <div class="contrib">
            <div class="contrib-track"><div class="contrib-fill" style="width:${barWidth}%"></div></div>
            <span class="contrib-val">${share.toFixed(1)}%</span>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  return `
    <div class="card card-hover fade-up scroll-x">
      <div class="section-head">
        <div>
          <h2 class="section-title">Sales Leaderboard</h2>
          <p class="section-sub">Ranked by month-to-date revenue</p>
        </div>
        <span class="pill pill-count">${leaderboard.length} reps</span>
      </div>
      <table class="lb-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Representative</th>
            <th class="num">Today</th>
            <th class="num">Today Rev</th>
            <th class="num">MTD</th>
            <th class="num">MTD Rev</th>
            <th class="num">AOV</th>
            <th class="num">Contribution</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

// Top performer (§11)
function renderTopPerformer(top) {
  if (!top) return "";
  const totalMtd = currentData.leaderboard_metrics.reduce((s, r) => s + (r.mtd_revenue || 0), 0);
  const share = contribution(top.mtd_revenue, totalMtd);

  return `
    <div class="card card-dark top-performer fade-up">
      <div class="tp-glow tp-glow-1"></div>
      <div class="tp-glow tp-glow-2"></div>
      <span class="tp-pill">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
          <path d="M4 22h16"></path>
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>
        </svg>
        Top Performer
      </span>
      <div class="tp-body">
        <div class="tp-avatar-wrap">
          <div class="tp-avatar">${escapeHtml(initials(top.sales_representative))}</div>
          <div class="tp-badge">1</div>
        </div>
        <div class="tp-name">${escapeHtml(trimName(top.sales_representative))}</div>
        <div class="tp-role">Sales Representative</div>
        <div class="tp-revbox">
          <div class="tp-revbox-label">MTD Revenue</div>
          <div class="tp-revbox-value">${formatCurrency(top.mtd_revenue)}</div>
        </div>
        <div class="tp-stats">
          <div class="tp-stat">
            <div class="tp-stat-label">Orders</div>
            <div class="tp-stat-value">${formatNumber(top.mtd_sales)}</div>
          </div>
          <div class="tp-stat">
            <div class="tp-stat-label">Contribution</div>
            <div class="tp-stat-value">${share.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Insight card (§11)
function renderInsightCard({ icon, label, metric, subtitle, trend, accent }) {
  const iconSvgs = {
    DollarSign: `<line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>`,
    TrendingUp: `<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline>`,
    TrendingDown: `<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline>`,
    Activity: `<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>`,
    Gauge: `<path d="m12 14 4-4"></path><path d="M3.34 19a10 10 0 1 1 17.32 0"></path>`,
  };

  const trendHtml = trend
    ? `<div class="insight-trend accent-${accent}">
         ${trend === "up" ? "↑" : "↓"}
       </div>`
    : "";

  return `
    <div class="card card-hover fade-up">
      <div class="insight-top">
        <div class="insight-icon accent-${accent}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            ${iconSvgs[icon] || ""}
          </svg>
        </div>
        ${trendHtml}
      </div>
      <div class="insight-label">${label}</div>
      <div class="insight-metric">${metric}</div>
      <div class="insight-sub">${subtitle}</div>
    </div>
  `;
}

/* ==========================================================================
   Main render
   ========================================================================== */
function render() {
  if (!currentData) return;

  const { kpi_cards: kpi, leaderboard_metrics: lb, daily_metrics: daily, monthly_metrics: monthly } = currentData;
  const [, month] = currentReportDate.split("-");
  const monthUpper = monthName(+month).toUpperCase();
  const year = currentReportDate.split("-")[0];

  // Sort leaderboard by mtd_revenue desc (already sorted from API, but ensure)
  const sortedLb = [...lb].sort((a, b) => (b.mtd_revenue || 0) - (a.mtd_revenue || 0));

  // KPIs
  const trend2 = pctChange(kpi.MTD_REVENUE, kpi.PMSD_REVENUE);
  document.getElementById("kpis").innerHTML = [
    renderKpiCard({ title: "TODAY PERFORMANCE", icon: "Zap", orders: kpi.TODAY_SALES, revenue: kpi.TODAY_REVENUE, trendLabel: "today so far", dark: true }),
    renderKpiCard({ title: `${monthUpper} MTD`, icon: "CalendarDays", orders: kpi.mtd_sales, revenue: kpi.MTD_REVENUE, trend: trend2, trendLabel: "vs same day LM" }),
    renderKpiCard({ title: "PREV MONTH (SAME DAY)", icon: "CalendarClock", orders: kpi.PMSD_SALES, revenue: kpi.PMSD_REVENUE, trendLabel: "through this day" }),
    renderKpiCard({ title: "PREV MONTH", icon: "History", orders: kpi.PM_SALES, revenue: kpi.PM_REVENUE, trendLabel: "full month total" }),
  ].join("");

  // Leaderboard + Top performer
  document.getElementById("leaderboard").innerHTML = renderLeaderboard(sortedLb);
  document.getElementById("topPerformer").innerHTML = renderTopPerformer(sortedLb[0]);

  // Charts
  renderDailyChart(daily);
  renderMonthlyChart(monthly);

  // Insights
  const avgOrderVal = aov(kpi.MTD_REVENUE, kpi.mtd_sales);
  const sortedDaily = [...daily].sort((a, b) => (b.total_revenue || 0) - (a.total_revenue || 0));
  const best = sortedDaily[0];
  const worst = sortedDaily[sortedDaily.length - 1];
  const growth = monthly.length >= 2
    ? pctChange(monthly[monthly.length - 1].no_of_sales, monthly[0].no_of_sales)
    : { value: 0, direction: "flat" };
  const growthIcon = growth.direction === "down" ? "Gauge" : "Activity";
  const growthAccent = growth.direction === "down" ? "danger" : "success";

  document.getElementById("insights").innerHTML = [
    renderInsightCard({ icon: "DollarSign", label: "Average Order Value", metric: formatCurrency(avgOrderVal), subtitle: "Across MTD orders", accent: "primary" }),
    renderInsightCard({ icon: "TrendingUp", label: "Best Sales Day", metric: best ? formatCurrency(best.total_revenue) : "—", subtitle: best ? formatDayLabel(best.order_date) : "—", trend: "up", accent: "success" }),
    renderInsightCard({ icon: "TrendingDown", label: "Worst Sales Day", metric: worst ? formatCurrency(worst.total_revenue) : "—", subtitle: worst ? formatDayLabel(worst.order_date) : "—", trend: "down", accent: "danger" }),
    renderInsightCard({ icon: growthIcon, label: "Sales Growth", metric: growth.value ? `${growth.value}%` : "—", subtitle: "First vs latest month", trend: growth.direction === "flat" ? null : growth.direction, accent: growthAccent }),
  ].join("");

  // Footer
  document.getElementById("footer").innerHTML = `Sales Dashboard · Data for ${formatDayLabel(currentReportDate)}, ${year}`;

  // Last updated
  document.getElementById("lastUpdated").textContent = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

// Daily chart (§11)
function renderDailyChart(daily) {
  const ctx = document.getElementById("dailyChart");
  if (!ctx) return;

  const labels = daily.map(d => +d.order_date.split("-")[2]);
  const data = daily.map(d => d.total_revenue);

  if (dailyChartInstance) dailyChartInstance.destroy();

  dailyChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Revenue",
        data,
        borderColor: "#FF6B00",
        backgroundColor: (ctx) => {
          const chart = ctx.chart;
          const { ctx: canvasCtx, chartArea } = chart;
          if (!chartArea) return null;
          const gradient = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, "rgba(255,107,0,0.18)");
          gradient.addColorStop(1, "rgba(255,107,0,0)");
          return gradient;
        },
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: "#FF6B00",
        pointHoverBorderColor: "#fff",
        pointHoverBorderWidth: 2,
        fill: true,
        tension: 0.3,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          mode: "index",
          intersect: false,
          callbacks: {
            title: (items) => formatDayLabel(daily[items[0].dataIndex].order_date),
            label: (ctx) => [
              `Revenue: ${formatCurrency(ctx.parsed.y)}`,
              `Orders: ${formatNumber(daily[ctx.dataIndex].no_of_sales)}`,
            ],
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#6B7280", font: { size: 12 }, maxRotation: 0, autoSkip: true },
          border: { display: false }
        },
        y: {
          grid: { color: "#E5E7EB", tickColor: "#E5E7EB" },
          ticks: {
            color: "#6B7280",
            font: { size: 12 },
            callback: (val) => formatCurrencyCompact(val)
          },
          border: { display: false }
        }
      },
      interaction: { mode: "nearest", axis: "x", intersect: false }
    }
  });
}

// Monthly chart (§11)
function renderMonthlyChart(monthly) {
  const ctx = document.getElementById("monthlyChart");
  if (!ctx) return;

  const labels = monthly.map(m => monthName(m.month));
  const data = monthly.map(m => m.no_of_sales);

  if (monthlyChartInstance) monthlyChartInstance.destroy();

  monthlyChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Orders",
        data,
        borderColor: "#FF6B00",
        backgroundColor: (ctx) => {
          const chart = ctx.chart;
          const { ctx: canvasCtx, chartArea } = chart;
          if (!chartArea) return null;
          const gradient = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, "rgba(255,107,0,0.28)");
          gradient.addColorStop(1, "rgba(255,107,0,0.02)");
          return gradient;
        },
        borderWidth: 2.5,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: "#FF6B00",
        pointHoverBackgroundColor: "#FF6B00",
        pointHoverBorderColor: "#fff",
        pointHoverBorderWidth: 2,
        fill: true,
        tension: 0.3,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => `${items[0].label} ${monthly[items[0].dataIndex].year}`,
            label: (ctx) => `Sales: ${formatNumber(ctx.parsed.y)}`,
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#6B7280", font: { size: 12 } },
          border: { display: false }
        },
        y: {
          grid: { color: "#E5E7EB", tickColor: "#E5E7EB" },
          ticks: { color: "#6B7280", font: { size: 12 } },
          border: { display: false }
        }
      }
    }
  });
}

/* ==========================================================================
   Event handlers
   ========================================================================== */
async function handleDateChange(newDate) {
  if (!newDate || newDate === currentReportDate || refreshing) return;
  currentReportDate = newDate;
  await loadData();
}

async function handleRefresh() {
  await loadData();
}

function handleExport() {
  if (!currentData) return;
  const { leaderboard_metrics: lb } = currentData;
  // Rank must match the on-screen table, which is sorted by MTD revenue desc.
  const sortedLb = [...lb].sort((a, b) => (b.mtd_revenue || 0) - (a.mtd_revenue || 0));
  const totalMtd = sortedLb.reduce((s, r) => s + (r.mtd_revenue || 0), 0);

  const rows = sortedLb.map((rep, idx) => ({
    Rank: idx + 1,
    Representative: trimName(rep.sales_representative),
    "Today Orders": rep.today_sales ?? 0,
    "Today Revenue": +(rep.today_revenue ?? 0).toFixed(2),
    "MTD Orders": rep.mtd_sales,
    "MTD Revenue": +(rep.mtd_revenue).toFixed(2),
    AOV: +aov(rep.mtd_revenue, rep.mtd_sales).toFixed(2),
    "Contribution %": +contribution(rep.mtd_revenue, totalMtd).toFixed(2),
  }));

  exportToCsv(rows, `leaderboard-${currentReportDate}.csv`);
}

/* ==========================================================================
   Load data
   ========================================================================== */
async function loadData() {
  const errorBanner = document.getElementById("errorBanner");
  const refreshBtn = document.getElementById("refreshBtn");
  const refreshIcon = refreshBtn.querySelector(".icon-refresh");

  refreshing = true;
  refreshBtn.disabled = true;
  refreshIcon.classList.add("spinning");
  errorBanner.hidden = true;

  try {
    const { data } = await fetchSalesData(currentReportDate);
    currentData = data;
    render();
  } catch (err) {
    errorBanner.textContent = `⚠️ API Error: ${err.message}. Try refreshing or check your connection.`;
    errorBanner.hidden = false;
    console.error("fetchSalesData error:", err);
  } finally {
    refreshing = false;
    refreshBtn.disabled = false;
    refreshIcon.classList.remove("spinning");
  }
}

/* ==========================================================================
   Init
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  // Wire controls
  const dateInput = document.getElementById("dateInput");
  dateInput.value = currentReportDate;
  dateInput.min = MIN_REPORT_DATE;
  dateInput.max = MAX_REPORT_DATE;
  dateInput.addEventListener("change", (e) => handleDateChange(e.target.value));

  document.getElementById("refreshBtn").addEventListener("click", handleRefresh);
  document.getElementById("exportBtn").addEventListener("click", handleExport);

  // Initial load
  loadData();
});
