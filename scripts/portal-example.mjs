// The client portal example shown on Why Kwontified.
//
// It is a working model of the product, not live data: HTML, CSS and a small inline script drawn in
// the visual language of the Kwontified Client Portal mockups (Jordan's design artifact,
// https://claude.ai/artifact/4Fau4NpFZQrvPX5Y3auZP9), with a sample brand's figures. Three screens at
// medium density, with less text than the mockups:
//   1. Sales: four headline numbers, sales by day by channel with the month-end forecast, the forecast
//      against goal by channel, the Amazon products table, one recommendation.
//   2. Advertising: four headline numbers, ad spend against ad sales by week with ROAS, Amazon spend by
//      ad type, the Sponsored ads campaigns with a type filter and budget status, one recommendation.
//   3. Operations (inventory and orders): four headline numbers, weeks of cover by product, orders by
//      fulfilment status and channel, the inventory table, inbound shipments, one recommendation.
//
// How it works
//   - The Sales | Advertising | Operations switch and the campaign type filter are radio groups and
//     CSS (:has), so they work without the script. The three screens sit in one grid cell and the two
//     not chosen are hidden with visibility, so the figure keeps the tallest screen's height and the
//     page below does not move when you switch.
//   - PORTAL_JS only switches on the CSV export of each screen's main table. Without it the Export CSV
//     buttons stay hidden (with visibility, so nothing moves when they appear).
//   - It is real structure for assistive technology (headings, tables with captions and th scope,
//     each chart a role="img" with a text alternative). The side menu, the top search box and the
//     period control (Month to date | Quarter to date, illustrative) are decoration, hidden from it.
//
// The example carries an "Illustrative example" tag and a caption, and is marked data-nosnippet so
// the sample figures are not quoted in search results as Kwontified's own.
//
// Every figure is derived below from one small set of invented base numbers (most of them the
// mockups' own sample figures), and check() stops the build if a total, a ratio or a date no longer
// follows from its parts. Change a base number and everything that depends on it follows. The
// contain-intrinsic-block-size placeholders in PORTAL_CSS are the frame's measured heights: measure
// again after any change.
//
// scripts/site-about.mjs calls portalSection() with its own section helpers and adds PORTAL_CSS to
// the page. Everything about the example, its script included, lives in this file.

