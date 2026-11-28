// The client portal example shown on Why Kwontified.
//
// It is a working model of the product, not live data: HTML, CSS and a small inline script drawn in
// the visual language of the Kwontified Client Portal mockups (Jordan's design artifact,
// https://claude.ai/artifact/4Fau4NpFZQrvPX5Y3auZP9), with a sample brand's figures. It shows two
// screens, kept deliberately sparse so they read at a glance:
//   1. Sales: four headline numbers, sales by day by channel, the top five Amazon products, one note.
//   2. Advertising: four headline numbers, ad spend against ad sales by week, each channel's spend,
//      ad sales, ROAS and TACoS, one note.
//
// How it works
//   - The Sales | Advertising switch is a radio group and CSS (:has), so it works without the script.
//     Both screens sit in the same grid cell and the one not chosen is hidden with visibility, so the
//     figure keeps the taller screen's height and the page below does not move when you switch.
//   - PORTAL_JS only switches on the CSV export of each screen's table. Without it the Export CSV
//     buttons stay hidden (with visibility, so nothing moves when they appear).
//   - It is real structure for assistive technology (headings, tables with captions and th scope,
//     each chart a role="img" with a text alternative). The side menu and the top search box are
//     decoration and are hidden from it.
//
// The example carries an "Illustrative example" tag and a caption, and is marked data-nosnippet so
// the sample figures are not quoted in search results as Kwontified's own.
//
// Every figure is derived below from one small set of invented base numbers (most of them the
// mockups' own sample figures), and check() stops the build if a total, a ratio or a date no longer
// follows from its parts. Change a base number and everything that depends on it follows.
//
// scripts/site-about.mjs calls portalSection() with its own section helpers and adds PORTAL_CSS to
// the page. Everything about the example, its script included, lives in this file.

