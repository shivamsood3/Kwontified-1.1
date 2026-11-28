// About and Why Kwontified: one job each.
//
// In the export the two pages did each other's work. About carried "how we work" (the
// approach, data and AI, the first 50 days) while Why Kwontified carried the company's eight
// values; both opened on "built by operators"; neither used the client logos or the two
// client quotes the home page has. Reviewed 2026-11-27 (About 53/100, Why 48/100) and
// approved by Jordan with these decisions: no company figures; client names, logos and
// quotes may be used; the client portal is shown as an illustrative example; nothing about
// fees or minimum terms; the current imagery stays.
//
//   About answers "who are these people?": story, leadership, values, clients, results,
//   credentials, press, offices, careers.
//   Why Kwontified answers "why hire them over the alternatives?": who it suits, a plain
//   comparison, the differences (each with a linked result), client voice, the portal, data
//   and AI, the first 50 days, three commitments, questions.
//
// Sections are moved whole wherever the export's own section fits; new ones are written here
// in the same markup. The client and press logo lists are left as markers
// (<!--kq-logos:clients-->, <!--kq-logos:press-->) that site-logos.mjs fills once it has
// written the logo files. The capability, channel and case study pages get a link to Why
// Kwontified beside their review button, and Careers gets the values in short.
//
// 2026-11-28 refinements (design 2026-11-28-site-refinements, items 5, 9, 12, 13, 15, 16, 17, 20,
// 22, 23): About drops the client logos and quotes, says Kwontified was founded in Seattle (Atlanta
// is the headquarters), rewrites Who we are, What we do, Our story, the hero's supporting line and
// the leadership summaries (no education, Elaine on the Amazon Fashion team), shows the press as six
// logo cards plus a logo band, and shows one skyline picture per office. Why Kwontified splits the
// comparison into its own section, turns how we work, the omni-channel strategy and the data
// section into steps, contrasts and columns with figure callouts, and shows the four client quotes
// (QUOTES in site-logos.mjs) in place of the logos. Careers gets value cards with their meanings.
//
// Runs after site-contact.mjs and before site-seo.mjs. Fails if a section it expects is
// missing or renamed, so a new export is looked at before this rearranges it.
import fs from "node:fs";
import path from "node:path";
import { portalSection, PORTAL_CSS } from "./portal-example.mjs";
import { quotesBlock, QUOTES_CSS } from "./site-logos.mjs";

const ROOT = process.cwd();
const DIR = path.join(ROOT, "public/_kq");
const fail = (m) => { throw new Error("site-about: " + m); };
const routes = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "site-routes.json"), "utf8")).map((r) => r.route));
const need = (...rs) => { for (const r of rs) if (!routes.has(r.split("#")[0].split("?")[0])) fail(`${r} is not a page on the site`); };
const read = (f) => fs.readFileSync(path.join(DIR, f), "utf8");
const once = (html, find, put, what) => {
  const n = html.split(find).length - 1;
  if (n !== 1) fail(`${what}: expected once, found ${n} times`);
  return html.replace(find, () => put);
};
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// ---- a page as: everything before its sections, the sections by heading, everything after ----
function page(file, expected) {
  const html = read(file);
  if (html.includes("data-kq-about")) fail(`${file}: already applied; run the whole build`);
  const a = html.indexOf("<main"), b = html.indexOf("</main>");
  if (a < 0 || b < 0) fail(`${file}: no <main>`);
  const start = html.indexOf(">", a) + 1, main = html.slice(start, b);
  const list = [];
  let depth = 0, at = -1, m;
  const re = /<(\/?)section\b[^>]*>/g;
  while ((m = re.exec(main))) {
    if (!m[1]) { if (depth === 0) at = m.index; depth++; }
    else if (--depth === 0) list.push(main.slice(at, m.index + m[0].length));
  }
  const by = {};
  for (const s of list) by[text((s.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/) || fail(`${file}: a section has no heading`))[1])] = s;
  const names = Object.keys(by);
  if (names.join(" | ") !== expected.join(" | ")) fail(`${file}: the sections changed.\n   expected: ${expected.join(" | ")}\n   found:    ${names.join(" | ")}`);
  return { html, head: html.slice(0, start), tail: html.slice(b), by };
}
const withId = (sec, id) => (/^<section\b[^>]*\sid="/.test(sec) ? sec.replace(/^(<section\b[^>]*\sid=")[^"]*/, (_, a) => a + id) : sec.replace(/^<section\b/, `<section id="${id}"`));

// ---- shared markup, in the export's own style ----
const PAD = "padding: clamp(64px, 7vw, 112px) clamp(20px, 4.4vw, 64px)";
const WRAP = '<div style="max-width: 1312px; margin: 0 auto">';
const H2 = "margin: 0; font-weight: 400; font-size: clamp(30px, 2.8vw, 40px); line-height: 1.06; letter-spacing: -0.025em; max-width: 12em";
const P = "margin: 0; max-width: 36em; font-size: clamp(18px, 1.53vw, 22px); line-height: 1.55";
const two = (left, right) => `<div style="display: flex; flex-wrap: wrap; gap: 40px 80px"><div style="flex: 1 1 360px; min-width: 0">${left}</div><div style="flex: 999 1 620px; min-width: 0">${right}</div></div>`;
const section = (id, title, bg, body, dark = false) => `<section id="${id}" aria-labelledby="${id}-title" style="${PAD}; background: ${bg}${dark ? "; color: #F8F6F1" : ""}">${WRAP}${body}</div></section>`;
const onPage = (items) => `<nav class="kq-onpage" aria-label="On this page"><ul>${items.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("")}</ul></nav>`;

need("/capabilities/retail-media", "/capabilities/creative-studio", "/capabilities/marketplace-operations", "/capabilities/analytics-forecasting", "/capabilities/agentic-commerce", "/capabilities/revenue-recovery",
  "/work", "/work/shortage-claims", "/work/sales-up-22-while-tacos-fell-3-7-points", "/about/careers", "/about/leadership", "/contact", "/client-sign-in", "/why-kwontified", "/about", "/perspectives");

// The categories Kwontified works in (Jordan, 2026-11-27: the site must not read as niche; "we
// will work with pretty much any product type that can be sold on these ecommerce and social
// channels"). One list, used on Why Kwontified and in About's answer about categories.
const CATEGORIES = [
  ["Fashion and accessories", "Apparel, footwear, handbags, swimwear, intimates, watches, jewelry, luggage and accessories"],
  ["Beauty and personal care", "Beauty, skincare, hair care and personal hygiene"],
  ["Health, food and consumables", "Health and wellness, supplements, consumer packaged goods, consumables, food and beverages"],
  ["Baby and pet", "Baby products and pet products"],
  ["Home and garden", "Home goods, housewares, household products, home appliances, and lawn and garden equipment"],
  ["Electronics", "Consumer electronics and small appliances"],
];
const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);