const fail = (m) => { console.error("portal-example: " + m); process.exit(1); };
const check = (ok, m) => { if (!ok) fail("the sample figures no longer agree: " + m); };
const usd = (n) => (n < 0 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
const usd2 = (n) => "$" + n.toFixed(2);
const num = (n) => Math.round(n).toLocaleString("en-US");
const pct = (n, d = 1) => n.toFixed(d) + "%";
const chg = (n) => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(1) + "%";
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const r10 = (n) => Math.round(n / 10) * 10, r100 = (n) => Math.round(n / 100) * 100;
const near = (a, b, tol) => Math.abs(a - b) / b <= tol;
const WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---- dates: the data is as of Oct 24, 2026; sales run Oct 1 to 23 --------------------------------
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const D0 = Date.UTC(2026, 9, 24);
const date = (days) => { const d = new Date(D0 + Math.floor(days) * 864e5); return MON[d.getUTCMonth()] + " " + d.getUTCDate(); };
const yr = (m) => (MON.indexOf(m) < 7 ? 2027 : 2026); // a month before August is next year
const dayOf = (md) => { const [m, d] = md.split(" "); return Math.round((Date.UTC(yr(m), MON.indexOf(m), +d) - D0) / 864e5); };
const DAYS = 23, PERIOD = "Oct 1 to 23, 2026", PRIOR = "Sep 1 to 23", ASOF = "Oct 24, 6:00 a.m. ET";
const LEAD_WEEKS = 5, SAFETY_WEEKS = 1, COVER = [8, 12];
check(new Date(Date.UTC(2026, 9, 1)).getUTCDay() === 4 && date(0) === "Oct 24" && date(8) === "Nov 1", "the calendar");

// ---- the sample brand by channel, October to date --------------------------------------------------
const CH = [
  // sales and ad spend to date, ad-attributed sales, the October goal and the forecast to Oct 31
  { n: "Amazon", thru: "Oct 23", days: 23, sales: 908400, spend: 88350, adSales: 410828, goal: 1240000, fc: 1166100 },
  { n: "Walmart", thru: "Oct 22", days: 22, sales: 228100, spend: 18900, adSales: 66717, goal: 310000, fc: 323900 },
  { n: "Target Plus", thru: "Oct 22", days: 22, sales: 101600, spend: 7690, adSales: 24608, goal: 140000, fc: 144300 },
];
const ALL = { n: "All channels", sales: sum(CH, (c) => c.sales), spend: sum(CH, (c) => c.spend), adSales: sum(CH, (c) => c.adSales), goal: sum(CH, (c) => c.goal), fc: sum(CH, (c) => c.fc) };
const AMZ = CH[0];
const roas = (c) => c.adSales / c.spend, tacos = (c) => (100 * c.spend) / c.sales;
check(ALL.sales === 1238100 && ALL.spend === 114940 && ALL.adSales === 502153 && roas(ALL).toFixed(2) === "4.37" && tacos(ALL).toFixed(1) === "9.3", "channel totals");
check(ALL.goal === 1690000 && ALL.fc === 1634300 && ALL.goal - ALL.fc === 55700 && AMZ.goal - AMZ.fc === 73900, "the October goal and forecast");
check(roas(AMZ).toFixed(2) === "4.65" && tacos(CH[1]).toFixed(1) === "8.3", "the mockup's channel table");
const LAST_YEAR = 21.6; // the same days last year (Oct 1 to 23, 2025), from the brand's history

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
const AMZD = byDay(AMZ, 0.03, BDD_EXTRA, SUPP);
const DAILY = [AMZD.v, byDay(CH[1], 0.05, 0).v, byDay(CH[2], 0.06, 0).v];
check(DAILY.every((v, i) => sum(v, (x) => x) === CH[i].sales && v.length === CH[i].days), "sales by day against the channel totals");
// the forecast runs the rest of the month at the last seven days' level, by day of week. Amazon's
// leaves the two suppressed listings out until Amazon reinstates them, so it continues only what is listed.
const level = (i) => sum((i ? DAILY[i] : AMZD.listed).slice(-7), (x) => x) / 7;
const ahead = CH.map((c, i) => Array.from({ length: 31 }, (_, d) => (d < c.days ? 0 : level(i) * DOW[(4 + d) % 7])));
check(CH.every((c, i) => c.fc === r100(c.sales + sum(ahead[i], (x) => x))), "forecasts continue the last seven days (Amazon: the listings still live)");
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

// ---- orders, Oct 1 to 23: each channel's average order value (from its order reports) --------------
// Orders are sales ÷ the average order value. Processing: about half the last reported day's orders,
// not yet shipped. Late: shipped after the promised ship date, at each channel's late shipment rate
// (Amazon's is the account health figure).
const ORD = [{ aov: 41.2, late: 0.8 }, { aov: 38.6, late: 1.9 }, { aov: 46.3, late: 2.6 }];
CH.forEach((c, i) => {
  const o = ORD[i]; c.orders = Math.round(c.sales / o.aov); c.processing = Math.round((DAILY[i][c.days - 1] / o.aov) * 0.5);
  c.shipped = c.orders - c.processing; c.late = Math.round((c.shipped * o.late) / 100); c.onTime = c.shipped - c.late;
});
ALL.orders = sum(CH, (c) => c.orders); ALL.shipped = sum(CH, (c) => c.shipped); ALL.late = sum(CH, (c) => c.late); ALL.processing = sum(CH, (c) => c.processing);
const onTimeRate = (100 * (ALL.shipped - ALL.late)) / ALL.shipped, aov = ALL.sales / ALL.orders;
check(CH.every((c) => c.onTime + c.late + c.processing === c.orders && c.processing > 0 && c.processing < c.orders / c.days) && near(aov, 41, 0.02) && onTimeRate > 98 && onTimeRate < 99.5, "orders by fulfilment status");

// ---- Amazon products, Oct 1 to 23 -------------------------------------------------------------------
// sales, units, sessions, change on Sep 1 to 23, units on hand and inbound, average weekly units, the
// product's November and December daily units against October's (its season), and the days it was
// listed if it is suppressed
const PRODUCTS = [
  { n: "Retinol serum", sales: 129500, units: 3083, sess: 39025, chg: 9.8, on: 4800, inb: 3000, wk: 938, q4: [1.25, 1.3] },
  { n: "Gift set", sales: 67700, units: 1058, sess: 25190, chg: 38.5, on: 980, inb: 7000, wk: 322, q4: [2.0, 2.6], listed: 18 },
  { n: "Mineral sunscreen", sales: 107100, units: 3825, sess: 56250, chg: -3.4, on: 9800, inb: 0, wk: 1164, q4: [0.85, 0.8], listed: 20 },
  { n: "Eye cream", sales: 54600, units: 1517, sess: 24869, chg: 1.7, on: 5200, inb: 0, wk: 462, q4: [1.2, 1.3] },
  { n: "Vitamin C serum", sales: 262400, units: 6905, sess: 75880, chg: 14.2, on: 13100, inb: 9000, wk: 2102, q4: [1.28, 1.22] },
  { n: "Night cream", sales: 169800, units: 3691, sess: 48566, chg: 6.1, on: 8900, inb: 4500, wk: 1123, q4: [1.3, 1.3] },
  { n: "Foaming cleanser", sales: 75000, units: 4167, sess: 49607, chg: 2.2, on: 13200, inb: 0, wk: 1268, q4: [1.15, 1.2] },
];
const OTHER_SALES = 42300, PRODUCT_COUNT = 31, SUPPRESSED_LISTINGS = 3; // the sunscreen's two sizes and the gift set
check(sum(PRODUCTS, (p) => p.sales) + OTHER_SALES === AMZ.sales, "product sales against the Amazon total");
check(PRODUCTS.every((p) => near(wk(p.units), p.wk, 0.01)), "weekly units follow from units sold");
check(SUPP.every(([n, sl, ld]) => { const p = PRODUCTS.find((x) => x.n === n); return p.sales === sl && p.listed === ld; }) && PRODUCTS.filter((p) => p.listed).length === SUPP.length, "the suppressed products against Amazon's days");
const BY_SALES = [...PRODUCTS].sort((a, b) => b.sales - a.sales);
const shownShare = Math.round((100 * sum(PRODUCTS, (p) => p.sales)) / AMZ.sales);
check(shownShare === 95, "the products' share of Amazon sales");

// inbound shipments to Amazon: product, units, status, due
const SHIPMENTS = [["Vitamin C serum", 9000, "Receiving", "Oct 26"], ["Retinol serum", 3000, "In transit", "Oct 29"], ["Gift set", 7000, "In transit", "Oct 31"], ["Night cream", 4500, "Ready to ship", "Nov 6"]];
const inboundUnits = sum(SHIPMENTS, (s) => s[1]);
check(inboundUnits === 23500 && SHIPMENTS.every(([n, u]) => PRODUCTS.find((p) => p.n === n).inb === u) && inboundUnits === sum(PRODUCTS, (p) => p.inb), "inbound units");
const due = (p) => (SHIPMENTS.find((s) => s[0] === p.n) || [])[3];

// one cover rule everywhere, at the Q4 forecast. Each product sells its October daily average (a
// suppressed product: while it was listed, from Oct 25, when its case is due back) to Oct 31, then
// that times its season in November and December, and October's rate again from January. The
// products' seasons, with the other 24 products at 1.15 and 1.2, come to Amazon's November and
// December forecasts in the holiday plan.
const BACK = "Oct 25", AMZ_NOV_DEC = [1560800, 1677200], OTHER_Q4 = [1.15, 1.2], QDAYS_M = [30, 31];
const monthAt = (k) => sum(PRODUCTS, (p) => (p.sales / (p.listed || DAYS)) * p.q4[k] * QDAYS_M[k]) + (OTHER_SALES / DAYS) * OTHER_Q4[k] * QDAYS_M[k];
check([0, 1].every((k) => AMZ_NOV_DEC[k] === r100(monthAt(k))), "Amazon's November and December forecasts at the stock plan's product rates");
const NOV1 = 8, DEC1 = 38, JAN1 = 69; // days from Oct 24
check(date(NOV1) === "Nov 1" && date(DEC1) === "Dec 1" && date(JAN1) === "Jan 1" && dayOf("Jan 1") === JAN1, "the forecast calendar");
const daily = (p) => p.units / (p.listed || DAYS);
const rate = (p, d) => (p.listed && d < dayOf(BACK) ? 0 : daily(p)) * (d < NOV1 ? 1 : d < DEC1 ? p.q4[0] : d < JAN1 ? p.q4[1] : 1);
const demand = (p, a, b) => { let t = 0; for (let d = a; d < b; d++) t += rate(p, d); return t; };
// days until on hand and inbound run out (inbound counts from the day it is due)
const runDays = (p) => { let st = p.on; const dd = p.inb ? dayOf(due(p)) : -1; for (let d = 0; d < 400; d++) { if (d === dd) st += p.inb; const need = rate(p, d); if (st < need) return d + st / need; st -= need; } return 400; };
// weeks of cover at the Q4 forecast; under 8 is at risk and gets a suggested order of 12 weeks of
// forecast demand less on hand and inbound (in cases of 100); order by is six weeks before stock runs
// out (the five-week lead time plus one week of safety stock)
const cover = (p) => runDays(p) / 7;
const order = (p) => (cover(p) < COVER[0] ? Math.ceil((demand(p, 0, COVER[1] * 7) - p.on - p.inb) / 100) * 100 : 0);
const orderBy = (p) => date(runDays(p) - (LEAD_WEEKS + SAFETY_WEEKS) * 7), runsOut = (p) => date(runDays(p));
const retinol = PRODUCTS[0];
check(cover(retinol).toFixed(1) === "6.8" && order(retinol) === 5800 && orderBy(retinol) === "Oct 29" && runsOut(retinol) === "Dec 10", "retinol serum: order 5,800 by Oct 29, out Dec 10");
check(PRODUCTS.filter((p) => cover(p) < COVER[0]).length === 1 && PRODUCTS.every((p) => p === retinol || (cover(p) >= COVER[0] && cover(p) <= COVER[1])), "only the retinol serum is outside the cover target");
check(PRODUCTS.every((p) => runDays(p) - (LEAD_WEEKS + SAFETY_WEEKS) * 7 >= 0), "no order date is already past");
const covers = PRODUCTS.map(cover).sort((a, b) => a - b), medianCover = covers[3];
// a week of the retinol serum's December sales, the stock the order protects
const retinolDec = r100((retinol.units / DAYS) * retinol.q4[1] * 7 * (retinol.sales / retinol.units));
check(retinolDec === 51200, "what the retinol order protects");

// ---- Amazon advertising by campaign, Oct 1 to 23 ------------------------------------------------------
// name, type, daily budget, spend, ad-attributed sales, hours out of budget this month
const CAMPAIGNS = [
  ["Products keyword: vitamin C", "sp", 520, 11240, 64070, 0],
  ["Products keyword: retinol", "sp", 380, 8610, 44860, 30],
  ["Products keyword: night cream", "sp", 340, 7420, 37840, 0],
  ["Brands video: vitamin C", "sb", 280, 5870, 23832, 41],
  ["Display: product page retargeting", "sd", 240, 5190, 14221, 0],
  ["Brands collection: skincare", "sb", 220, 4880, 18105, 0],
  ["Products auto: all products", "sp", 190, 4330, 21000, 18],
  ["Products targeting: competitor serums", "sp", 200, 4310, 15430, 0],
].map(([n, type, day, spend, sales, hrs]) => ({ n, type, day, spend, sales, hrs, roas: sales / spend }));
const DSP = { spend: 19140, sales: 82210 };
const TYPES = [["sp", "Sponsored Products"], ["sb", "Sponsored Brands"], ["sd", "Sponsored Display"], ["dsp", "Amazon DSP"]];
// the other 15 Sponsored ads campaigns' spend, by type (the 24 campaigns' spend is Amazon's ad spend)
const OTHER_SPEND = { sp: 10840, sb: 3920, sd: 2600, dsp: 0 };
const typeSpend = Object.fromEntries(TYPES.map(([k]) => [k, (k === "dsp" ? DSP.spend : sum(CAMPAIGNS.filter((c) => c.type === k), (c) => c.spend)) + OTHER_SPEND[k]]));
check(sum(TYPES, ([k]) => typeSpend[k]) === AMZ.spend && sum(CAMPAIGNS, (c) => c.sales) + DSP.sales < AMZ.adSales, "spend by ad type against Amazon's ad spend");
check(CAMPAIGNS.every((c) => c.spend <= c.day * DAYS), "spend within daily budgets");
// hours out of budget by the budget in force: [daily budget, hours lost, days]; the video's budget
// went from $250 to $280 on Oct 19, so its 41 hours are 33 at $250 (Oct 1 to 18) and 8 at $280
const PERIODS = { "Products keyword: retinol": [[380, 30, 23]], "Brands video: vitamin C": [[250, 33, 18], [280, 8, 5]], "Products auto: all products": [[190, 18, 23]] };
const capped = CAMPAIGNS.filter((c) => c.hrs), cappedHrs = sum(capped, (c) => c.hrs);
check(capped.every((c) => { const per = PERIODS[c.n]; return sum(per, (x) => x[1]) === c.hrs && sum(per, (x) => x[2]) === DAYS && per[per.length - 1][0] === c.day; }) && capped.length === 3 && cappedHrs === 89, "campaigns out of budget");
// lifting the caps for Oct 25 to 31: each campaign's recent rate of hours lost, at today's budget
const fwd = (c) => { const per = PERIODS[c.n], [b, hh, d] = per[per.length - 1]; return ((hh / d) * 7 * b) / 24; };
const lift = { spend: r10(sum(capped, fwd)), sales: r100(sum(capped, (c) => fwd(c) * c.roas)) };
check(lift.spend === 320 && lift.sales === 1500, "the budget lift is sized to the hours being missed");

// ---- a 10% coupon on the vitamin C serum, Oct 27 to 31, at the lift and redemption September's had ----
const vc = PRODUCTS[4], SEPC = { lift: 14, redeem: 0.3 };
const coupon = { base: (vc.sales / DAYS) * 5 };
coupon.sales = coupon.base * (1 + SEPC.lift / 100); coupon.more = r100(coupon.sales - coupon.base);
coupon.cost = r100(coupon.sales * 0.1 * SEPC.redeem) + r10(5 + 0.025 * coupon.sales * SEPC.redeem); // discount + Amazon's fee
// in contribution as the Contribution headline defines it (before product cost): the extra sales less
// Amazon's fees and refunds (their share of Amazon sales), less the coupon's cost
const margin = 1 - (CCOSTS[0].referral + CCOSTS[0].fulfillment + CCOSTS[0].refunds) / AMZ.sales;
coupon.contrib = r100(coupon.more * margin - coupon.cost);
check(margin.toFixed(3) === "0.712" && coupon.more === 8000 && coupon.cost === 2490 && coupon.contrib === 3200, "the coupon recommendation, in contribution before product cost");

// ---- drawing helpers ---------------------------------------------------------------------------------
// a small line for eight weekly values on a fixed scale from zero, so a small change reads small
function spark(v) {
  const W = 92, H = 30, pad = 4, hi = Math.max(...v) * 1.1;
  const pts = v.map((y, i) => [pad + (i * (W - 2 * pad)) / (v.length - 1), H - pad - (y / hi) * (H - 2 * pad)]);
  const d = pts.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" "), last = pts[pts.length - 1].map((n) => n.toFixed(1));
  return `<svg class="kq-pt-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="#00618D" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M${last[0]} ${last[1]}h0" stroke="#FFFFFF" stroke-width="12" vector-effect="non-scaling-stroke"/><path d="M${last[0]} ${last[1]}h0" stroke-width="8" vector-effect="non-scaling-stroke"/></svg>`;
}
// sales to date and the forecast against the goal: the bar runs to 110% of goal
function goalBar(c) {
  const w = (v) => ((100 * v) / c.goal / 1.1).toFixed(1);
  return `<span class="kq-pt-gb" aria-hidden="true"><i class="f" style="width:${w(c.fc)}%"></i><i class="a" style="width:${w(c.sales)}%"></i><i class="g" style="left:${(100 / 1.1).toFixed(1)}%"></i></span>`;
}
const svg = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  bars: svg('<path d="M3.5 13V8M8 13V3M12.5 13V6"/>'),
  horn: svg('<path d="M2.5 6.5v3h2.5l5 3v-9l-5 3z"/><path d="M12.5 6.5a2 2 0 0 1 0 3"/>'),
  box: svg('<path d="M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11z"/><path d="M2.5 5 8 7.5 13.5 5M8 7.5v6"/>'),
  list: svg('<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01"/>'),
  doc: svg('<path d="M4 2.5h5.5L12 5v8.5H4z"/><path d="M9.5 2.5V5H12M6 8.5h4M6 11h4"/>'),
  chat: svg('<path d="M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z"/>'),
  gear: svg('<circle cx="8" cy="8" r="2"/><path d="M8 2.5v1.6M8 11.9v1.6M2.5 8h1.6M11.9 8h1.6M4.1 4.1l1.1 1.1M10.8 10.8l1.1 1.1M4.1 11.9l1.1-1.1M10.8 5.2l1.1-1.1"/>'),
};
const SEARCH = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5l3 3" stroke-linecap="round"/></svg>';