const fail = (m) => { console.error("portal-example: " + m); process.exit(1); };
const check = (ok, m) => { if (!ok) fail("the sample figures no longer agree: " + m); };
const usd = (n) => (n < 0 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
const num = (n) => Math.round(n).toLocaleString("en-US");
const pct = (n, d = 1) => n.toFixed(d) + "%";
const chg = (n) => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(1) + "%";
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const r10 = (n) => Math.round(n / 10) * 10, r100 = (n) => Math.round(n / 100) * 100;
const near = (a, b, tol) => Math.abs(a - b) / b <= tol;

// ---- dates: the data is as of Oct 24, 2026; sales run Oct 1 to 23 --------------------------------
const DAYS = 23, PERIOD = "Oct 1 to 23, 2026", PRIOR = "Sep 1 to 23", ASOF = "Oct 24, 6:00 a.m. ET";
check(new Date(Date.UTC(2026, 9, 1)).getUTCDay() === 4, "the calendar (Oct 1, 2026 is a Thursday)");

// ---- the sample brand by channel, October to date --------------------------------------------------
const CH = [
  // sales and ad spend to date, ad-attributed sales, the October goal and the forecast to Oct 31
  { n: "Amazon", thru: "Oct 23", days: 23, sales: 908400, spend: 88350, adSales: 410828, goal: 1240000, fc: 1166100 },
  { n: "Walmart", thru: "Oct 22", days: 22, sales: 228100, spend: 18900, adSales: 66717, goal: 310000, fc: 323900 },
  { n: "Target Plus", thru: "Oct 22", days: 22, sales: 101600, spend: 7690, adSales: 24608, goal: 140000, fc: 144300 },
];
const ALL = { n: "All channels", sales: sum(CH, (c) => c.sales), spend: sum(CH, (c) => c.spend), adSales: sum(CH, (c) => c.adSales), goal: sum(CH, (c) => c.goal), fc: sum(CH, (c) => c.fc) };
const roas = (c) => c.adSales / c.spend, tacos = (c) => (100 * c.spend) / c.sales;
check(ALL.sales === 1238100 && ALL.spend === 114940 && ALL.adSales === 502153 && roas(ALL).toFixed(2) === "4.37" && tacos(ALL).toFixed(1) === "9.3", "channel totals");
check(ALL.goal === 1690000 && ALL.fc === 1634300 && ALL.goal - ALL.fc === 55700, "the October goal and forecast");
check(roas(CH[0]).toFixed(2) === "4.65" && tacos(CH[1]).toFixed(1) === "8.3", "the mockup's channel table");
// the same days last year (Oct 1 to 23, 2025), from the brand's history
const LAST_YEAR = 21.6;

// contribution by channel: sales less refunds, the marketplace's fees, promotions, fulfillment and ad
// spend (no product cost). Amazon and Walmart from their settlements; Target Plus from the weekly
// upload (Target's commission and refunds) and the brand's own 3PL invoices for shipping its orders.
const CCOSTS = [
  { refunds: 18500, referral: 133950, fulfillment: 109040, storage: 7410, promotions: 10360 },
  { refunds: 3650, referral: 34220, fulfillment: 31940, storage: 1060, promotions: 0 },
  { refunds: 1520, referral: 15240, fulfillment: 9860, storage: 0, promotions: 0 },
];
CH.forEach((c, i) => { c.contrib = c.sales - sum(Object.values(CCOSTS[i]), (v) => v) - c.spend; });
ALL.contrib = sum(CH, (c) => c.contrib);
check(CH[0].contrib === 540790 && CH[1].contrib === 138330 && CH[2].contrib === 67290 && ALL.contrib === 746410, "contribution by channel");
check(CH.every((c) => c.contrib / c.sales > 0.55 && c.contrib / c.sales < 0.7), "contribution shares in a plausible band");

// ---- sales by day, by channel: a weekly rhythm, Prime Big Deal Days on Oct 7 and 8, scaled to the totals
const DOW = [0.95, 1.05, 1.03, 1.0, 0.98, 0.97, 1.02]; // Sunday to Saturday
const BDD_EXTRA = 8220; // the deal's extra Amazon sales on each of the two days
// two Amazon listings are suppressed: the gift set from Oct 19 (listed Oct 1 to 18) and the mineral
// sunscreen, both sizes, from Oct 21 (listed Oct 1 to 20). Their sales fall only on the days they were
// listed; the rest of Amazon's sales run on every day.
const SUPP = [["Gift set", 67700, 18], ["Mineral sunscreen", 107100, 20]];
const wave = (n, w) => Array.from({ length: n }, (_, d) => DOW[(4 + d) % 7] * (1 + 0.004 * d) * (1 + w * Math.sin(d * 1.9)));
const spread = (total, raw, n) => { const t = sum(raw.slice(0, n), (x) => x); return raw.map((x, d) => (d < n ? (x * total) / t : 0)); };
function byDay(c, w, spike, parts = []) {
  const raw = wave(c.days, w), rest = c.sales - spike * 2 - sum(parts, (q) => q[1]);
  const listed = spread(rest, raw, c.days).map((x, d) => x + (spike && (d === 6 || d === 7) ? spike : 0));
  const v = listed.map((x, d) => r10(x + sum(parts, (q) => spread(q[1], raw, q[2])[d])));
  const big = v.indexOf(Math.max(...v)); v[big] += c.sales - sum(v, (x) => x);
  return { v, listed };
}
const AMZD = byDay(CH[0], 0.03, BDD_EXTRA, SUPP);
const DAILY = [AMZD.v, byDay(CH[1], 0.05, 0).v, byDay(CH[2], 0.06, 0).v];
check(DAILY.every((v, i) => sum(v, (x) => x) === CH[i].sales && v.length === CH[i].days), "sales by day against the channel totals");
// the forecast runs the rest of the month at the last seven days' level, by day of week. Amazon's
// leaves the two suppressed listings out until Amazon reinstates them, so it continues only what is listed.
const restOfMonth = (v) => { const lvl = sum(v.slice(-7), (x) => x) / 7; let t = 0; for (let d = v.length; d < 31; d++) t += lvl * DOW[(4 + d) % 7]; return t; };
check(CH.every((c, i) => c.fc === r100(c.sales + restOfMonth(i ? DAILY[i] : AMZD.listed))), "forecasts continue the last seven days (Amazon: the listings still live)");
const dayTotal = (d) => sum(DAILY, (v) => v[d] || 0);
const span = (a, b) => { let t = 0; for (let d = a; d <= b; d++) t += dayTotal(d); return t; };
const peak = Array.from({ length: DAYS }, (_, d) => d).reduce((m, d) => (dayTotal(d) > dayTotal(m) ? d : m), 0);
check(peak === 6 || peak === 7, "the best day falls in Prime Big Deal Days");

// ---- eight complete weeks, Aug 25 to Oct 19 (all channels, in thousands) ---------------------------
// The three October weeks come from the days above (contribution at each channel's October share of
// sales); Sep 29 and 30 run at September's daily rate. September is the comparison period.
const SEP = { sales: ALL.sales / 1.083, spend: ALL.spend / 1.084, roas: roas(ALL) / 1.017, contrib: ALL.contrib / 1.074 };
SEP.adSales = SEP.spend * SEP.roas;
const wk = (v) => (v / DAYS) * 7;
const chWeek = (a, b) => { let t = 0; for (let d = a; d <= b; d++) CH.forEach((c, i) => { t += (DAILY[i][d] || 0) * (c.contrib / c.sales); }); return t; };
const WK = {
  start: ["Aug 25", "Sep 1", "Sep 8", "Sep 15", "Sep 22", "Sep 29", "Oct 6", "Oct 13"],
  sales: [340, 345, 347, 352, 358, Math.round((span(0, 4) + (2 * SEP.sales) / DAYS) / 1000), Math.round(span(5, 11) / 1000), Math.round(span(12, 18) / 1000)],
  spend: [31.8, 32.0, 32.3, 32.6, 33.2, 33.9, 35.2, 34.8],
  roas: [4.24, 4.28, 4.3, 4.32, 4.33, 4.35, 4.39, 4.36],
  contrib: [207, 210, 211, 215, 218, 224, Math.round(chWeek(5, 11) / 1000), Math.round(chWeek(12, 18) / 1000)],
};
WK.adSales = WK.spend.map((s, i) => s * WK.roas[i]);
WK.tacos = WK.sales.map((s, i) => (100 * WK.spend[i]) / s);
const avg = (a, i, j) => sum(a.slice(i, j + 1), (x) => x) / (j - i + 1);
for (const k of ["sales", "spend", "contrib"]) {
  check(near(avg(WK[k], 1, 3) * 1000, wk(SEP[k]), 0.02), `the ${k} line in September`);
  // October's two full weeks run a little above the month's average: the suppressions from Oct 19 pull the last days down
  check(near(avg(WK[k], 6, 7) * 1000, wk(ALL[k]), 0.055), `the ${k} line in October`);
}
check(near(avg(WK.roas, 1, 3), SEP.roas, 0.01) && near(avg(WK.roas, 6, 7), roas(ALL), 0.01), "the ROAS line");
check(WK.start.length === 8 && Date.UTC(2026, 7, 25) + 7 * 7 * 864e5 === Date.UTC(2026, 9, 13), "the eight weeks start Aug 25 and end Oct 19");
// the change on the same days of September
const CHANGE = {
  sales: 100 * (ALL.sales / SEP.sales - 1), contrib: 100 * (ALL.contrib / SEP.contrib - 1), spend: 100 * (ALL.spend / SEP.spend - 1),
  adSales: 100 * (ALL.adSales / SEP.adSales - 1), roas: 100 * (roas(ALL) / SEP.roas - 1), tacos: tacos(ALL) - (100 * SEP.spend) / SEP.sales,
};
check(chg(CHANGE.sales) === "+8.3%" && chg(CHANGE.contrib) === "+7.4%" && chg(CHANGE.spend) === "+8.4%" && chg(CHANGE.roas) === "+1.7%" && chg(CHANGE.adSales) === "+10.2%" && Math.abs(CHANGE.tacos) < 0.05, "the changes on Sep 1 to 23");

// ---- Amazon products, Oct 1 to 23: sales, units, sessions, change on Sep 1 to 23 ---------------------
const PRODUCTS = [
  { n: "Retinol serum", sales: 129500, units: 3083, sess: 39025, chg: 9.8 },
  { n: "Gift set", sales: 67700, units: 1058, sess: 25190, chg: 38.5, listed: 18 },
  { n: "Mineral sunscreen", sales: 107100, units: 3825, sess: 56250, chg: -3.4, listed: 20 },
  { n: "Eye cream", sales: 54600, units: 1517, sess: 24869, chg: 1.7 },
  { n: "Vitamin C serum", sales: 262400, units: 6905, sess: 75880, chg: 14.2 },
  { n: "Night cream", sales: 169800, units: 3691, sess: 48566, chg: 6.1 },
  { n: "Foaming cleanser", sales: 75000, units: 4167, sess: 49607, chg: 2.2 },
];
const OTHER_SALES = 42300; // the other 24 Amazon products
check(sum(PRODUCTS, (p) => p.sales) + OTHER_SALES === CH[0].sales, "product sales against the Amazon total");
check(SUPP.every(([n, sl, ld]) => { const p = PRODUCTS.find((x) => x.n === n); return p.sales === sl && p.listed === ld; }) && PRODUCTS.filter((p) => p.listed).length === SUPP.length, "the suppressed products against Amazon's days");
const TOP = [...PRODUCTS].sort((a, b) => b.sales - a.sales).slice(0, 5);
const topShare = Math.round((100 * sum(TOP, (p) => p.sales)) / CH[0].sales);
check(TOP.length === 5 && TOP[0].n === "Vitamin C serum" && topShare === 82, "the top five Amazon products");

// ---- Amazon campaigns out of budget this month: daily budget, spend, ad sales, hours out of budget ---
const CAMPAIGNS = [
  ["Products keyword: retinol", 380, 8610, 44860, 30],
  ["Brands video: vitamin C", 280, 5870, 23832, 41],
  ["Products auto: all products", 190, 4330, 21000, 18],
].map(([n, day, spend, sales, hrs]) => ({ n, day, spend, sales, hrs }));
check(CAMPAIGNS.every((c) => c.spend <= c.day * DAYS) && sum(CAMPAIGNS, (c) => c.spend) < CH[0].spend && sum(CAMPAIGNS, (c) => c.sales) < CH[0].adSales, "campaigns within their budgets and the Amazon totals");
const cappedHrs = sum(CAMPAIGNS, (c) => c.hrs);
check(cappedHrs === 89, "hours out of budget");

// ---- drawing helpers ---------------------------------------------------------------------------------
const WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// a small line for eight weekly values: the mockups' blue, a dot on the latest week. It stretches
// to the room it has; the strokes do not scale, so the dot stays round.
function spark(v) {
  const W = 92, H = 30, pad = 4, lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
  const pts = v.map((y, i) => [pad + (i * (W - 2 * pad)) / (v.length - 1), H - pad - ((y - lo) / sp) * (H - 2 * pad)]);
  const d = pts.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" "), last = pts[pts.length - 1].map((n) => n.toFixed(1));
  return `<svg class="kq-pt-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="#00618D" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M${last[0]} ${last[1]}h0" stroke="#FFFFFF" stroke-width="12" vector-effect="non-scaling-stroke"/><path d="M${last[0]} ${last[1]}h0" stroke-width="8" vector-effect="non-scaling-stroke"/></svg>`;
}
// sales to date and the forecast against the goal: the bar runs to 110% of goal
function goalBar(c) {
  const w = (v) => ((100 * v) / c.goal / 1.1).toFixed(1);
  return `<span class="kq-pt-gb" aria-hidden="true"><i class="f" style="width:${w(c.fc)}%"></i><i class="a" style="width:${w(c.sales)}%"></i><i class="g" style="left:${(100 / 1.1).toFixed(1)}%"></i></span>`;
}