// =====================================================================================
// About
// =====================================================================================
const A = page("about.html", ["Built by marketplace operators.", "Who we are", "Our story", "Our approach", "Results from recent engagements", "Leadership", "In the press", "Data and AI behind the work", "Credentials held across the team", "How an engagement starts", "Questions people ask about Kwontified", "Get a first read on your marketplace business."]);
const W = page("why-kwontified.html", ["Why brands choose Kwontified.", "Built by operators", "How we solve problems", "One agile omni-channel strategy", "Decisions made from your data", "Service built for premium brands", "Our values", "Questions executives ask", "See how we would run your business."]);

// Hero (2026-11-28, item 20): the lead stays; the supporting line drops "from Atlanta, Georgia"
// (Kwontified was founded in Seattle; Atlanta is the headquarters) and takes the 1.6 line height
// every other hero's supporting line has.
let hero = A.by["Built by marketplace operators."];
hero = once(hero, '<p style="margin: 20px 0 0; font-size: 18px; line-height: 1.5; max-width: 34em">Since 2016 we have run advertising, creative and operations for premium consumer brands on Amazon, Walmart, Target Plus and five more channels, from Atlanta, Georgia, with offices in New York and Seattle.</p>',
  '<p style="margin: 20px 0 0; font-size: 18px; line-height: 1.6; max-width: 34em">Founded in Seattle in 2016 and headquartered in Atlanta, we run advertising, creative and operations for consumer brands on Amazon, Walmart, Target Plus and five more channels.</p>', "About: the hero's supporting line");