const kpi = (label, value, sub, pic = "") => `<li><p class="kl">${label}</p><div class="kr"><p class="kv">${value}</p>${pic}</div><p class="kd">${sub}</p></li>`;
const kpis = (items) => `<ul class="kq-pt-kpis">${items.join("")}</ul>`;
const delta = (n, cls = n >= 0 ? "pos" : "neg") => `<span class="${cls}">${chg(n)}</span> vs ${PRIOR}`;
const pill = (k, t) => `<span class="pill ${k}">${t}</span>`;
// a table inside its own scroll region, so a narrow screen scrolls it sideways with every column kept.
// Each header and cell carries its CSV value (data-h, data-c), so the export is not scraped from formatted text
const table = (id, caption, file, head, rows) => `<div class="kq-pt-scroll" role="region" aria-labelledby="${id}-c" tabindex="0"><table id="${id}" data-file="${file}"><caption id="${id}-c" class="sr">${caption}</caption><thead><tr>${head.map(([l, hh, cls], i) => `<th scope="col" class="${cls || (i ? "num" : "")}" data-h="${hh}">${l}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
const cell = (v, shown, cls = "num") => `<td class="${cls}" data-c="${v}">${shown}</td>`;
const card = (title, extra, body, csv = "", cls = "") => `<div class="kq-pt-card${cls ? " " + cls : ""}"><div class="kq-pt-chead"><h4 class="kq-pt-h2">${title}</h4>${extra}${csv ? `<button type="button" class="kq-pt-btn js" data-csv="${csv}" disabled>Export CSV</button>` : ""}</div>${body}${csv ? `<p class="kq-pt-say" role="status"></p>` : ""}</div>`;
const legend = (items) => `<p class="kq-pt-leg" aria-hidden="true">${items.map(([cls, t]) => `<span><i class="${cls}"></i>${t}</span>`).join("")}</p>`;
const h = (v, max) => ((100 * v) / max).toFixed(2) + "%";
const axis = (max, ticks) => `<span class="ax">${ticks.map((t) => `<span style="bottom:${((100 * t) / max).toFixed(1)}%"><small>${t ? t / 1000 + "K" : "0"}</small></span>`).join("")}</span>`;
// the recommendation line: what, its effect, the owner and the decide-by date
const rec = (what, who, by) => `<div class="kq-pt-rec"><p><b>Recommendation</b> ${what}</p><p class="who">${who} · Decide by ${by}</p></div>`;