// the side menu's icons (16px, 1.5px strokes)
const svg = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  bars: svg('<path d="M3.5 13V8M8 13V3M12.5 13V6"/>'),
  horn: svg('<path d="M2.5 6.5v3h2.5l5 3v-9l-5 3z"/><path d="M12.5 6.5a2 2 0 0 1 0 3"/>'),
  list: svg('<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01"/>'),
  box: svg('<path d="M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11z"/><path d="M2.5 5 8 7.5 13.5 5M8 7.5v6"/>'),
  doc: svg('<path d="M4 2.5h5.5L12 5v8.5H4z"/><path d="M9.5 2.5V5H12M6 8.5h4M6 11h4"/>'),
  chat: svg('<path d="M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z"/>'),
  gear: svg('<circle cx="8" cy="8" r="2"/><path d="M8 2.5v1.6M8 11.9v1.6M2.5 8h1.6M11.9 8h1.6M4.1 4.1l1.1 1.1M10.8 10.8l1.1 1.1M4.1 11.9l1.1-1.1M10.8 5.2l1.1-1.1"/>'),
};
const SEARCH = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5l3 3" stroke-linecap="round"/></svg>';

// a headline number: label, value, an optional small picture beside it, one line under it
const kpi = (label, value, sub, pic = "") => `<li><p class="kl">${label}</p><div class="kr"><p class="kv">${value}</p>${pic}</div><p class="kd">${sub}</p></li>`;
const delta = (n, text = n >= 0 ? "pos" : "neg") => `<span class="${text}">${chg(n)}</span> vs ${PRIOR}`;
// a table inside its own scroll region, so a narrow screen scrolls it sideways with every column kept.
// Each header and cell carries its CSV value (data-h, data-c), so the export is not scraped from formatted text
const table = (id, caption, file, head, rows) => `<div class="kq-pt-scroll" role="region" aria-labelledby="${id}-c" tabindex="0"><table id="${id}" data-file="${file}"><caption id="${id}-c" class="sr">${caption}</caption><thead><tr>${head.map(([l, h], i) => `<th scope="col"${i ? ' class="num"' : ""} data-h="${h}">${l}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
const cell = (v, shown, cls = "num") => `<td class="${cls}" data-c="${v}">${shown}</td>`;
const card = (title, legend, body, csv = "") => `<div class="kq-pt-card"><div class="kq-pt-chead"><h4 class="kq-pt-h2">${title}</h4>${legend}${csv ? `<button type="button" class="kq-pt-btn js" data-csv="${csv}" disabled>Export CSV</button>` : ""}</div>${body}${csv ? `<p class="kq-pt-say" role="status"></p>` : ""}</div>`;
const legend = (items) => `<p class="kq-pt-leg" aria-hidden="true">${items.map(([cls, t]) => `<span><i class="${cls}"></i>${t}</span>`).join("")}</p>`;
// a bar chart: y-axis ticks, the columns, labels under them; the whole is one image with a text alternative
const chart = (alt, max, ticks, cols, labels, cls) => `<div class="kq-pt-chart ${cls}" role="img" aria-label="${alt}"><div class="kq-pt-plot"><span class="ax">${ticks.map((t) => `<span style="bottom:${((100 * t) / max).toFixed(1)}%"><small>${t ? t / 1000 + "K" : "0"}</small></span>`).join("")}</span><span class="cols">${cols}</span></div><p class="xl">${labels}</p></div>`;
const h = (v, max) => ((100 * v) / max).toFixed(2) + "%";