// Who we are (2026-11-28, item 17): what Kwontified is and who it serves, the facts in four tiles
// (founded in Seattle), and the six capabilities by their own names, each with its outcome.
let who = A.by["Who we are"];
const tiles = [["2016", "Founded in Seattle"], ["8", "Channels: six marketplaces and two social commerce channels"], ["3", "Offices: Atlanta (headquarters), New York and Seattle"], ["1P and 3P", "Vendor and seller accounts"]];
const tile = who.match(/<li style="background: #FDFCFA; padding: 24px 28px"><p style="([^"]*)">Since 2016<\/p><p style="([^"]*)">[^<]*<\/p><\/li>/) || fail("About: the three tiles changed");
who = who.replace(/(<ul style="margin: 48px 0 0;[^"]*">)[\s\S]*?(<\/ul>)/, (_, o, c) => o.replace("<ul ", '<ul class="kq-ab-tiles" ') + tiles.map(([n, l]) => `<li style="background: #FDFCFA; padding: 24px 28px"><p style="${tile[1]}">${n}</p><p style="${tile[2]}">${l}</p></li>`).join("") + c);
const CAPS = [
  ["/capabilities/retail-media", "Retail Media and Advertising", "Advertising on Amazon, Walmart, Target, Meta and TikTok, judged on the sales it adds."],
  ["/capabilities/creative-studio", "Creative Studio", "Photography, video, A+ Content and Storefronts, briefed from what converts."],
  ["/capabilities/marketplace-operations", "Marketplace Operations", "Catalog, inventory, promotions and compliance, run to protect margin."],
  ["/capabilities/analytics-forecasting", "Analytics and Forecasting", "Forecasts and dashboards a finance team can plan against."],
  ["/capabilities/agentic-commerce", "Agentic Commerce", "Product data that lets AI shopping assistants recommend your products accurately."],
  ["/capabilities/revenue-recovery", "Revenue Recovery", "Shortage and price claims recovered from Amazon, and their causes fixed."],
];
if (!who.includes("Reputation management</li></ul>")) fail('About: the "What we do" list changed');
who = who.replace(/(<h3 style="[^"]*">What we do<\/h3><ul style="[^"]*">)[\s\S]*?(<\/ul>)/, (_, o, c) => o + CAPS.map(([href, name, line]) => `<li style="padding: 14px 0; border-top: 1px solid #D3D9DF"><a href="${href}" style="color: #102A4C; font-weight: 500">${name}</a><br><span style="font-size: 16px; color: #626366">${line}</span></li>`).join("") + c);
{
  const m = who.match(/<p style="(margin: 0; max-width: 36em;[^"]*)">Kwontified runs marketplace businesses for premium consumer brands[\s\S]*?<\/p><p style="([^"]*)">Our reporting covers sales and margin, and explains what moved them\.<\/p>/) || fail("About: the Who we are paragraphs changed");
  who = who.replace(m[0], () => `<p style="${m[1]}">Kwontified is a marketplace agency. We run the marketplace and social commerce business for consumer brands in almost every category, from apparel, beauty and consumer packaged goods to consumer electronics, home goods and pet products.</p>` +
    `<p style="${m[2]}">One team runs advertising, creative, operations and forecasting for vendor and seller accounts, reports sales and margin with what moved them, and prepares brands for AI shopping assistants.</p>`);
}
who = withId(who, "who");

// Our story (2026-11-28, item 17): Seattle 2016, then the operators' background, then today.
let story = A.by["Our story"];
const cities = [...story.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map((m) => m[0]);
if (cities.length !== 3) fail("About: expected three city photographs in Our story (now replaced by the office images)");
const storyH2 = (story.match(/<h2 id="story-title"[^>]*>Our story<\/h2>/) || fail("About: no Our story heading"))[0];
story = section("story", "Our story", "#F8F6F1", two(
  `${storyH2}<dl class="kq-ab-dates"><div><dt>2016</dt><dd>Founded in Seattle</dd></div><div><dt>2017</dt><dd>First quoted in the national press</dd></div><div><dt>Today</dt><dd>Eight channels, three offices</dd></div></dl>`,
  `<p style="${P}">Kwontified was founded in Seattle in 2016 on one observation: brands that make excellent products often run marketplace businesses well below what those products could earn.</p>` +
  `<p style="${P}; margin-top: 20px">Its founders had managed these businesses themselves. Elaine Kwon managed the P&amp;L across 150+ luxury brands on the Amazon Fashion team; Jordan Taylor led digital marketing teams serving 11,000+ clients. They built one team that runs advertising, creative and operations to one agile omni-channel strategy, to close that gap.</p>` +
  `<p style="${P}; margin-top: 20px">Today that team manages eight channels, six marketplaces and two social commerce channels, from our headquarters in Atlanta and offices in New York and Seattle. We also prepare brands for the AI shopping assistants that now sit between the shopper and the purchase.</p>`,
)).replace(' aria-labelledby="story-title-title"', ' aria-labelledby="story-title"');

// Leadership (2026-11-28, item 23): the summaries carry no education, and Elaine worked on the
// Amazon Fashion team (she did not head it). The full bios on /about/leadership keep education.
let leaders = A.by["Leadership"];
leaders = once(leaders, "Leads client engagements and e-commerce operations. Former head of luxury at Amazon Fashion; Industry Leader for Ecommerce and Agentic Commerce at KeyBanc Capital Markets.",
  "Leads client engagements and e-commerce operations. On the Amazon Fashion team she managed the P&amp;L across 150+ luxury brands. Industry Leader for Ecommerce and Agentic Commerce at KeyBanc Capital Markets.", "About: Elaine's summary");
leaders = once(leaders, "Leads retail media, analytics, business intelligence and AI. Cornell BA and Notre Dame JD; speaks for KeyBanc Capital Markets on AI in retail and e-commerce.",
  "Leads retail media, analytics, business intelligence and AI. Co-founded Bergwind Marketing and led digital marketing teams serving 11,000+ clients. Speaks for KeyBanc Capital Markets on AI in retail and e-commerce.", "About: Jordan's summary");
leaders = once(leaders, "background: #F8F6F1", "background: #D6E0EA", "About: the leadership background");
if (/Cornell|Notre Dame|Pennsylvania|\bBA\b|\bJD\b|\bMIT\b|head of/i.test(text(leaders))) fail("About: a leadership summary names a school, a degree or a head claim");

// Values: the whole section from Why Kwontified
let values = withId(W.by["Our values"], "values");
values = once(values, "Eight values guide how we make decisions, build our team and work with every client.</p>", 'Eight values guide how we make decisions, build our team and work with every client. <a href="/about/careers" style="color: #102A4C">See open roles</a></p>', "About: the values introduction");

// Credentials: the two Amazon partner statuses first
let creds = withId(A.by["Credentials held across the team"], "credentials");
creds = creds.replace(/(<ul style="flex: 999 1 560px;[^"]*">)([\s\S]*?)(<\/ul>)/, (_, o, items, c) => {
  const lis = items.match(/<li\b[\s\S]*?<\/li>/g) || [];
  const first = lis.filter((l) => /Amazon Ads Partner|Service Provider Network/.test(l));
  if (lis.length !== 11 || first.length !== 2) fail("About: the credentials list changed");
  return o + [...first.sort((x) => (/Ads Partner/.test(x) ? -1 : 1)), ...lis.filter((l) => !first.includes(l))].join("") + c;
});
creds = once(creds, "background: #E1E9F1", "background: #D6E0EA", "About: the credentials background");

// Press (2026-11-28, item 15): one section in two parts. Six article cards, each with the outlet's
// logo (a marker site-logos.mjs fills from the home page's list), date and headline, three by
// two; then the publications logo wall as a full-width band on Linen, five to a row as on Home.
const pressSrc = A.by["In the press"];
const pieces = [...pressSrc.matchAll(/<li><a href="([^"]+)" target="_blank" rel="noopener" class="kq-press-card"><span style="[^"]*">([^<]+?) <span aria-hidden="true">·<\/span> ([A-Z][a-z]{2} \d{4})<\/span><span style="[^"]*">([^<]+)<\/span><span class="kq-sr"> \(opens in a new tab\)<\/span><\/a><\/li>/g)];
if (pieces.length !== 6) fail(`About: expected six press pieces, found ${pieces.length}`);
const press = `<section id="press" class="kq-ab-flush" aria-labelledby="press-stage-title" style="padding: 0; background: #E1E9F1"><div style="${PAD}">${WRAP}` +
  two(`<h2 id="press-stage-title" style="${H2}">In the press</h2>`,
    `<p style="margin: 0; max-width: 34em; font-size: 18px; line-height: 1.55">Our founders have been quoted on Amazon and marketplace retail by the outlets executives read. Six of those pieces are here, each with its date.</p><p style="margin: 16px 0 0; max-width: 34em; font-size: 18px; line-height: 1.55">For interviews and comment: <a href="mailto:press@kwontified.com" style="color: #102A4C">press@kwontified.com</a>. <a href="/perspectives?type=press" style="color: #102A4C">Press releases</a></p>`) +
  `<ul class="kq-ab-press">${pieces.map(([, href, outlet, date, title]) => `<li><a href="${href}" target="_blank" rel="noopener" class="kq-press-card"><span class="kq-press-logo"><!--kq-logo:${outlet.replace(/&amp;/g, "&")}--></span><span class="kq-press-date">${date}</span><span class="kq-press-title">${title}</span><span class="kq-sr"> (opens in a new tab)</span></a></li>`).join("")}</ul>` +
  `</div></div><div class="kq-logo-band" style="background: #D6E0EA; padding: clamp(40px, 4.5vw, 64px) clamp(20px, 4.4vw, 64px)">${WRAP}<h3 class="kq-ab-band-title">Publications that have featured Kwontified</h3><!--kq-logos:press--></div></div></section>`;

// Offices (2026-11-28, item 16): one picture per city, the skyline from a sunlit window (JPEG in
// site-src/assets; site-images.mjs writes the WebP sizes), with the addresses.
const OFFICES = [
  ["Atlanta (headquarters)", "7000 Central Parkway, Suite 1100<br>Atlanta, GA 30328", "office-atlanta", "Atlanta’s skyline rising above green treetops in soft morning haze"],
  ["New York", "175 Greenwich Street, 38th Floor<br>New York, NY 10007", "office-new-york", "Midtown Manhattan’s skyline across the East River, with the Empire State Building, in soft haze"],
  ["Seattle", "1201 Third Avenue, Suite 2200<br>Seattle, WA 98101", "office-seattle", "Seattle’s skyline with the Space Needle and Mount Rainier, above green treetops in soft haze"],
];
const footer = A.html.slice(A.html.lastIndexOf("<footer"));
for (const [, addr] of OFFICES) if (!text(footer).includes(text(addr.split("<br>")[0]))) fail("About: an office address differs from the footer's: " + addr);
const offices = section("offices", "Offices", "#F8F6F1",
  `<h2 id="offices-title" style="${H2}">Offices</h2><ul class="kq-ab-offices">${OFFICES.map(([city, addr, img, alt]) => `<li><img loading="lazy" decoding="async" src="/assets/${img}.jpg" alt="${alt}" style="width: 100%; aspect-ratio: 4 / 3; display: block; border-radius: 2px; object-fit: cover"><h3>${city}</h3><p>${addr}</p></li>`).join("")}</ul>` +
  `<p class="kq-ab-reach"><a href="tel:+14048739148">404.873.9148</a> <a href="mailto:contact@kwontified.com">contact@kwontified.com</a> <a href="/contact">Request a marketplace review</a></p>`);

const results = withId(A.by["Results from recent engagements"], "results");
// About's answer about categories: the same list, in a sentence
let aboutFaq = withId(A.by["Questions people ask about Kwontified"], "questions");
{
  const old = aboutFaq.match(/Kwontified focuses on premium consumer brands in beauty, fashion and consumables[^<]*/) || fail("About: the answer about product categories changed");
  aboutFaq = aboutFaq.replace(old[0], () => "Kwontified works with consumer brands in almost every category that sells on marketplaces and social channels: " + CATEGORIES.map(([, items]) => lower(items)).join("; ") + ". If a product can be sold on these channels, we will most likely work with it.");
}
// No client logos or quotes on About (2026-11-28, items 5 and 22: Home only, and Home and Why Kwontified)
const aboutMain = [
  hero,
  onPage([["#story", "Our story"], ["#leadership", "Leadership"], ["#values", "Values"], ["#results", "Results"], ["#credentials", "Credentials"], ["#press", "Press"], ["#offices", "Offices"], ["/about/careers", "Careers"]]),
  who, story, leaders, values, results, creds, press, offices,
  aboutFaq, A.by["Get a first read on your marketplace business."],
].join("\n");

// =====================================================================================
// Why Kwontified
// =====================================================================================
// Who it suits (2026-11-28, item 12): the four fit statements as a 2 x 2 of short cards, the six
// categories as a grid of tiles, the "Not on the list?" note under it.
const fit = section("fit", "fit", "#E1E9F1", two(
  `<h2 id="fit-title" style="${H2}">Who we are the right fit for</h2><p style="margin: 24px 0 0; max-width: 26em">Kwontified is an agency. Our team runs your marketplace accounts from inside them; we do not sell software.</p>`,
  `<ul class="kq-ab-fit"><li>Consumer brands in almost any category that sells on marketplaces and social channels.</li><li>Sellers and vendors alike: seller accounts, vendor accounts or both, on one marketplace or several.</li><li>Brands at every stage, from launch to established.</li><li>Teams that want one partner accountable for advertising, creative, operations and reporting, working to a plan they approve.</li></ul>` +
  `<h3 class="kq-ab-sub kq-ab-catsh">Categories we work in</h3><dl class="kq-ab-cats">${CATEGORIES.map(([g, items]) => `<div><dt>${g}</dt><dd>${items}</dd></div>`).join("")}</dl><p class="kq-ab-catnote">Not on the list? If a product can be sold on these marketplaces and social channels, we will most likely work with it.</p>`,
));
// Compared with the alternatives: its own section and heading; the Kwontified column stays navy,
// with a check in each of its cells.
const CHECK = '<svg class="kq-ab-ck" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9.25" fill="#F8F6F1"></circle><path d="M6 10.3l2.7 2.7L14.2 7.4" fill="none" stroke="#102A4C" stroke-width="1.8" stroke-linecap="square"></path></svg>';
const kq = (t) => `<td data-th="Kwontified"><span class="kq-ab-kq">${CHECK}<span>${t}</span></span></td>`;
const compare = section("compare", "compare", "#F8F6F1", `<h2 id="compare-title" style="${H2}">Compared with the alternatives</h2><p style="margin: 24px 0 0; max-width: 40em">How the three usually differ.</p>
<table class="kq-ab-cmp" aria-labelledby="compare-title"><thead><tr><td></td><th scope="col">An in-house team alone</th><th scope="col">Several specialist agencies</th><th scope="col">Kwontified</th></tr></thead><tbody>
<tr><th scope="row">Who owns the plan</th><td data-th="An in-house team alone">Your team, alongside everything else it runs</td><td data-th="Several specialist agencies">Each agency, for its own channel or service</td>${kq("One team, to one plan you approve across every marketplace")}</tr>
<tr><th scope="row">Advertising, creative and operations</th><td data-th="An in-house team alone">Hired and managed role by role</td><td data-th="Several specialist agencies">Split across vendors, so advertising can outrun the stock behind it</td>${kq("Run together: the team that plans your advertising also runs the account behind it")}</tr>
<tr><th scope="row">Reporting</th><td data-th="An in-house team alone">Built and maintained by your team</td><td data-th="Several specialist agencies">A separate report from each vendor</td>${kq("One portal: a dashboard for each channel and a written update every week")}</tr>
<tr><th scope="row">Marketplace experience</th><td data-th="An in-house team alone">Depends on who you can hire</td><td data-th="Several specialist agencies">Deep in one specialty</td>${kq("Led by operators from the Amazon Fashion team and from digital marketing teams serving 11,000+ clients")}</tr>
</tbody></table>`);

let ops = withId(W.by["Built by operators"], "operators");
ops = once(ops, ">Built by operators</h2>", ">Led by people who managed these businesses</h2>", "Why: the operators heading");

// The three restructured sections share their pieces: the export's still life and its "What you
// see" box, a figure callout for the linked result.
const partsOf = (sec, what) => ({
  img: (sec.match(/<img\b[^>]*>/) || fail(`Why: ${what} has no picture`))[0],
  see: (sec.match(/<div style="margin-top: 40px; padding: 28px 32px;[^"]*">\s*<p[^>]*>What you see<\/p>[\s\S]*?<\/div>/) || fail(`Why: ${what} has no "What you see" box`))[0].replace('<div style="margin-top: 40px; ', '<div class="kq-ab-see" style="margin-top: 0; '),
  paras: [...sec.matchAll(/<p style="margin: 0; max-width: 36em;[^"]*">([\s\S]*?)<\/p>/g)].map((m) => m[1]),
});
const figure = (nums, caption) => `<figure class="kq-ab-fig"><div class="kq-ab-fign">${nums.map(([n, l]) => `<p><span>${n}</span>${l}</p>`).join("")}</div><figcaption>${caption}</figcaption></figure>`;
const split = (img, right) => `<div class="kq-ab-split"><div class="kq-ab-split-pic">${img}</div><div class="kq-ab-split-txt">${right}</div></div>`;
const sameText = (got, want, what) => { if (text(got) !== text(want)) fail(`Why: the ${what} changed.\n   expected: ${text(want)}\n   found:    ${text(got)}`); };

// How we solve problems (item 12): three steps from the existing sentences, then the $781K result
// as a figure callout, then "What you see".
const solveSrc = W.by["How we solve problems"], sv = partsOf(solveSrc, "How we solve problems");
sameText(sv.paras.join(" "), "We find the cause before we choose the fix. A drop in sales gets traced through traffic, conversion, price, Buy Box, inventory and ad delivery until the data shows why it happened. Then we fix the problem and the process that allowed it. For a kitchen appliance vendor, we recovered $781K in shortage claims, then fixed the causes and cut the shortage rate 72%.", "How we solve problems paragraph");
const solve = section("how", "approach", "#E1E9F1", `<h2 id="how-title" style="${H2}">How we solve problems</h2>` +
  `<ol class="kq-steps"><li><h3>Find the cause</h3><p>We find the cause before we choose the fix. A drop in sales gets traced through traffic, conversion, price, Buy Box, inventory and ad delivery until the data shows why it happened.</p></li>` +
  `<li><h3>Fix the problem</h3><p>We fix the problem itself, with a recommendation and the numbers behind it.</p></li>` +
  `<li><h3>Fix the process that allowed it</h3><p>Then we fix the process that allowed the problem, so it stops recurring.</p></li></ol>` +
  split(sv.img, figure([["$781K", "recovered in shortage claims"], ["72%", "cut in the shortage rate"]], 'For a kitchen appliance vendor, we <a href="/work/shortage-claims">recovered $781K in shortage claims</a>, then fixed the causes and cut the shortage rate 72%.') + sv.see));

// One agile omni-channel strategy (item 12): the old plan against ours, from the first two
// paragraphs; three principles from the third and fourth; "What you see".
const omniSrc = W.by["One agile omni-channel strategy"], om = partsOf(omniSrc, "One agile omni-channel strategy");
let oparts;
{
  const all = om.paras.join(" ");
  const cuts = ["We work differently.", "It is agile because", "It stays yours:", "Within a channel we work the way you prefer."];
  let rest = all; oparts = [];
  for (const c of cuts) { const i = rest.indexOf(c); if (i < 1) fail(`Why: the omni-channel paragraph no longer has "${c}"`); oparts.push(rest.slice(0, i).trim()); rest = rest.slice(i); }
  oparts.push(rest.trim());
  if (!oparts[0].startsWith("A traditional multi-channel plan")) fail("Why: the omni-channel paragraph no longer starts with the traditional plan");
}
const omni = section("omni-channel", "omni", "#F8F6F1", two(
  `<h2 id="omni-channel-title" style="${H2}">One agile omni-channel strategy</h2><div class="kq-ab-headpic">${om.img}</div>`,
  `<div class="kq-contrast"><div><h3>A traditional multi-channel plan</h3><p>${oparts[0]}</p></div><div class="kq-contrast-ours"><h3>One agile omni-channel strategy</h3><p>${oparts[1].replace(/^We work differently\.\s*/, "")}</p></div></div>`,
)) .replace(/<\/div><\/section>$/, () => `<ul class="kq-ab-principles"><li><h3>Built per channel</h3><p>${oparts[4]}</p></li><li><h3>Reviewed weekly</h3><p>${oparts[2]}</p></li><li><h3>Your approval</h3><p>${oparts[3]}</p></li></ul>${om.see}</div></section>`);

// Decisions made from your data (item 12): three columns from the existing sentences, the pet
// supplements result as a figure callout linked to its case study, "What you see".
const dataSrc = W.by["Decisions made from your data"], dt = partsOf(dataSrc, "Decisions made from your data");
sameText(dt.paras.join(" "), "Every recommendation starts with your own account data: sales, traffic, search terms, inventory and ad performance across every marketplace you sell on. Benchmarks give context. Your data decides. We judge spend on profit and incrementality. For a pet supplements brand, Amazon sales grew 22% while TACoS fell 3.7 points. Forecasts come in conservative, standard and reach scenarios, so you plan against a range.", "data paragraph");
if (!dataSrc.includes('<a href="/work" style="font-size: 18px">See the case studies</a>')) fail("Why: the data section's case studies link changed");
const data = section("your-data", "data", "#E1E9F1", `<h2 id="your-data-title" style="${H2}">Decisions made from your data</h2>` +
  `<div class="kq-cols3"><div><h3>Your account data</h3><p>Every recommendation starts with your own account data: sales, traffic, search terms, inventory and ad performance across every marketplace you sell on.</p></div>` +
  `<div><h3>Benchmarks for context</h3><p>Benchmarks give context. Your data decides. We judge spend on profit and incrementality.</p></div>` +
  `<div><h3>Forecasts as ranges</h3><p>Forecasts come in conservative, standard and reach scenarios, so you plan against a range.</p></div></div>` +
  split(dt.img, figure([["+22%", "Amazon sales"], ["−3.7 pts", "TACoS"]], 'For a pet supplements brand, <a href="/work/sales-up-22-while-tacos-fell-3-7-points">Amazon sales grew 22% while TACoS fell 3.7 points</a>. <a href="/work">See the case studies</a>') + dt.see));

const btn = (A.by["Get a first read on your marketplace business."].match(/<a class="kq-btn kq-btn-light" href="\/contact"[^>]*>/) || fail("no review button to copy"))[0];
const midCta = `<div class="kq-ab-ask"><p>Want to see where we would start on your account? A senior team member reads every request.</p>${btn}Request a marketplace review</a></div>`;

const portal = portalSection({ section, two, H2, P });

const commitments = section("commitments", "commitments", "#E1E9F1",
  `<h2 id="commitments-title" style="${H2}">Three commitments</h2><p style="margin: 24px 0 0; max-width: 34em; font-size: 18px; line-height: 1.5">They come from the eight values we hire and work by. <a href="/about#values" style="color: #102A4C">Read all eight</a></p>
<ol class="kq-ab-commit"><li><h3>You hear about problems from us first</h3><p>As soon as we see one, along with what we are doing about it.</p></li><li><h3>Work is reviewed before it reaches you</h3><p>And we tell you plainly when something can be better, including our own work.</p></li><li><h3>Senior people stay on your account</h3><p>The leaders who shape your strategy stay involved long after onboarding, and still read the search-term reports and case logs themselves.</p></li></ol>`);

// "Service built for premium brands" is not carried over: its points are now made where they
// can be seen (the portal section, the third commitment, and the question "Who works on our account?").
for (const k of ["named team", "senior leaders", "portal holds every dashboard"]) if (!W.by["Service built for premium brands"].includes(k)) fail(`Why: the service section changed (no "${k}"); check what is being dropped`);

// Questions: the three about the omni-channel strategy become one
let faq = withId(W.by["Questions executives ask"], "questions");
{
  const items = faq.match(/<details\b[\s\S]*?<\/details>/g) || [];
  if (items.length !== 10) fail(`Why: expected 10 questions, found ${items.length}`);
  const q = (d) => text((d.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/) || [])[1] || "");
  const gone = ["What does the omni-channel strategy cover?", "How is that different from a multi-channel strategy?"];
  const keep = "What is an agile omni-channel strategy?";
  for (const g of [...gone, keep]) if (!items.some((d) => q(d) === g)) fail(`Why: the question "${g}" is missing`);
  const pStyle = (items[0].match(/<p style="([^"]*)">/) || fail("Why: no answer style"))[1];
  for (const d of items) {
    if (gone.includes(q(d))) faq = faq.replace(d, "");
    else if (q(d) === keep) faq = faq.replace(d, d.replace(keep, "What is an agile omni-channel strategy, and how is it different from multi-channel?").replace(/<p style="[^"]*">[\s\S]*<\/p>/, `<p style="${pStyle}">It is one strategy that connects every place your customers shop: marketplaces and other e-commerce channels, brick-and-mortar stores and your brand website. Each channel and marketplace has its own strategy, with sales, margin, advertising and inventory targets that you approve, and each one is planned with the others in view. A traditional multi-channel strategy runs each channel on its own budget and calendar, usually set once a year. We review ours against live sales, inventory and advertising data every week and adjust it as conditions change. Budgets still belong to each channel: nothing moves between channels or marketplaces without your approval.</p>`));
  }
  if ((faq.match(/<details\b/g) || []).length !== 8) fail("Why: expected 8 questions after merging");
  // the portal answer says what the example shows: tables export to CSV
  faq = once(faq, "Tables export to CSV or Excel.", "Tables export to CSV.", "Why: the portal question's export sentence");
}

// What clients say (items 21, 22): the four quotes on navy, the same block as Home, then the
// mid-page review button. No client logos here (item 5: Home only).
const clientsSay = `<section id="clients-say" class="kq-ab-say" aria-labelledby="clients-say-title" style="${PAD}; background: #102A4C; color: #F8F6F1">${WRAP}<h2 id="clients-say-title" style="${H2}; color: #F8F6F1">What clients say</h2><div class="kq-ab-quotewrap">${quotesBlock()}</div>${midCta}</div></section>`;
const whyMain = [
  W.by["Why brands choose Kwontified."],
  onPage([["#fit", "Who it suits"], ["#how", "How we work"], ["#clients-say", "Clients"], ["#portal", "The portal"], ["#first-50-days", "First 50 days"], ["#commitments", "Commitments"], ["#questions", "Questions"]]),
  fit, compare, ops, solve, omni, data, clientsSay, portal,
  withId(A.by["Data and AI behind the work"], "data-ai"), withId(A.by["How an engagement starts"], "first-50-days"), commitments, faq, W.by["See how we would run your business."],
].join("\n");

// ---- styles for the new pieces (both pages) ----
const CSS = `<style data-kq-about>
/* About and Why Kwontified (scripts/site-about.mjs) */
main section[id]{scroll-margin-top:96px}
/* these two pages carry many sections: closer together than the export's default */
main>section:not(.kq-hero):not(.kq-close):not(.kq-ab-mid):not(.kq-ab-flush){padding-top:clamp(56px,6.2vw,96px)!important;padding-bottom:clamp(56px,6.2vw,96px)!important}
.kq-ab-flush>div:first-child{padding-top:clamp(56px,6.2vw,96px)!important;padding-bottom:clamp(48px,5vw,80px)!important}
@media (min-width:1100px){.kq-ab-tiles{grid-template-columns:repeat(4,minmax(0,1fr))!important}}
.kq-onpage{background:#F8F6F1;border-bottom:1px solid #D3D9DF;padding:0 clamp(20px,4.4vw,64px)}
.kq-onpage ul{list-style:none;max-width:1312px;margin:0 auto;padding:0;display:flex;gap:0 28px;overflow-x:auto;scrollbar-width:none;font-size:16px}
.kq-onpage ul::-webkit-scrollbar{display:none}
.kq-onpage a{display:flex;align-items:center;min-height:52px;white-space:nowrap;color:#102A4C;text-decoration:none}
.kq-onpage a:hover{text-decoration:underline;text-underline-offset:4px}
.kq-ab-sub{margin:56px 0 0;font-weight:500;font-size:22px;line-height:1.25;color:#102A4C}
.kq-ab-dates{margin:32px 0 0;display:flex;flex-direction:column;max-width:420px}
.kq-ab-dates>div{display:flex;gap:20px;padding:14px 0;border-top:1px solid #D3D9DF}
.kq-ab-dates dt{flex:0 0 72px;font-size:18px;font-weight:500;color:#102A4C}
.kq-ab-dates dd{margin:0;font-size:18px;line-height:1.4}
/* press: six cards (outlet logo, date, headline), three by two, then the logo band */
.kq-ab-press{list-style:none;margin:48px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
#press .kq-press-card{display:flex;flex-direction:column;gap:14px;height:100%;padding:28px;background:#FDFCFA}
#press .kq-press-card:hover{background:#FDFCFA}
#press .kq-press-card:hover .kq-press-title{text-decoration:underline;text-underline-offset:4px}
.kq-press-logo{display:flex;align-items:center;height:44px}
.kq-press-logo img{width:auto!important;max-width:100%;height:auto!important;max-height:44px}
.kq-press-date{font-size:15px;color:#626366}
.kq-press-title{font-size:21px;line-height:1.3;letter-spacing:-.01em;color:#262524}
.kq-ab-band-title{margin:0 0 28px;font-weight:500;font-size:18px;line-height:1.3;color:#102A4C}
#press .kq-logo-band div.kq-ab-logowrap.kq-logos>ul[aria-label^="Publications"]{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:28px 40px!important;margin:0;padding:0;list-style:none}
#press .kq-logo-band div.kq-ab-logowrap.kq-logos>ul>li{min-width:0;flex:none!important;display:flex;align-items:center;justify-content:center;min-height:52px}
#press .kq-logo-band div.kq-ab-logowrap.kq-logos>ul>li>img{max-width:100%!important;height:auto!important}
/* What clients say (Why Kwontified): the shared quote cards on navy */
${QUOTES_CSS}
.kq-ab-quotewrap{margin-top:44px}
.kq-ab-ask{margin-top:clamp(40px,5vw,72px);padding-top:clamp(28px,3vw,40px);border-top:1px solid #244676;display:flex;flex-wrap:wrap;gap:24px 64px;align-items:center;justify-content:space-between}
.kq-ab-ask p{margin:0;font-size:clamp(20px,1.8vw,26px);line-height:1.3;letter-spacing:-.01em;max-width:26em}
.kq-ab-offices{list-style:none;margin:40px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:32px 24px}
.kq-ab-offices h3{margin:16px 0 0;font-weight:500;font-size:20px;line-height:1.25;color:#102A4C}
.kq-ab-offices p{margin:6px 0 0;font-size:17px;line-height:1.5}
.kq-ab-reach{margin:40px 0 0;display:flex;flex-wrap:wrap;gap:8px 36px;font-size:18px}
.kq-ab-reach a{color:#102A4C;padding:8px 0}
/* Who it suits: four fit cards, two by two; the categories as tiles */
.kq-ab-fit{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;font-size:19px;line-height:1.45}
.kq-ab-fit li{background:#FDFCFA;padding:24px 26px;color:#262524}
.kq-ab-catsh{margin-top:48px}
.kq-ab-cats{margin:16px 0 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.kq-ab-cats>div{background:#FDFCFA;padding:20px 22px}
.kq-ab-cats dt{font-weight:500;font-size:17px;color:#102A4C}
.kq-ab-cats dd{margin:6px 0 0;font-size:16px;line-height:1.45;color:#262524}
.kq-ab-catnote{margin:20px 0 0;font-size:17px;line-height:1.5;max-width:40em}
/* Compared with the alternatives */
.kq-ab-cmp{width:100%;margin:40px 0 0;border-collapse:collapse;font-size:17px;line-height:1.45;background:#FDFCFA}
.kq-ab-cmp th,.kq-ab-cmp td{padding:18px 20px;text-align:left;vertical-align:top;border-bottom:1px solid #D3D9DF}
.kq-ab-cmp thead th{font-weight:500;font-size:16px;color:#262524;background:#D6E0EA}
.kq-ab-cmp thead td{background:#D6E0EA}
.kq-ab-cmp tbody th{font-weight:500;color:#102A4C;width:22%}
.kq-ab-cmp td{width:26%}
.kq-ab-cmp thead th:last-child,.kq-ab-cmp tbody td:last-child{background:#102A4C;color:#F8F6F1;border-bottom-color:#244676}
.kq-ab-kq{display:flex;gap:12px;align-items:flex-start}
.kq-ab-ck{flex:none;margin-top:2px}
/* How we solve problems, the omni-channel strategy, decisions from data */
.kq-steps{list-style:none;margin:40px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.kq-steps li{position:relative;background:#FDFCFA;padding:28px 28px 30px}
.kq-steps h3,.kq-cols3 h3,.kq-ab-principles h3,.kq-contrast h3{margin:0;font-weight:500;font-size:21px;line-height:1.25;color:#102A4C}
.kq-steps p,.kq-cols3 p,.kq-ab-principles p{margin:10px 0 0;font-size:17px;line-height:1.55}
.kq-ab-split{margin-top:12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:stretch}
.kq-ab-split-pic img{width:100%;height:100%!important;min-height:100%;aspect-ratio:auto!important;object-fit:cover;display:block;border-radius:2px}
.kq-ab-split-txt{display:flex;flex-direction:column;gap:12px}
.kq-ab-fig{margin:0;background:#102A4C;color:#F8F6F1;padding:clamp(24px,2.6vw,36px)}
.kq-ab-fign{display:flex;flex-wrap:wrap;gap:16px 48px}
.kq-ab-fign p{margin:0;font-size:16px;line-height:1.4;color:#C9D4DF}
.kq-ab-fign span{display:block;margin-bottom:4px;font-size:clamp(38px,3.4vw,52px);line-height:1;letter-spacing:-.03em;color:#F8F6F1}
.kq-ab-fig figcaption{margin-top:20px;font-size:17px;line-height:1.55;color:#F8F6F1}
.kq-ab-fig a{color:#F8F6F1;text-underline-offset:4px}
.kq-ab-see{flex:1 1 auto}
.kq-ab-headpic{margin-top:32px;max-width:640px}
.kq-ab-headpic img{width:100%;aspect-ratio:3 / 2;display:block;border-radius:2px;object-fit:cover}
.kq-contrast{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.kq-contrast>div{padding:28px;background:#FDFCFA;border:1px solid #D3D9DF}
.kq-contrast p{margin:12px 0 0;font-size:17px;line-height:1.55}
.kq-contrast>.kq-contrast-ours{background:#102A4C;border-color:#102A4C;color:#F8F6F1}
.kq-contrast>.kq-contrast-ours h3{color:#F8F6F1}
.kq-ab-principles{list-style:none;margin:40px 0 12px;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.kq-ab-principles li{background:#E1E9F1;padding:28px}
.kq-cols3{margin-top:40px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.kq-cols3>div{background:#FDFCFA;padding:28px}
.kq-ab-commit{list-style:none;margin:48px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:12px}
.kq-ab-commit li{background:#FDFCFA;padding:32px}
.kq-ab-commit h3{margin:0;font-weight:500;font-size:22px;line-height:1.25;color:#102A4C}
.kq-ab-commit p{margin:12px 0 0;font-size:18px;line-height:1.55}
${PORTAL_CSS}
@media (max-width:1000px){
.kq-ab-press{grid-template-columns:repeat(2,minmax(0,1fr))}
.kq-steps,.kq-cols3,.kq-ab-principles{grid-template-columns:minmax(0,1fr)}
.kq-ab-split{grid-template-columns:minmax(0,1fr)}.kq-ab-split-pic img{height:auto!important;aspect-ratio:3 / 2!important}
.kq-ab-cats{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:760px){
.kq-ab-press{grid-template-columns:minmax(0,1fr)}
#press .kq-logo-band div.kq-ab-logowrap.kq-logos>ul[aria-label^="Publications"]{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px 16px!important}
#press .kq-logo-band div.kq-ab-logowrap.kq-logos>ul>li{min-height:44px}
.kq-ab-fit{grid-template-columns:minmax(0,1fr);font-size:18px}
.kq-contrast{grid-template-columns:minmax(0,1fr)}
.kq-ab-cmp thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.kq-ab-cmp,.kq-ab-cmp tbody,.kq-ab-cmp tr,.kq-ab-cmp th,.kq-ab-cmp td{display:block;width:auto}
.kq-ab-cmp{background:none}
.kq-ab-cmp tr{margin-top:14px;background:#FDFCFA}
.kq-ab-cmp tbody th{width:auto;padding-bottom:6px;border-bottom:0;font-size:19px}
.kq-ab-cmp td{width:auto}
.kq-ab-cmp td{padding-top:8px;padding-bottom:8px;font-size:16px}.kq-ab-cmp tbody td:last-child{padding-top:14px;padding-bottom:16px}
.kq-ab-cmp td::before{content:attr(data-th);display:block;margin-bottom:2px;font-size:14px;font-weight:500;color:#626366}
.kq-ab-cmp tbody td:last-child::before{color:#DCBF85}
}
@media (max-width:600px){
.kq-ab-tiles{grid-template-columns:1fr 1fr!important}.kq-ab-tiles li{padding:18px 16px!important}
#values ol{margin-top:32px!important;gap:8px!important}#values ol>li{padding:20px!important}#values ol>li>svg{display:none}
#values ol>li>p:last-child{margin-top:8px!important;font-size:16px!important;line-height:1.5!important}
#values ol>li>p:first-of-type{display:none}#values ol>li>h3{margin-top:0!important}
#leadership div[style*="grid-template-columns"]{grid-template-columns:1fr 1fr!important;gap:24px 16px!important;margin-top:32px!important}
#leadership article img{width:min(150px,100%)!important}
#press .kq-press-card{padding:22px}.kq-press-title{font-size:19px}
.kq-ab-offices{gap:24px!important}.kq-ab-offices img{aspect-ratio:3 / 2!important}
.kq-ab-quotewrap{margin-top:32px}
/* on a phone the still lifes beside each argument add length and no information */
:is(#who,#operators,#omni-channel) img{display:none!important}
:is(#who,#omni-channel) div:has(>img){display:none!important}
.kq-ab-split-pic{display:none}
.kq-steps li,.kq-cols3>div,.kq-ab-principles li,.kq-contrast>div,.kq-ab-fit li{padding:22px}
.kq-ab-cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.kq-ab-cats>div{padding:16px}
.kq-ab-commit{margin-top:32px}.kq-ab-commit li{padding:22px}
}
</style>`;

// the questions in the page's structured data follow the questions on the page
function faqData(html, file) {
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  const qa = [...main.matchAll(/<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => ({ "@type": "Question", name: text(m[1]), acceptedAnswer: { "@type": "Answer", text: text(m[2]) } }));
  let n = 0;
  html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (all, body) => {
    let j; try { j = JSON.parse(body); } catch { return all; }
    if (j["@type"] !== "FAQPage") return all;
    n++; j.mainEntity = qa;
    return `<script type="application/ld+json">${JSON.stringify(j)}</script>`;
  });
  if (n !== 1) fail(`${file}: expected one FAQPage block, found ${n}`);
  return html;
}

function finish(P, main, file) {
  let html = P.head + "\n" + main + "\n" + P.tail;
  html = once(html, "</head>", CSS + "</head>", `${file}: </head>`);
  html = faqData(html, file);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) fail(`${file}: an id is used twice: ${[...new Set(dup)].join(", ")}`);
  for (const m of html.matchAll(/<nav class="kq-onpage"[\s\S]*?<\/nav>/g)) for (const a of m[0].matchAll(/href="#([^"]+)"/g)) if (!ids.includes(a[1])) fail(`${file}: the page menu points at #${a[1]}, which is not on the page`);
  fs.writeFileSync(path.join(DIR, file), html);
  return (text(main).split(" ").length);
}
const aboutWords = finish(A, aboutMain, "about.html");
const whyWords = finish(W, whyMain, "why-kwontified.html");

// =====================================================================================
// Careers: the values as eight cards, each with its one-line meaning (the first sentence of its
// meaning in Our values); and the styles for the four "Who we hire" cards, which are marked up in
// site-src/pages/Careers.html (2026-11-28, item 9). Capability, channel and case study pages: a
// way to Why Kwontified.
// =====================================================================================
{
  const f = "about--careers.html";
  let h = read(f);
  const vals = [...W.by["Our values"].matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>\s*<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => [m[1].trim(), m[2].trim()]);
  if (vals.length !== 8) fail("expected eight values with their meanings, found " + vals.length);
  // each value as it applies to the person doing the work (the page is written to candidates; QA content-50).
  // Same meaning as Our values on About, which speaks to clients.
  const FOR_YOU = {
    "Trust": "You do what you say, when you say you will.",
    "Radical Transparency & Accountability": "You raise a problem the day you see it, with what you are doing about it.",
    "Ownership Mentality": "You don’t wait to be asked.",
    "Bias for Action": "When you see a risk, you deal with it before it causes harm.",
    "White Gloves, Dirty Hands": "You bring senior-level polish to every meeting and deliverable, and you still read the search-term reports and case logs yourself.",
    "We Raise the Bar Together": "Your work is reviewed before it reaches a client, and you say plainly when something can be better, including your own work.",
    "Curious with Care": "You learn a client’s brand, customers and margins before you act, and you test ideas instead of assuming them.",
    "Same Team, Same Mission": "You work to one shared plan with the client’s team, and you step up when a quarter gets hard.",
  };
  const at = h.indexOf("Questions candidates ask"), sec = h.lastIndexOf("<section", at);
  if (at < 0 || sec < 0) fail("Careers: no questions section to put the values before");
  if ((h.match(/class="kq-hire-card"/g) || []).length !== 4) fail('Careers: expected the four "Who we hire" cards (class kq-hire-card) in Careers.html');
  h = h.slice(0, sec) + section("values", "values", "#F8F6F1",
    `<h2 id="values-title" style="${H2}">The values we hire and work by</h2>` +
    `<ul class="kq-vcards">${vals.map(([n]) => `<li class="kq-vcard"><h3>${n}</h3><p>${FOR_YOU[text(n)] || fail(`Careers: no candidate line for the value "${text(n)}"`)}</p></li>`).join("")}</ul><p style="margin: 32px 0 0"><a href="/about#values" style="font-size: 18px; color: #102A4C">What each one means in practice</a></p>`,
  ) + "\n" + h.slice(sec);
  const CCSS = `<style data-kq-careers>
/* Careers (scripts/site-about.mjs): Who we hire, two by two; the values, four / two / one to a row */
.kq-hire{margin-top:48px;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
@media (min-width:760px){.kq-hire{grid-template-columns:repeat(2,minmax(0,1fr))}}
.kq-hire-card{background:#FDFCFA;border:1px solid #D3D9DF;padding:clamp(24px,2.6vw,36px)}
.kq-hire-card h3{margin:0;font-weight:500;font-size:22px;line-height:1.25;color:#102A4C}
.kq-hire-card p{margin:12px 0 0;font-size:17px;line-height:1.6}
.kq-vcards{list-style:none;margin:40px 0 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
@media (min-width:640px){.kq-vcards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:1100px){.kq-vcards{grid-template-columns:repeat(4,minmax(0,1fr))}}
.kq-vcard{background:#FDFCFA;border:1px solid #D3D9DF;padding:24px 24px 26px;min-width:0}
.kq-vcard h3{margin:0;font-weight:500;font-size:19px;line-height:1.3;color:#102A4C}
.kq-vcard p{margin:10px 0 0;font-size:16px;line-height:1.55}
</style>`;
  h = once(h, "</head>", CCSS + "</head>", "Careers: </head>");
  fs.writeFileSync(path.join(DIR, f), h);
}
let linked = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!/^(capabilities--|channels--|work--)[a-z0-9-]+\.html$/.test(f) || f === "work--creative.html") continue;
  let h = read(f);
  const at = h.indexOf('<section id="review"');
  if (at < 0) continue;
  const end = h.indexOf("</section>", at), band = h.slice(at, end);
  const m = band.match(/<a class="kq-btn kq-btn-light" href="\/contact"[^>]*>[^<]*<\/a>/);
  if (!m || band.includes("/why-kwontified")) continue;
  h = h.slice(0, at) + band.replace(m[0], () => m[0] + '<a class="kq-why" href="/why-kwontified" style="display: block; margin-top: 18px; padding: 6px 0; font-size: 17px; color: #F8F6F1; text-underline-offset: 4px">Why brands choose Kwontified</a>') + h.slice(end);
  fs.writeFileSync(path.join(DIR, f), h);
  linked++;
}
if (linked < 40) fail(`expected the Why Kwontified link on at least 40 capability, channel and case study pages, added ${linked}`);

console.log(`site-about: About rebuilt (12 sections, ${aboutWords} words: who we are, story, leadership, values, results, credentials, press, offices); Why Kwontified rebuilt (16 sections, ${whyWords} words: fit, comparison, differences with linked results, four client quotes, portal example, first 50 days, commitments, 8 questions); values on Careers; Why Kwontified linked from ${linked} pages`);