export function portalSection({ section, two, H2, P }) {
  const NAV = [["Sales", "bars", "n1"], ["Advertising", "horn", "n2"], ["Operations", "box", "n3"], ["Products", "list"], ["Reports", "doc"], ["Call notes", "chat"], ["Settings", "gear"]];
  const side = `<div class="kq-pt-side" aria-hidden="true"><p class="kq-pt-brand"><b>KWONTIFIED</b><span>Client portal</span></p>${NAV.map(([label, icon, cls]) => `<p class="kq-pt-nv${cls ? " " + cls : ""}">${ICON[icon]}<span>${label}</span></p>`).join("")}<p class="kq-pt-usr"><i>SU</i><span>Sample user</span></p></div>`;
  const top = `<div class="kq-pt-top"><p class="kq-pt-search" aria-hidden="true">${SEARCH}Search products and reports</p><p class="kq-pt-tag">Illustrative example</p><p class="kq-pt-scope">Sample<span class="xw"> skincare</span> brand</p></div>`;
  const head = (n, title) => `<div class="kq-pt-trow"><h3 class="kq-pt-h1" id="kq-pt-h${n}">${title}</h3><div class="kq-pt-hd"><p class="kq-pt-asof">Data as of ${ASOF}</p><p class="kq-pt-per">${PERIOD}</p></div></div>`;

  // ---- screen 1: Sales -------------------------------------------------------------------------------
  const salesKpis = kpis([
    kpi("Total sales", usd(ALL.sales), `${delta(CHANGE.sales)}<br><span class="pos">${chg(LAST_YEAR)}</span> vs 2025`, spark(WK.sales)),
    kpi("Orders", num(ALL.orders), `Average order ${usd2(aov)}<br>${pct(onTimeRate)} shipped on time`),
    kpi("Forecast to Oct 31", usd(ALL.fc), `${pct((100 * ALL.fc) / ALL.goal)} of the ${usd(ALL.goal)} goal`, goalBar(ALL)),
    kpi("Contribution", usd(ALL.contrib), `${delta(CHANGE.contrib)}<br>${pct((100 * ALL.contrib) / ALL.sales)} of sales, before product cost`, spark(WK.contrib)),
  ]);
  // sales by day to Oct 23, then the forecast to Oct 31 (outlined), by channel
  const MAXD = 75000, CHC = ["c0", "c1", "c2"];
  check(Math.max(...Array.from({ length: 31 }, (_, d) => dayTotal(d) + sum(ahead, (a) => a[d]))) < MAXD, "the sales by day scale");
  const dayCols = Array.from({ length: 31 }, (_, d) => `<span class="col">${CH.map((c, i) => (d < c.days ? `<i class="${CHC[i]}" style="height:${h(DAILY[i][d], MAXD)}"></i>` : `<i class="${CHC[i]} fc" style="height:${h(ahead[i][d], MAXD)}"></i>`)).join("")}</span>`).join("");
  const at = (d, t) => `<small style="left:${((100 * (d + 0.5)) / 31).toFixed(1)}%">${t}</small>`;
  const dayAlt = `Sales by day and channel, Oct 1 to 23, then the forecast to Oct 31: ${CH.map((c) => `${c.n} ${usd(c.sales)} to ${c.thru}, forecast ${usd(c.fc)}`).join("; ")}. The best day was Oct ${peak + 1}, ${usd(dayTotal(peak))}, during Prime Big Deal Days.`;
  const salesChart = card("Sales by day", legend([...CH.map((c, i) => [CHC[i], c.n]), ["fc", "Forecast"]]),
    `<p class="kq-pt-csub">Oct 1 to 23, then the forecast to Oct 31. Best day: Oct ${peak + 1}, ${usd(dayTotal(peak))}.</p><div class="kq-pt-chart kq-pt-days" role="img" aria-label="${dayAlt}"><div class="kq-pt-plot">${axis(MAXD, [0, 25000, 50000, 75000])}<span class="cols">${dayCols}</span><span class="mk" style="left:${((100 * DAYS) / 31).toFixed(2)}%"></span></div><p class="xl at">${at(0, "Oct 1")}${at(DAYS - 1, "Oct 23")}${at(30, "Oct 31")}</p></div>`);
  const status = (c) => { const gap = c.fc - c.goal; return gap < 0 ? pill("warn", `${usd(-gap)} short`) : pill("good", `${usd(gap)} ahead`); };
  const goals = card("Forecast against goal", legend([["a", "Sales to date"], ["f", "Forecast"], ["g", "Goal"]]),
    `<ul class="kq-pt-goals">${[...CH, ALL].map((c) => `<li${c === ALL ? ' class="tot"' : ""}><p class="gn">${c.n}${status(c)}</p>${goalBar(c)}<p class="gv">${usd(c.fc)} <small>of ${usd(c.goal)}</small></p><p class="gs">${usd(c.sales)} to date</p></li>`).join("")}</ul>`, "", "kq-pt-side2");
  const salesTable = card("Amazon products", `<p class="kq-pt-csub">${PRODUCTS.length} of ${PRODUCT_COUNT} products, ${shownShare}% of Amazon sales</p>`, table("kq-pt-prod", `Amazon products, ${PERIOD}`, "amazon-products",
    [["Product", "Product"], ["Sales", "Sales (USD)"], ["Units", "Units"], ["Conversion", "Conversion (%)"], [`Change<small>vs ${PRIOR}</small>`, `Change vs ${PRIOR} (%)`], ["Share", "Share of Amazon sales (%)"], ["Status", "Status", "st"]],
    BY_SALES.map((p) => `<tr><th scope="row">${p.n}</th>${cell(p.sales, usd(p.sales))}${cell(p.units, num(p.units))}${cell(((100 * p.units) / p.sess).toFixed(1), pct((100 * p.units) / p.sess))}${cell(p.chg.toFixed(1), `<span class="${p.chg >= 0 ? "pos" : "neg"}">${chg(p.chg)}</span>`)}${cell(((100 * p.sales) / AMZ.sales).toFixed(1), pct((100 * p.sales) / AMZ.sales))}<td class="st" data-c="${p.listed ? "Suppressed" : "Live"}">${p.listed ? pill("bad", "Suppressed") : pill("good", "Live")}</td></tr>`).join("")), "kq-pt-prod", "wide");
  const salesRec = rec(`Run a 10% coupon on the vitamin C serum, Oct 27 to 31: about ${usd(coupon.more)} more sales and ${usd(coupon.contrib)} more contribution after the ${usd(coupon.cost)} discount and fee.`, "Marketplace Operations", "Oct 25");
  const sales = `<section class="kq-pt-sheet kq-pt-v1" aria-labelledby="kq-pt-h1">${head(1, "Sales")}
${salesKpis}
<div class="kq-pt-cols">${salesChart}${goals}</div>
${salesTable}
${salesRec}</section>`;

  // ---- screen 2: Advertising -------------------------------------------------------------------------
  const tacosSub = Math.abs(CHANGE.tacos) < 0.05 ? `Unchanged vs ${PRIOR}` : `${CHANGE.tacos > 0 ? "+" : "−"}${Math.abs(CHANGE.tacos).toFixed(1)} pts vs ${PRIOR}`;
  const adKpis = kpis([
    kpi("Ad spend", usd(ALL.spend), delta(CHANGE.spend, "mut"), spark(WK.spend)),
    kpi("Ad sales", usd(ALL.adSales), delta(CHANGE.adSales), spark(WK.adSales)),
    kpi("ROAS", roas(ALL).toFixed(2) + "x", delta(CHANGE.roas), spark(WK.roas)),
    kpi("TACoS", pct(tacos(ALL)), tacosSub, spark(WK.tacos)),
  ]);
  const MAXW = 160000;
  check(Math.max(...WK.adSales) * 1000 < MAXW, "the ad chart scale");
  const wkCols = WK.spend.map((s, i) => `<span class="col"><b style="bottom:calc(${h(WK.adSales[i] * 1000, MAXW)} + 2px)">${WK.roas[i].toFixed(2)}x</b><i class="c0" style="height:${h(s * 1000, MAXW)}"></i><i class="c2" style="height:${h(WK.adSales[i] * 1000, MAXW)}"></i></span>`).join("");
  const k = (v) => usd(r100(v * 1000));
  const wkAlt = `Ad spend and ad sales by week, Aug 25 to Oct 19, all channels: spend went from ${k(WK.spend[0])} to ${k(WK.spend[7])} a week and ad sales from ${k(WK.adSales[0])} to ${k(WK.adSales[7])}, a ROAS of ${WK.roas[0].toFixed(2)}x to ${WK.roas[7].toFixed(2)}x.`;
  const adChart = card("Ad spend and ad sales by week, all channels", legend([["c0", "Ad spend"], ["c2", "Ad sales"], ["rn", "ROAS above each week"]]),
    `<div class="kq-pt-chart kq-pt-weeks" role="img" aria-label="${wkAlt}"><div class="kq-pt-plot">${axis(MAXW, [0, 50000, 100000, 150000])}<span class="cols">${wkCols}</span></div><p class="xl">${WK.start.map((s) => `<small>${s}</small>`).join("")}</p></div>`);
  const TC = ["c0", "c1", "c2", "c3"];
  const typeAlt = `Amazon ad spend by ad type: ${TYPES.map(([kk, t]) => `${t} ${usd(typeSpend[kk])}`).join(", ")}.`;
  const adTypes = card("Amazon spend by ad type", "", `<div class="kq-pt-stack" role="img" aria-label="${typeAlt}">${TYPES.map(([kk], i) => `<i class="${TC[i]}" style="width:${h(typeSpend[kk], AMZ.spend)}"></i>`).join("")}</div><ul class="kq-pt-split">${TYPES.map(([kk, t], i) => `<li><i class="${TC[i]}"></i><span>${t}</span><b>${usd(typeSpend[kk])}</b><small>${pct((100 * typeSpend[kk]) / AMZ.spend, 0)}</small></li>`).join("")}</ul><p class="kq-pt-csub">All Amazon: ${usd(AMZ.spend)} spend, ${roas(AMZ).toFixed(2)}x ROAS</p>`, "", "kq-pt-side2");
  // the type filter: radio buttons and CSS, so it works without the script
  const FILT = [["all", "All"], ["sp", "Products"], ["sb", "Brands"], ["sd", "Display"]];
  const filter = `<div class="kq-pt-chips" role="radiogroup" aria-label="Campaign type">${FILT.map(([kk, t], i) => `<span class="o"><input type="radio" name="kq-pt-ct" id="kq-pt-ct-${kk}"${i ? "" : " checked"}><label for="kq-pt-ct-${kk}">${t}</label></span>`).join("")}</div>`;
  const tname = (kk) => TYPES.find((x) => x[0] === kk)[1];
  const adTable = card("Sponsored ads campaigns", filter, table("kq-pt-camp", `Amazon Sponsored ads campaigns, ${PERIOD}`, "amazon-campaigns",
    [["Campaign", "Campaign"], ["Type", "Type", ""], ["Daily budget", "Daily budget (USD)"], ["Spend", "Spend (USD)"], ["Ad sales", "Ad sales (USD)"], ["ROAS", "ROAS"], ["Budget", "Budget status", "st"]],
    CAMPAIGNS.map((c) => `<tr class="t-${c.type}"><th scope="row">${c.n}</th><td data-c="${tname(c.type)}">${tname(c.type).replace("Sponsored ", "")}</td>${cell(c.day, usd(c.day))}${cell(c.spend, usd(c.spend))}${cell(c.sales, usd(c.sales))}${cell(c.roas.toFixed(2), c.roas.toFixed(2) + "x")}<td class="st" data-c="${c.hrs ? `Capped ${c.hrs} hours` : "On pace"}">${c.hrs ? `${pill("warn", "Capped")} <small>${c.hrs} hours</small>` : pill("good", "On pace")}</td></tr>`).join("")), "kq-pt-camp", "wide");
  const adRec = rec(`Raise the daily caps on the ${WORD[capped.length]} capped campaigns for Oct 25 to 31: about ${usd(lift.spend)} more spend for ${usd(lift.sales)} more sales. They ran out of budget for a combined ${cappedHrs} hours this month.`, "Retail Media and Advertising", "Oct 24");
  const ads = `<section class="kq-pt-sheet kq-pt-v2" aria-labelledby="kq-pt-h2">${head(2, "Advertising")}
${adKpis}
<div class="kq-pt-cols">${adChart}${adTypes}</div>
${adTable}
${adRec}</section>`;

  // ---- screen 3: Operations, inventory and orders ----------------------------------------------------
  const opsKpis = kpis([
    kpi("Listings live", `${PRODUCT_COUNT - SUPPRESSED_LISTINGS} of ${PRODUCT_COUNT}`, `${cap(WORD[SUPPRESSED_LISTINGS])} suppressed on Amazon`),
    kpi("Median weeks of cover", medianCover.toFixed(1), `At the Q4 forecast; target ${COVER[0]} to ${COVER[1]}`),
    kpi("Inbound units", num(inboundUnits), `${cap(WORD[SHIPMENTS.length])} shipments, first due ${SHIPMENTS[0][3]}`),
    kpi("Shipped on time", pct(onTimeRate), `${num(ALL.late)} of ${num(ALL.shipped)} orders late`),
  ]);
  const MAXC = 16, BYC = [...PRODUCTS].sort((a, b) => cover(a) - cover(b));
  const coverAlt = `Weeks of cover by product at the Q4 forecast, target ${COVER[0]} to ${COVER[1]}: ${BYC.map((p) => `${p.n} ${cover(p).toFixed(1)}`).join(", ")}.`;
  const coverChart = card("Weeks of cover by product", legend([["band", `Target ${COVER[0]} to ${COVER[1]}`], ["low", `At risk (under ${COVER[0]} weeks)`]]),
    `<p class="kq-pt-csub">On hand and inbound, at the Q4 forecast</p><div role="img" aria-label="${coverAlt}"><ul class="kq-pt-cover">${BYC.map((p) => `<li><span class="cn">${p.n}</span><span class="cb"><b style="left:${h(COVER[0], MAXC)};width:${h(COVER[1] - COVER[0], MAXC)}"></b><i${cover(p) < COVER[0] ? ' class="low"' : ""} style="width:${h(Math.min(cover(p), MAXC), MAXC)}"></i></span><span class="cv">${cover(p).toFixed(1)}</span></li>`).join("")}</ul></div><p class="xl cx"><small>0</small><small>8</small><small>16 weeks</small></p>`);
  const fulAlt = `Orders by fulfilment status, ${PERIOD}: ${CH.map((c) => `${c.n} ${num(c.onTime)} shipped on time, ${num(c.late)} late, ${num(c.processing)} processing`).join("; ")}.`;
  const FS = [["onTime", "c0", "Shipped on time"], ["late", "late", "Late"], ["processing", "c2", "Processing"]];
  const fulfil = card("Orders by status", legend(FS.map(([, cls, t]) => [cls, t])),
    `<div role="img" aria-label="${fulAlt}"><ul class="kq-pt-goals kq-pt-ful">${CH.map((c) => `<li><p class="gn">${c.n}<small>${num(c.orders)} orders</small></p><span class="kq-pt-stack sm">${FS.map(([kk, cls]) => `<i class="${cls}" style="width:${h(Math.max(c[kk], c.orders * 0.006), c.orders)}"></i>`).join("")}</span><p class="gv">${num(c.late)} late <small>· ${num(c.processing)} processing</small></p></li>`).join("")}</ul></div>`, "", "kq-pt-side2");
  const coverStatus = (p) => (p.listed ? pill("bad", "Suppressed") : cover(p) < COVER[0] ? pill("warn", "At risk") : pill("good", "Healthy"));
  const invTable = card("Inventory on Amazon", "", table("kq-pt-inv", `Inventory by product, ${PERIOD}`, "amazon-inventory",
    [["Product", "Product"], ["On hand", "On hand (units)"], ["Inbound", "Inbound (units)|Inbound due"], ["Weekly units", "Weekly units"], ["Runs out<small>at Q4 forecast</small>", "Runs out at Q4 forecast"], ["Status", "Status", "st"]],
    BY_SALES.map((p) => `<tr><th scope="row">${p.n}</th>${cell(p.on, num(p.on))}${cell(p.inb ? `${p.inb}|${due(p)}` : "|", p.inb ? `${num(p.inb)} <small>${due(p)}</small>` : "None")}${cell(p.wk, num(p.wk))}${cell(runsOut(p), runsOut(p))}<td class="st" data-c="${p.listed ? "Suppressed" : cover(p) < COVER[0] ? "At risk" : "Healthy"}">${coverStatus(p)}</td></tr>`).join("")), "kq-pt-inv");
  const ships = card("Inbound shipments", "", table("kq-pt-ship", "Inbound shipments to Amazon", "inbound-shipments",
    [["Product", "Product"], ["Units", "Units"], ["Status", "Status", ""], ["Due", "Due", "num"]],
    SHIPMENTS.map(([n, u, s, d]) => `<tr><th scope="row">${n}</th>${cell(u, num(u))}<td>${s}</td>${cell(d, d)}</tr>`).join("")), "kq-pt-ship");
  const opsRec = rec(`Order ${num(order(retinol))} units of retinol serum by ${orderBy(retinol)}. At the Q4 forecast it runs out around ${runsOut(retinol)}, and a week out of stock costs about ${usd(retinolDec)} in sales.`, "Marketplace Operations", "Oct 28");
  const ops = `<section class="kq-pt-sheet kq-pt-v3" aria-labelledby="kq-pt-h3">${head(3, "Operations")}
${opsKpis}
<div class="kq-pt-cols">${coverChart}${fulfil}</div>
<div class="kq-pt-cols b">${invTable}${ships}</div>
${opsRec}</section>`;

  const VIEWS = ["Sales", "Advertising", "Operations"];
  const sw = `<div class="kq-pt-sw" role="radiogroup" aria-labelledby="kq-pt-swl"><span id="kq-pt-swl">Show</span>${VIEWS.map((t, i) => `<span class="o"><input type="radio" name="kq-pt-view" id="kq-pt-v${i + 1}"${i ? "" : " checked"}><label for="kq-pt-v${i + 1}">${t}</label></span>`).join("")}</div>`;

  return section("portal", "portal", "#F8F6F1", two(
    `<h2 id="portal-title" style="${H2}">The client portal</h2>`,
    `<p style="${P}">Every dashboard, report, forecast, call note and open task for your account is in one place, and you see the same numbers we do. The example below shows three of its screens: Sales, Advertising and Operations. Every table exports to CSV.</p><p style="margin: 16px 0 0"><a href="/client-sign-in" style="color: #102A4C">Client sign-in</a></p>`,
  ) + `<figure class="kq-pt-fig">${sw}<div class="kq-pt" data-nosnippet>
${side}
<div class="kq-pt-main">${top}<div class="kq-pt-views">${sales}
${ads}
${ops}</div></div></div><figcaption>An illustrative example of three portal screens, with a sample brand’s figures. It does not show a client’s data.<span class="js"> Try the switch, the campaign filter and the CSV export.</span></figcaption><script>${PORTAL_JS}</script></figure>
<ul class="kq-pt-points"><li><strong>The month against goal</strong>Sales to date, the forecast and the goal for each channel, then the decisions waiting for you.</li><li><strong>The item behind each number</strong>The product, campaign, search term or shipment, with its next step, who has it and when.</li><li><strong>Dated to the source</strong>Every page says how fresh each source is, and says so when a source is missing.</li></ul>`);
}