export function portalSection({ section, two, H2, P }) {
  const NAV = [["Sales", "bars", "n1"], ["Advertising", "horn", "n2"], ["Products", "list"], ["Inventory", "box"], ["Reports", "doc"], ["Call notes", "chat"], ["Settings", "gear"]];
  const side = `<div class="kq-pt-side" aria-hidden="true"><p class="kq-pt-brand"><b>KWONTIFIED</b><span>Client portal</span></p>${NAV.map(([label, icon, cls]) => `<p class="kq-pt-nv${cls ? " " + cls : ""}">${ICON[icon]}<span>${label}</span></p>`).join("")}<p class="kq-pt-usr"><i>SU</i><span>Sample user</span></p></div>`;
  const top = `<div class="kq-pt-top"><p class="kq-pt-search" aria-hidden="true">${SEARCH}Search products and reports</p><p class="kq-pt-tag">Illustrative example</p><p class="kq-pt-scope">Sample<span class="xw"> skincare</span> brand</p></div>`;
  const head = (n, title) => `<div class="kq-pt-trow"><h3 class="kq-pt-h1" id="kq-pt-h${n}">${title}</h3><div class="kq-pt-hd"><p class="kq-pt-asof">Data as of ${ASOF}</p><p class="kq-pt-per">${PERIOD}</p></div></div>`;

  // ---- screen 1: Sales -------------------------------------------------------------------------------
  const salesKpis = `<ul class="kq-pt-kpis">${[
    kpi("Total sales", usd(ALL.sales), delta(CHANGE.sales), spark(WK.sales)),
    kpi("Against last year", chg(LAST_YEAR), "vs Oct 1 to 23, 2025"),
    kpi("Forecast to Oct 31", usd(ALL.fc), `${pct((100 * ALL.fc) / ALL.goal)} of the ${usd(ALL.goal)} goal`, goalBar(ALL)),
    kpi("Contribution", usd(ALL.contrib), delta(CHANGE.contrib), spark(WK.contrib)),
  ].join("")}</ul>`;
  const MAXD = 75000, CHC = ["c0", "c1", "c2"];
  check(Math.max(...Array.from({ length: DAYS }, (_, d) => dayTotal(d))) < MAXD, "the sales by day scale");
  const dayCols = Array.from({ length: DAYS }, (_, d) => `<span class="col">${DAILY.map((v, i) => (v[d] ? `<i class="${CHC[i]}" style="height:${h(v[d], MAXD)}"></i>` : "")).join("")}</span>`).join("");
  const dayAlt = `Sales by day and channel, ${PERIOD}: ${CH.map((c) => `${c.n} ${usd(c.sales)} to ${c.thru}`).join(", ")}. The best day was Oct ${peak + 1}, ${usd(dayTotal(peak))}, during Prime Big Deal Days.`;
  const salesChart = card("Sales by day", legend(CH.map((c, i) => [CHC[i], c.n])),
    chart(dayAlt, MAXD, [0, 25000, 50000, 75000], dayCols, "<small>Oct 1</small><small>Oct 12</small><small>Oct 23</small>", "kq-pt-days"));
  const salesTable = card("Top products on Amazon", "", table("kq-pt-prod", `Top five Amazon products, ${PERIOD}`, "top-products",
    [["Product", "Product"], ["Sales", "Sales (USD)"], ["Units", "Units"], [`Change<small>vs ${PRIOR}</small>`, `Change vs ${PRIOR} (%)`], ["Conversion", "Conversion (%)"]],
    TOP.map((p) => `<tr><th scope="row">${p.n}</th>${cell(p.sales, usd(p.sales))}${cell(p.units, num(p.units))}${cell(p.chg.toFixed(1), `<span class="${p.chg >= 0 ? "pos" : "neg"}">${chg(p.chg)}</span>`)}${cell(((100 * p.units) / p.sess).toFixed(1), pct((100 * p.units) / p.sess))}</tr>`).join("")), "kq-pt-prod");
  const supp = PRODUCTS.filter((p) => p.listed).map((p) => p.n.toLowerCase());
  const salesNote = `${cap(WORD[supp.length])} Amazon listings, the ${supp.join(" and the ")}, are suppressed. The forecast leaves them out until Amazon reinstates them.`;
  const sales = `<section class="kq-pt-sheet kq-pt-v1" aria-labelledby="kq-pt-h1">${head(1, "Sales")}
${salesKpis}
<div class="kq-pt-cols">${salesChart}${salesTable}</div>
<p class="kq-pt-note">${salesNote}</p></section>`;

  // ---- screen 2: Advertising -------------------------------------------------------------------------
  const tacosSub = Math.abs(CHANGE.tacos) < 0.05 ? `Unchanged vs ${PRIOR}` : `${CHANGE.tacos > 0 ? "+" : "−"}${Math.abs(CHANGE.tacos).toFixed(1)} pts vs ${PRIOR}`;
  const adKpis = `<ul class="kq-pt-kpis">${[
    kpi("Ad spend", usd(ALL.spend), delta(CHANGE.spend, "mut"), spark(WK.spend)),
    kpi("Ad sales", usd(ALL.adSales), delta(CHANGE.adSales), spark(WK.adSales)),
    kpi("ROAS", roas(ALL).toFixed(2) + "x", delta(CHANGE.roas), spark(WK.roas)),
    kpi("TACoS", pct(tacos(ALL)), tacosSub),
  ].join("")}</ul>`;
  const MAXW = 160000;
  check(Math.max(...WK.adSales) * 1000 < MAXW, "the ad chart scale");
  const wkCols = WK.spend.map((s, i) => `<span class="col"><i class="c0" style="height:${h(s * 1000, MAXW)}"></i><i class="c2" style="height:${h(WK.adSales[i] * 1000, MAXW)}"></i></span>`).join("");
  const k = (v) => usd(r100(v * 1000));
  const wkAlt = `Ad spend and ad sales by week, Aug 25 to Oct 19, all channels: spend went from ${k(WK.spend[0])} to ${k(WK.spend[7])} a week and ad sales from ${k(WK.adSales[0])} to ${k(WK.adSales[7])}, a ROAS of ${WK.roas[0].toFixed(2)}x to ${WK.roas[7].toFixed(2)}x.`;
  const adChart = card("Ad spend and ad sales by week", legend([["c0", "Ad spend"], ["c2", "Ad sales"]]),
    chart(wkAlt, MAXW, [0, 50000, 100000, 150000], wkCols, WK.start.map((s) => `<small>${s}</small>`).join(""), "kq-pt-weeks"));
  const adRow = (c, tot) => `<tr${tot ? ' class="tot"' : ""}><th scope="row">${c.n}</th>${cell(c.spend, usd(c.spend))}${cell(c.adSales, usd(c.adSales))}${cell(roas(c).toFixed(2), roas(c).toFixed(2) + "x")}${cell(tacos(c).toFixed(1), pct(tacos(c)))}</tr>`;
  const adTable = card("By channel", "", table("kq-pt-ads", `Advertising by channel, ${PERIOD}`, "advertising-by-channel",
    [["Channel", "Channel"], ["Ad spend", "Ad spend (USD)"], ["Ad sales", "Ad sales (USD)"], ["ROAS", "ROAS"], ["TACoS", "TACoS (%)"]],
    CH.map((c) => adRow(c)).join("") + adRow(ALL, true)), "kq-pt-ads");
  const adNote = `${cap(WORD[CAMPAIGNS.length])} Amazon campaigns ran out of daily budget for a combined ${cappedHrs} hours this month. Your team recommends raising their caps for Oct 25 to 31.`;
  const ads = `<section class="kq-pt-sheet kq-pt-v2" aria-labelledby="kq-pt-h2">${head(2, "Advertising")}
${adKpis}
<div class="kq-pt-cols">${adChart}${adTable}</div>
<p class="kq-pt-note">${adNote}<small class="kq-pt-who">Retail Media and Advertising · Decide by Oct 24</small></p></section>`;

  const sw = `<div class="kq-pt-sw" role="radiogroup" aria-labelledby="kq-pt-swl"><span id="kq-pt-swl">Show</span><span class="o"><input type="radio" name="kq-pt-view" id="kq-pt-v1" checked><label for="kq-pt-v1">Sales</label></span><span class="o"><input type="radio" name="kq-pt-view" id="kq-pt-v2"><label for="kq-pt-v2">Advertising</label></span></div>`;

  return section("portal", "portal", "#F8F6F1", two(
    `<h2 id="portal-title" style="${H2}">The client portal</h2>`,
    `<p style="${P}">Every dashboard, report, forecast, call note and open task for your account is in one place, and you see the same numbers we do. The example below shows two of its screens, Sales and Advertising. Every table exports to CSV.</p><p style="margin: 16px 0 0"><a href="/client-sign-in" style="color: #102A4C">Client sign-in</a></p>`,
  ) + `<figure class="kq-pt-fig">${sw}<div class="kq-pt" data-nosnippet>
${side}
<div class="kq-pt-main">${top}<div class="kq-pt-views">${sales}
${ads}</div></div></div><figcaption>An illustrative example of two portal screens, with a sample brand’s figures. It does not show a client’s data.<span class="js"> Try the switch and the CSV export.</span></figcaption><script>${PORTAL_JS}</script></figure>
<ul class="kq-pt-points"><li><strong>The month against goal</strong>Sales to date, the forecast and the goal for each channel, then the decisions waiting for you.</li><li><strong>The item behind each number</strong>The product, campaign, search term or shipment, with its next step, who has it and when.</li><li><strong>Dated to the source</strong>Every page says how fresh each source is, and says so when a source is missing.</li></ul>`);
}

// Switches the example on: the CSV export of each table. Written for old browsers on purpose (no
// arrow functions), and it touches nothing outside the figure.
const PORTAL_JS = String.raw`(function(){var f=document.querySelector('.kq-pt-fig');if(!f||!f.querySelector||!document.addEventListener)return;
function all(s,r){return [].slice.call((r||f).querySelectorAll(s))}
function q(s){return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function val(c,a){var d=c.getAttribute(a);return d!==null?d:c.textContent.replace(/\s+/g,' ').replace(/^ | $/g,'')}
function csv(t){var out=[all('thead th',t).map(function(c){return val(c,'data-h')})];
all('tbody tr',t).forEach(function(r){out.push([].map.call(r.cells,function(c){return val(c,'data-c')}))});
return out.map(function(r){return r.map(q).join(',')}).join('\r\n')+'\r\n'}
all('[data-csv]').forEach(function(b){b.addEventListener('click',function(){var t=document.getElementById(b.getAttribute('data-csv'));if(!t)return;
var name='sample-brand-'+t.getAttribute('data-file')+'.csv',data='﻿'+csv(t),a=document.createElement('a'),say=b.parentNode.parentNode.querySelector('.kq-pt-say');
try{a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}))}catch(e){a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(data)}
a.download=name;a.style.display='none';f.appendChild(a);a.click();setTimeout(function(){f.removeChild(a)},0);
if(say)say.textContent='Downloaded '+name+', '+t.tBodies[0].rows.length+' rows'})});
all('button[disabled]').forEach(function(b){b.disabled=false});f.className+=' is-live'})();`;