// Switches the example on: the CSV export of each main table. Written for old browsers on purpose (no
// arrow functions), and it touches nothing outside the figure. Rows hidden by the campaign filter are
// left out of the export.
const PORTAL_JS = String.raw`(function(){var f=document.querySelector('.kq-pt-fig');if(!f||!f.querySelector||!document.addEventListener)return;
function all(s,r){return [].slice.call((r||f).querySelectorAll(s))}
function q(s){return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function val(c,a){var d=c.getAttribute(a);return d!==null?d:c.textContent.replace(/\s+/g,' ').replace(/^ | $/g,'')}
function rows(t){return all('tbody tr',t).filter(function(r){return r.getClientRects().length>0})}
function cols(cs,a){var o=[];cs.forEach(function(c){o=o.concat(val(c,a).split('|'))});return o}
function csv(t){var out=[cols(all('thead th',t),'data-h')];
rows(t).forEach(function(r){out.push(cols([].slice.call(r.cells),'data-c'))});
return out.map(function(r){return r.map(q).join(',')}).join('\r\n')+'\r\n'}
all('[data-csv]').forEach(function(b){b.addEventListener('click',function(){var t=document.getElementById(b.getAttribute('data-csv'));if(!t)return;
var name='sample-brand-'+t.getAttribute('data-file')+'.csv',data='﻿'+csv(t),a=document.createElement('a'),say=b.parentNode.parentNode.querySelector('.kq-pt-say');
try{a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}))}catch(e){a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(data)}
a.download=name;a.style.display='none';f.appendChild(a);a.click();setTimeout(function(){f.removeChild(a)},0);
var n=rows(t).length;if(say)say.textContent='Downloaded '+name+', '+n+(n===1?' row':' rows')})});
all('button[disabled]').forEach(function(b){b.disabled=false});f.className+=' is-live'})();`;

export const PORTAL_CSS = String.raw`/* the client portal example, in the portal mockups' colours, at a larger type size than the mockups */
/* the example is far down the page: the browser skips laying it out until it comes near the screen, holding its measured height */
.kq-pt-fig{margin:clamp(32px,4vw,56px) 0 0;contain:layout style}
.kq-pt{content-visibility:auto;contain-intrinsic-block-size:auto 1250px}
.kq-pt-sw{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 16px;font-size:16px;color:#262524}
.kq-pt-sw>span:first-child{margin-right:6px}
.kq-pt-sw .o,.kq-pt-chips .o{position:relative;display:inline-flex}
.kq-pt-sw input,.kq-pt-chips input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.kq-pt-sw label{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border:1px solid #9FB0C3;border-radius:999px;background:#FDFCFA;color:#262524;cursor:pointer}
.kq-pt-sw input:hover+label{border-color:#102A4C;color:#102A4C}
.kq-pt-sw input:checked+label{background:#102A4C;border-color:#102A4C;color:#F8F6F1;font-weight:500}
.kq-pt-sw input:focus-visible+label,.kq-pt-chips input:focus-visible+label{outline:3px solid #00618D;outline-offset:2px}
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
.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-nv.n1,.kq-pt-fig:has(#kq-pt-v3:checked) .kq-pt-nv.n1{background:none;color:var(--muted);font-weight:400}
.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-nv.n2,.kq-pt-fig:has(#kq-pt-v3:checked) .kq-pt-nv.n3{background:#DDE5EA;color:#102A4C;font-weight:500}
.kq-pt-usr{margin-top:auto!important;display:flex;align-items:center;gap:10px;padding:16px 10px 0}
.kq-pt-usr i{width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:500;background:#102A4C;color:#F8F6F1}
.kq-pt-main{min-width:0;display:flex;flex-direction:column}
.kq-pt-top{display:flex;align-items:center;gap:12px;height:60px;padding:0 16px 0 0}
.kq-pt-search{flex:0 1 380px;display:flex;align-items:center;gap:8px;height:36px;padding:0 12px;margin-right:auto!important;background:#FFFFFF;border:1px solid #CFD5D9;border-radius:8px;color:#6B6B6B;white-space:nowrap;overflow:hidden}
.kq-pt-tag{padding:3px 12px;border-radius:999px;background:#102A4C;color:#DCBF85;font-size:14px;font-weight:500;white-space:nowrap}
.kq-pt-scope{display:inline-block;height:36px;line-height:34px;padding:0 12px;border:1px solid #CFD5D9;border-radius:8px;background:#FFFFFF;white-space:nowrap}
/* the three screens share one grid cell: the two not chosen are hidden, so the figure keeps its height */
.kq-pt-views{flex:1;display:grid;grid-template-columns:minmax(0,1fr);min-width:0}
.kq-pt-sheet{grid-area:1/1;background:#FFFFFF;border:1px solid var(--border);border-radius:16px;margin:0 10px 10px 0;padding:28px 32px 28px;min-width:0}
.kq-pt-v2,.kq-pt-v3,.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-v1,.kq-pt-fig:has(#kq-pt-v3:checked) .kq-pt-v1{visibility:hidden}
.kq-pt-fig:has(#kq-pt-v2:checked) .kq-pt-v2,.kq-pt-fig:has(#kq-pt-v3:checked) .kq-pt-v3{visibility:visible}
@supports not selector(:has(a)){.kq-pt-sw,.kq-pt-chips{display:none}}
.kq-pt-trow{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 24px}
.kq-pt-h1{font-size:26px;line-height:32px;font-weight:600;letter-spacing:-.01em;color:#102A4C}
.kq-pt-hd{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}.kq-pt-asof{font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-per{display:inline-flex;align-items:center;height:32px;padding:0 14px;border-radius:999px;background:#EEF2F4;color:#3D4449;white-space:nowrap}
/* headline numbers */
.kq-pt-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:22px!important}
.kq-pt-kpis>li{padding:16px 20px;border:1px solid var(--border);border-radius:10px;min-width:0}
.kq-pt .kl{color:var(--muted);white-space:nowrap}
.kq-pt .kr{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin-top:4px}
.kq-pt .kv{font-size:30px;line-height:38px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;font-variant-numeric:tabular-nums;color:#102A4C}
.kq-pt .kd{margin-top:4px;font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-spark{flex:1 1 30px;min-width:0;max-width:84px;height:30px;overflow:visible}
.kq-pt-gb{position:relative;display:block;flex:1 1 40px;max-width:84px;height:8px;border-radius:4px;background:#EEF2F4}
.kq-pt-gb i{position:absolute;top:0;bottom:0;left:0;border-radius:4px}
.kq-pt-gb .f,.kq-pt-leg .f{background:#99C0D1}.kq-pt-gb .a,.kq-pt-leg .a{background:#00618D}
.kq-pt-gb .g{top:-4px;bottom:-4px;width:2px;margin-left:-1px;border-radius:0;background:#262524}
.kq-pt-leg .g{width:2px;height:14px;border-radius:0;background:#262524}
.kq-pt .pos{color:#247B50}.kq-pt .neg{color:#B42126}.kq-pt .mut{color:#3D4449}
.kq-pt .pill{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:999px;font-size:13px;font-weight:500;white-space:nowrap;vertical-align:1px}
.kq-pt .pill.bad{background:#FFEDEA;color:#831C1E}.kq-pt .pill.warn{background:#FFF6DD;color:#7A3E0C}.kq-pt .pill.good{background:#EAF6EF;color:#1D6340}
/* cards, charts and tables */
.kq-pt-cols{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;margin-top:12px;align-items:stretch}
.kq-pt-cols.b{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}
.kq-pt-card{border:1px solid var(--border);border-radius:10px;padding:18px 22px 14px;min-width:0}
.kq-pt-card.wide{margin-top:12px}
.kq-pt-chead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 16px;min-height:36px}
.kq-pt-h2{font-size:17px;line-height:24px;font-weight:600;margin-right:auto!important}
.kq-pt-csub{font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-leg>span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.kq-pt-leg i{width:12px;height:12px;border-radius:3px}
.kq-pt .c0{background:#00618D}.kq-pt .c1{background:#4D8FB0}.kq-pt .c2{background:#99C0D1}.kq-pt .c3{background:#102A4C}.kq-pt .late{background:#C4242A}
.kq-pt-leg .fc{background:#FFFFFF;box-shadow:inset 0 0 0 1.5px #4D8FB0}.kq-pt-leg .rl{width:14px;height:2px;border-radius:0;background:#102A4C}.kq-pt-leg .rn{display:none}
.kq-pt-leg .band{background:#D3E0E7}.kq-pt-leg .low{background:#C4242A}
.kq-pt .kq-pt-btn{position:relative;display:inline-flex;align-items:center;height:36px;padding:0 14px;border:1px solid #CFD5D9;border-radius:8px;background:#FFFFFF;white-space:nowrap;font-size:14px}
.kq-pt .kq-pt-btn::after{content:"";position:absolute;inset:-4px 0}
.kq-pt-fig.is-live .kq-pt-btn:hover{border-color:#8A9399}
.kq-pt-say{min-height:20px;margin-top:4px!important;font-size:14px;line-height:20px;color:var(--muted)}
.kq-pt-say:empty{min-height:0}
.kq-pt-chart{margin-top:16px}
.kq-pt-plot{position:relative;height:220px;margin-left:36px}
.kq-pt-plot .ax{position:absolute;left:-36px;right:0;top:0;bottom:0}
.kq-pt-plot .ax>span{position:absolute;left:36px;right:0;border-top:1px solid #E6EBEE}
.kq-pt-plot .ax small{position:absolute;left:-36px;top:-10px;width:30px;text-align:right;line-height:20px;font-size:13px}
.kq-pt-plot .cols{position:absolute;inset:0;display:flex;align-items:flex-end;gap:3px}
.kq-pt-plot .col{position:relative;flex:1 1 0;height:100%;display:flex;align-items:flex-end;justify-content:center;gap:3px}
.kq-pt-days .cols{gap:2px}.kq-pt-days .col{flex-direction:column-reverse;align-items:stretch;justify-content:flex-start;gap:2px;max-width:20px;margin:0 auto}
.kq-pt-days .col>i{display:block;min-height:1px}.kq-pt-days .col>i:last-child{border-radius:3px 3px 0 0}
.kq-pt-days .col>i.fc{background:#FFFFFF;box-shadow:inset 0 0 0 1.5px #4D8FB0}
.kq-pt-plot .mk{position:absolute;top:-4px;bottom:0;border-left:1.5px dashed #8A9399}
.kq-pt-weeks .cols{gap:12px}.kq-pt-weeks .col>i{display:block;width:min(18px,40%);border-radius:3px 3px 0 0}
.kq-pt-weeks .col>b{position:absolute;left:-6px;right:-6px;text-align:center;font-size:13px;line-height:18px;font-weight:500;color:#102A4C}
.kq-pt .xl{position:relative;display:flex;justify-content:space-between;margin:6px 0 0 36px!important}
.kq-pt .xl small{font-size:13px;line-height:18px;white-space:nowrap}
.kq-pt .xl.at{height:18px}.kq-pt .xl.at small{position:absolute;top:0;transform:translateX(-50%)}.kq-pt .xl.at small:first-child{transform:none;left:0!important}.kq-pt .xl.at small:last-child{transform:none;left:auto!important;right:0}
.kq-pt-weeks .xl{gap:12px}.kq-pt-weeks .xl small{flex:1 1 0;text-align:center}
/* second visuals: bars by channel, the stacked bar by ad type */
.kq-pt-goals{margin-top:12px!important;display:flex;flex-direction:column;gap:12px}.kq-pt-ful{gap:24px;margin-top:20px!important}
.kq-pt-goals li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:center}
.kq-pt-goals .gn{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-weight:500}.kq-pt-goals .gn small{font-weight:400}
.kq-pt-goals .gv{grid-column:2;grid-row:1;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.kq-pt-goals .kq-pt-gb,.kq-pt-goals .kq-pt-stack{grid-column:1/-1;max-width:none;height:10px}
.kq-pt-goals .gs{grid-column:1/-1;margin-top:-2px!important;font-size:14px;line-height:18px;color:var(--muted)}
.kq-pt-goals li.tot{padding-top:12px;border-top:1px solid var(--rule)}
.kq-pt-stack{display:flex;gap:2px;height:16px;margin-top:16px;border-radius:4px;overflow:hidden}
.kq-pt-stack i{display:block;height:100%}.kq-pt-stack.sm{margin:0;height:10px}
.kq-pt-split{margin:14px 0 12px!important;display:flex;flex-direction:column;gap:8px}
.kq-pt-split li{display:grid;grid-template-columns:12px minmax(0,1fr) auto 40px;gap:10px;align-items:center}
.kq-pt-split li>i{width:12px;height:12px;border-radius:3px}.kq-pt-split b{text-align:right;font-variant-numeric:tabular-nums}.kq-pt-split small{text-align:right}
/* weeks of cover by product */
.kq-pt-cover{margin-top:16px!important;display:flex;flex-direction:column;gap:13px}
.kq-pt-cover li{display:grid;grid-template-columns:150px minmax(0,1fr) 40px;gap:12px;align-items:center}
.kq-pt-cover .cn{line-height:18px}.kq-pt-cover .cv{text-align:right;font-variant-numeric:tabular-nums;font-weight:500}
.kq-pt-cover .cb{position:relative;display:block;height:12px;border-radius:3px;background:#F1F4F6}
.kq-pt-cover .cb b{position:absolute;top:0;bottom:0;background:#D3E0E7}
.kq-pt-cover .cb i{position:absolute;top:2px;bottom:2px;left:0;border-radius:2px;background:#00618D}.kq-pt-cover .cb i.low{background:#C4242A}
.kq-pt .xl.cx{margin:6px 52px 0 162px!important}
/* the middle label sits where 8 weeks falls on the track, not halfway between the outer labels (QA visual-25) */
.kq-pt .xl.cx{display:block;height:18px}.kq-pt .xl.cx small{position:absolute;top:0;left:50%;transform:translateX(-50%)}.kq-pt .xl.cx small:first-child{left:0;transform:none}.kq-pt .xl.cx small:last-child{left:auto;right:0;transform:none}
/* the campaign filter */
.kq-pt-chips{display:flex;flex-wrap:wrap;gap:6px}
.kq-pt-chips label{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border:1px solid #CFD5D9;border-radius:999px;background:#FFFFFF;font-size:14px;cursor:pointer;white-space:nowrap}
.kq-pt-chips input:checked+label{background:#E1E9F1;border-color:#9FB0C3;color:#102A4C;font-weight:500}
.kq-pt-chips input:hover+label{border-color:#8A9399}
.kq-pt-fig:has(#kq-pt-ct-sp:checked) #kq-pt-camp tbody tr:not(.t-sp),.kq-pt-fig:has(#kq-pt-ct-sb:checked) #kq-pt-camp tbody tr:not(.t-sb),.kq-pt-fig:has(#kq-pt-ct-sd:checked) #kq-pt-camp tbody tr:not(.t-sd){display:none}
.kq-pt-scroll{overflow-x:auto;min-width:0;margin-top:8px}
.kq-pt table{width:100%;border-collapse:collapse;line-height:20px}
.kq-pt th,.kq-pt td{padding:9px 8px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:middle;font-weight:400;white-space:nowrap}
.kq-pt th:first-child,.kq-pt td:first-child{padding-left:0}.kq-pt th:last-child,.kq-pt td:last-child{padding-right:0}
.kq-pt thead th{padding-top:4px;vertical-align:bottom;font-size:14px;line-height:18px;color:var(--muted);border-bottom-color:var(--border)}
.kq-pt thead th small{display:block;font-size:13px;line-height:16px}
.kq-pt tbody tr:last-child th,.kq-pt tbody tr:last-child td{border-bottom:0}
.kq-pt tbody th{font-weight:500}
.kq-pt td small{font-size:13px}
.kq-pt .num{text-align:right;font-variant-numeric:tabular-nums}
.kq-pt th.st,.kq-pt td.st{width:1%;padding-left:20px}
.kq-pt-rec{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 24px;margin-top:12px;padding:14px 20px;border-radius:10px;background:#EAF3F8;color:#1F2A33}
.kq-pt-rec>p:first-child{flex:1 1 32em;min-width:0}.kq-pt-rec b{font-weight:600;color:#102A4C;margin-right:6px}
.kq-pt-rec .who{font-size:14px;color:#3D4A52;white-space:nowrap}
.kq-pt-fig figcaption{margin-top:14px;font-size:15px;color:#626366}
.kq-pt-points{list-style:none;margin:28px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:16px 32px;font-size:17px;line-height:1.5}
.kq-pt-points li{padding-top:14px;border-top:2px solid #102A4C}
.kq-pt-points strong{display:block;font-weight:500;color:#102A4C}
@media (max-width:1180px){.kq-pt-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kq-pt-cols,.kq-pt-cols.b{grid-template-columns:minmax(0,1fr)}.kq-pt{contain-intrinsic-block-size:auto 1910px}}
@media (max-width:900px){.kq-pt{grid-template-columns:minmax(0,1fr)}.kq-pt-side{display:none}.kq-pt-top{padding:0 12px}.kq-pt-sheet{margin:0 8px 8px}}
@media (max-width:760px){.kq-pt-search{display:none}.kq-pt-top{justify-content:space-between;height:56px}
.kq-pt-sheet{padding:20px 16px}.kq-pt-h1{font-size:24px}.kq-pt-kpis{gap:8px;margin-top:16px!important}.kq-pt .kv{font-size:26px;line-height:34px}
.kq-pt-kpis>li{padding:12px 16px}.kq-pt .kr{margin-top:2px;min-height:36px}.kq-pt .kd{margin-top:2px}
.kq-pt-card{padding:16px}.kq-pt-plot{height:180px}.kq-pt-weeks .cols{gap:6px}.kq-pt-weeks .col>b{display:none}.kq-pt-leg span:has(.rn){display:none}
.kq-pt-weeks .xl small{flex:none;display:none}.kq-pt-weeks .xl small:first-child,.kq-pt-weeks .xl small:last-child{display:block}
#kq-pt-prod,#kq-pt-camp,#kq-pt-inv{min-width:560px}.kq-pt tbody th{position:sticky;left:0;z-index:1;background:#FFFFFF;padding-right:12px;box-shadow:1px 0 0 var(--rule);white-space:normal;min-width:118px;max-width:150px}
.kq-pt-cover li{grid-template-columns:118px minmax(0,1fr) 36px;gap:8px}.kq-pt .xl.cx{margin:6px 44px 0 126px!important}
.kq-pt-rec{padding:14px 16px}.kq-pt-rec .who{white-space:normal}
.kq-pt-sw{font-size:15px;gap:8px}.kq-pt-sw>span:first-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.kq-pt-sw label{padding:0 16px}}
@media (max-width:560px){.kq-pt-kpis{grid-template-columns:minmax(0,1fr)}.kq-pt-goals li{grid-template-columns:minmax(0,1fr)}.kq-pt-goals .gv{grid-column:1;grid-row:auto;text-align:left}.kq-pt .xl.cx{display:none}.kq-pt-plot{height:150px}.kq-pt{contain-intrinsic-block-size:auto 2400px}.kq-pt-days .col>i:last-child{border-radius:2px 2px 0 0}.kq-pt-days .cols{gap:1px}}
@media (max-width:360px){.kq-pt-days .xl small:nth-child(2){display:none}.kq-pt-scope .xw{display:none}.kq-pt-sheet{padding:18px 12px}.kq-pt-card{padding:14px 12px}.kq-pt-sw{font-size:14px;gap:6px}.kq-pt-sw label{padding:0 12px}.kq-pt-cover li{grid-template-columns:104px minmax(0,1fr) 34px}.kq-pt .xl.cx{margin:6px 42px 0 112px!important}}
@media (forced-colors:active){.kq-pt-gb,.kq-pt-gb i,.kq-pt-plot .col>i,.kq-pt-leg i,.kq-pt-stack i,.kq-pt-split i,.kq-pt-cover .cb,.kq-pt-cover .cb i,.kq-pt-cover .cb b{forced-color-adjust:none}}
/* end of the client portal example */
`;