export const PORTAL_CSS = String.raw`/* the client portal example, in the portal mockups' colours, at a larger type size than the mockups */
/* the example is far down the page: the browser skips laying it out until it comes near the screen, holding its measured height */
.kq-pt-fig{margin:clamp(32px,4vw,56px) 0 0;contain:layout style}
.kq-pt{content-visibility:auto;contain-intrinsic-block-size:auto 752px}
.kq-pt-sw{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 16px;font-size:16px;color:#262524}
.kq-pt-sw>span:first-child{margin-right:6px}
.kq-pt-sw .o{position:relative;display:inline-flex}
.kq-pt-sw input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.kq-pt-sw label{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border:1px solid #9FB0C3;border-radius:999px;background:#FDFCFA;color:#262524;cursor:pointer}
.kq-pt-sw input:hover+label{border-color:#102A4C;color:#102A4C}
.kq-pt-sw input:checked+label{background:#102A4C;border-color:#102A4C;color:#F8F6F1;font-weight:500}
.kq-pt-sw input:focus-visible+label{outline:3px solid #00618D;outline-offset:2px}
.kq-pt{--border:#E3E8EB;--rule:#EEF1F3;--muted:#5F6368;--acc:#00618D;display:grid;grid-template-columns:196px minmax(0,1fr);background:#EEF2F4;border:1px solid #DCE3E8;border-radius:14px;box-shadow:0 30px 60px -28px rgba(10,28,54,.35),0 2px 6px rgba(10,28,54,.06);font-size:15px;line-height:22px;color:#262524;text-align:left;overflow:hidden}
.kq-pt p,.kq-pt ul,.kq-pt h3,.kq-pt h4{margin:0}.kq-pt h3,.kq-pt h4{font-family:inherit;color:inherit;letter-spacing:normal;text-transform:none}.kq-pt ul{padding:0;list-style:none}.kq-pt *{box-sizing:border-box}
.kq-pt b,.kq-pt strong{font-weight:500}
.kq-pt small{font-size:14px;color:var(--muted)}
.kq-pt .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.kq-pt button{font:inherit;color:inherit;margin:0;padding:0;border:0;background:none;text-align:inherit;cursor:pointer}
.kq-pt button:disabled{cursor:default}
.kq-pt-fig:not(.is-live) .js{visibility:hidden}
.kq-pt button:focus-visible,.kq-pt-scroll:focus-visible{outline:3px solid var(--acc);outline-offset:2px;border-radius:4px}
/* the side menu and the top bar (decoration) */
.kq-pt-side{padding:16px 12px;display:flex;flex-direction:column;gap:2px}
.kq-pt-brand{display:flex;flex-direction:column;gap:2px;padding:6px 10px 0;margin-bottom:18px!important}
.kq-pt-brand b{font-weight:500;font-size:12px;line-height:16px;letter-spacing:.24em;color:#102A4C}.kq-pt-brand span{font-size:14px;line-height:18px;color:var(--muted)}
.kq-pt-nv{display:flex;align-items:center;gap:10px;height:38px;padding:0 10px;border-radius:8px;color:var(--muted);white-space:nowrap}
.kq-pt-nv svg{flex:none;color:#6B7378}
.kq-pt-nv.n1{background:#DDE5EA;color:#102A4C;font-weight:500}
.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-nv.n1{background:none;color:var(--muted);font-weight:400}
.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-nv.n2{background:#DDE5EA;color:#102A4C;font-weight:500}
.kq-pt-usr{margin-top:auto!important;display:flex;align-items:center;gap:10px;padding:16px 10px 0}
.kq-pt-usr i{width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:500;background:#102A4C;color:#F8F6F1}
.kq-pt-main{min-width:0;display:flex;flex-direction:column}
.kq-pt-top{display:flex;align-items:center;gap:12px;height:60px;padding:0 16px 0 0}
.kq-pt-search{flex:0 1 380px;display:flex;align-items:center;gap:8px;height:36px;padding:0 12px;margin-right:auto!important;background:#FFFFFF;border:1px solid #CFD5D9;border-radius:8px;color:#6B6B6B;white-space:nowrap;overflow:hidden}
.kq-pt-tag{padding:3px 12px;border-radius:999px;background:#102A4C;color:#DCBF85;font-size:14px;font-weight:500;white-space:nowrap}
.kq-pt-scope{display:inline-block;height:36px;line-height:34px;padding:0 12px;border:1px solid #CFD5D9;border-radius:8px;background:#FFFFFF;white-space:nowrap}
/* the two screens share one grid cell: the one not chosen is hidden, so the figure keeps its height */
.kq-pt-views{flex:1;display:grid;grid-template-columns:minmax(0,1fr);min-width:0}
.kq-pt-sheet{grid-area:1/1;background:#FFFFFF;border:1px solid var(--border);border-radius:16px;margin:0 10px 10px 0;padding:28px 32px 28px;min-width:0}
.kq-pt-v2,.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-v1{visibility:hidden}
.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-v2{visibility:visible}
@supports not selector(:has(a)){.kq-pt-sw{display:none}}
.kq-pt-trow{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 24px}
.kq-pt-h1{font-size:26px;line-height:32px;font-weight:600;letter-spacing:-.01em;color:#102A4C}
.kq-pt-hd{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px}.kq-pt-asof{font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-per{display:inline-flex;align-items:center;height:32px;padding:0 14px;border-radius:999px;background:#EEF2F4;color:#3D4449;white-space:nowrap}
/* headline numbers */
.kq-pt-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:24px!important}
.kq-pt-kpis>li{padding:18px 20px 18px;border:1px solid var(--border);border-radius:10px;min-width:0}
.kq-pt .kl{color:var(--muted);white-space:nowrap}
.kq-pt .kr{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin-top:4px}
.kq-pt .kv{font-size:30px;line-height:38px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;font-variant-numeric:tabular-nums;color:#102A4C}
.kq-pt .kd{margin-top:4px;font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-spark{flex:1 1 30px;min-width:0;max-width:84px;height:30px;overflow:visible}
.kq-pt-gb{position:relative;flex:1 1 40px;max-width:84px;height:8px;border-radius:4px;background:#EEF2F4}
.kq-pt-gb i{position:absolute;top:0;bottom:0;left:0;border-radius:4px}
.kq-pt-gb .f{background:#99C0D1}.kq-pt-gb .a{background:#00618D}
.kq-pt-gb .g{top:-4px;bottom:-4px;width:2px;margin-left:-1px;border-radius:0;background:#262524}
.kq-pt .pos{color:#247B50}.kq-pt .neg{color:#B42126}.kq-pt .mut{color:#3D4449}
/* the chart and the table */
.kq-pt-cols{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px;margin-top:12px;align-items:stretch}
.kq-pt-card{border:1px solid var(--border);border-radius:10px;padding:18px 22px 16px;min-width:0}
.kq-pt-chead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 16px;min-height:36px}
.kq-pt-h2{font-size:17px;line-height:24px;font-weight:600;margin-right:auto!important}
.kq-pt-leg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-leg>span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.kq-pt-leg i{width:12px;height:12px;border-radius:3px}
.kq-pt .c0{background:#00618D}.kq-pt .c1{background:#4D8FB0}.kq-pt .c2{background:#99C0D1}
.kq-pt .kq-pt-btn{position:relative;display:inline-flex;align-items:center;height:36px;padding:0 14px;border:1px solid #CFD5D9;border-radius:8px;background:#FFFFFF;white-space:nowrap;font-size:14px}
.kq-pt .kq-pt-btn::after{content:"";position:absolute;inset:-4px 0}
.kq-pt-fig.is-live .kq-pt-btn:hover{border-color:#8A9399}
.kq-pt-say{min-height:20px;margin-top:6px!important;font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-chart{margin-top:18px}
.kq-pt-plot{position:relative;height:190px;margin-left:36px}
.kq-pt-plot .ax{position:absolute;left:-36px;right:0;top:0;bottom:0}
.kq-pt-plot .ax>span{position:absolute;left:36px;right:0;border-top:1px solid #E6EBEE}
.kq-pt-plot .ax small{position:absolute;left:-36px;top:-10px;width:30px;text-align:right;line-height:20px;font-size:13px}
.kq-pt-plot .cols{position:absolute;inset:0;display:flex;align-items:flex-end;gap:3px}
.kq-pt-plot .col{position:relative;flex:1 1 0;height:100%;display:flex;align-items:flex-end;justify-content:center;gap:3px}
.kq-pt-days .col{flex-direction:column-reverse;align-items:stretch;justify-content:flex-start;gap:2px;max-width:22px;margin:0 auto}
.kq-pt-days .col>i{display:block;min-height:1px}.kq-pt-days .col>i:last-child{border-radius:3px 3px 0 0}
.kq-pt-weeks .cols{gap:12px}.kq-pt-weeks .col>i{display:block;width:min(18px,42%);border-radius:3px 3px 0 0}
.kq-pt .xl{display:flex;justify-content:space-between;margin:6px 0 0 36px!important}
.kq-pt .xl small{font-size:13px;line-height:18px;white-space:nowrap}
.kq-pt-weeks .xl{gap:12px}.kq-pt-weeks .xl small{flex:1 1 0;text-align:center}
.kq-pt-scroll{overflow-x:auto;min-width:0;margin-top:10px}
.kq-pt table{width:100%;border-collapse:collapse;line-height:20px}
.kq-pt th,.kq-pt td{padding:10px 8px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:middle;font-weight:400;white-space:nowrap}
.kq-pt th:first-child,.kq-pt td:first-child{padding-left:0}.kq-pt th:last-child,.kq-pt td:last-child{padding-right:0}
.kq-pt thead th{padding-top:4px;vertical-align:bottom;font-size:14px;line-height:18px;color:var(--muted);border-bottom-color:var(--border)}
.kq-pt tbody th{font-weight:500}
.kq-pt .num{text-align:right;font-variant-numeric:tabular-nums}
.kq-pt tr.tot th,.kq-pt tr.tot td{border-bottom:0;font-weight:500}
.kq-pt-note{margin-top:16px!important;color:#3D4449}.kq-pt-note .kq-pt-who{display:block;margin-top:2px}.kq-pt thead th small{display:block;font-size:13px;line-height:16px}
.kq-pt-fig figcaption{margin-top:14px;font-size:15px;color:#626366}
.kq-pt-points{list-style:none;margin:28px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:16px 32px;font-size:17px;line-height:1.5}
.kq-pt-points li{padding-top:14px;border-top:2px solid #102A4C}
.kq-pt-points strong{display:block;font-weight:500;color:#102A4C}
@media (max-width:1180px){.kq-pt-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kq-pt-cols{grid-template-columns:minmax(0,1fr)}.kq-pt{contain-intrinsic-block-size:auto 1210px}}
@media (max-width:900px){.kq-pt{grid-template-columns:minmax(0,1fr)}.kq-pt-side{display:none}.kq-pt-top{padding:0 12px}.kq-pt-sheet{margin:0 8px 8px}}
@media (max-width:760px){.kq-pt-search{display:none}.kq-pt-top{justify-content:space-between;height:56px}
.kq-pt-sheet{padding:20px 16px}.kq-pt-h1{font-size:24px}.kq-pt-kpis{gap:8px;margin-top:16px!important}.kq-pt .kv{font-size:26px;line-height:34px}
.kq-pt-kpis>li{padding:12px 16px}.kq-pt .kr{margin-top:2px;min-height:36px}.kq-pt .kd{margin-top:2px}
.kq-pt-card{padding:16px}.kq-pt-plot{height:160px}.kq-pt-weeks .cols{gap:6px}.kq-pt-weeks .xl small{flex:none;display:none}.kq-pt-weeks .xl small:first-child,.kq-pt-weeks .xl small:last-child{display:block}
.kq-pt-scroll table{min-width:420px}.kq-pt tbody th{position:sticky;left:0;z-index:1;background:#FFFFFF;padding-right:12px;box-shadow:1px 0 0 var(--rule)}
.kq-pt-sw{font-size:15px}}
@media (max-width:560px){.kq-pt-kpis{grid-template-columns:minmax(0,1fr)}.kq-pt{contain-intrinsic-block-size:auto 1460px}}
@media (max-width:360px){.kq-pt-scope .xw{display:none}.kq-pt-sheet{padding:18px 12px}.kq-pt-card{padding:14px 12px}}
@media (forced-colors:active){.kq-pt-gb,.kq-pt-gb i,.kq-pt-plot .col>i,.kq-pt-leg i{forced-color-adjust:none}}
/* end of the client portal example */
`;
