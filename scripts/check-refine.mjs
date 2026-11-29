#!/usr/bin/env node
// Proves the 2026-11-28 refinements on the built pages (public/_kq). One assertion per item (R1-R23).
// Design: docs/kwontified/specs/2026-11-28-site-refinements-design.md
// Plan:   docs/kwontified/plans/2026-11-28-site-refinements.md (Task 1)
// Usage: node scripts/check-refine.mjs [--only R1,R5]   Exit 1 on any failure.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const routes = JSON.parse(fs.readFileSync(path.join(ROOT, "site-routes.json"), "utf8"));
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7) ||
  (process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : "");
const want = only ? new Set(only.split(",").map((s) => s.trim())) : null;

const LANGS = ["", "/es", "/fr", "/ko", "/zh"];
const fileOf = new Map(routes.map((r) => [r.route, path.join(ROOT, "public", r.file)]));
const cache = new Map();
const page = (route) => {
  if (!cache.has(route)) {
    const f = fileOf.get(route);
    cache.set(route, f && fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null);
  }
  return cache.get(route);
};
const allRoutes = routes.map((r) => r.route);
const text = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;|\u00a0/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|’/g, "'").replace(/&ldquo;|&rdquo;|“|”/g, '"')
  .replace(/&hellip;|…/g, "...").replace(/\s+/g, " ");
const norm = (s) => text(s).toLowerCase();
// the <section> (or element) whose id is `id`, with nested sections balanced
function section(html, id, tag = "section") {
  if (!html) return null;
  const m = new RegExp(`<${tag}\\b[^>]*\\bid="${id}"`).exec(html);
  if (!m) return null;
  const re = new RegExp(`<${tag}\\b|</${tag}>`, "g");
  re.lastIndex = m.index + 1;
  let depth = 1, x;
  while ((x = re.exec(html))) { depth += x[0].startsWith("</") ? -1 : 1; if (!depth) return html.slice(m.index, x.index + x[0].length); }
  return html.slice(m.index);
}
const count = (s, re) => (s ? (s.match(re) || []).length : 0);
const topSections = (html) => {
  const body = html.slice(html.indexOf("<main"), html.lastIndexOf("</main>"));
  const out = []; const re = /<section\b[^>]*>|<\/section>/g; let depth = 0, x, start = 0;
  while ((x = re.exec(body))) {
    if (!x[0].startsWith("</")) { if (depth === 0) start = x.index; depth++; }
    else { depth--; if (depth === 0) out.push(body.slice(start, x.index + x[0].length)); }
  }
  return out;
};

const results = [];
let rhythmMemo;
function check(id, fn) {
  if (want && !want.has(id)) return;
  let fails = [];
  try { fails = fn() || []; } catch (e) { fails = [`threw: ${e.message}`]; }
  results.push([id, fails]);
}

const WILLIS = "thanks so much for the great work and for pushing our thinking on amz and in sun care overall. i definitely see opportunity.";
const KANG = "i have not met people like elaine and jordan or kwontified... they were the very rare people who when i met them felt like a peer, felt like a colleague, felt like my business was their business.";
const QUOTE_ORDER = ["David Kang", "Fritz Willis", "Emmanuele Vinciguerra", "Lisa Raggiri"];
const CAP_PAGES = ["retail-media", "creative-studio", "marketplace-operations", "analytics-forecasting", "agentic-commerce", "revenue-recovery"].map((s) => `/capabilities/${s}`);

check("R1", () => {
  const s = section(page("/"), "results");
  if (!s) return ["/: no #results section"];
  const f = [];
  if (/<blockquote/i.test(s)) f.push("/#results still holds a <blockquote>");
  if (/What clients say/i.test(text(s))) f.push('/#results still says "What clients say"');
  return f;
});
check("R2", () => {
  const s = section(page("/"), "press");
  if (!s) return ["/: no #press section"];
  const f = [];
  if (!/Featured in/i.test(text(s))) f.push('/#press has no "Featured in" heading');
  if (/<blockquote|What clients say/i.test(s)) f.push("/#press still holds a quote");
  const logos = count(s, /<(img|svg)\b/g);
  if (logos < 15) f.push(`/#press has ${logos} logos, expected 15`);
  return f;
});
check("R3", () => {
  // round 2 (item 7): the quotes left Home; Why Kwontified keeps all four, in order
  const f = [], h = page("/");
  if (section(h, "clients-say") || />\s*What clients say\s*</.test(h)) f.push("/ still has What clients say");
  const w = section(page("/why-kwontified"), "clients-say");
  if (!w) return [...f, "/why-kwontified: no #clients-say"];
  if (count(w, /<blockquote/g) !== 4) f.push(`/why-kwontified#clients-say has ${count(w, /<blockquote/g)} quotes, expected 4`);
  const t = text(w), pos = QUOTE_ORDER.map((q) => t.indexOf(q));
  if (pos.some((p) => p < 0) || pos.some((p, i) => i && p < pos[i - 1])) f.push(`/why-kwontified quote order is not ${QUOTE_ORDER.join(", ")}`);
  return f;
});
check("R21", () => {
  const f = [];
  for (const r of ["/why-kwontified"]) {
    const t = norm(page(r) || "");
    if (!t.includes(WILLIS)) f.push(`${r}: Willis quote missing or altered`);
    if (!t.includes(KANG)) f.push(`${r}: Kang quote missing or altered`);
    if (!t.includes("fritz willis")) f.push(`${r}: "Fritz Willis" missing`);
    if (!t.includes("david kang")) f.push(`${r}: "David Kang" missing`);
  }
  return f;
});
check("R22", () => {
  const allowed = new Set(LANGS.map((l) => `${l}/why-kwontified`));
  return allRoutes.filter((r) => !allowed.has(r) && page(r) && /id="clients-say"|>\s*What clients say\s*</.test(page(r))).map((r) => `${r}: has What clients say`);
});
check("R5", () => {
  const allowed = new Set(LANGS.map((l) => l || "/"));
  return allRoutes.filter((r) => !allowed.has(r) && page(r) && (/>Selected clients</.test(page(r)) || /\bid="clients"/.test(page(r)))).map((r) => `${r}: has Selected clients`);
});
check("R4", () => {
  const s = section(page("/capabilities"), "by-channel");
  if (!s) return ["/capabilities: no #by-channel"];
  const f = [];
  if (!/class="[^"]*\bkq-mx\b/.test(s)) f.push("matrix is not table.kq-mx");
  for (const g of ["Amazon", "Marketplaces", "International", "Social commerce"]) if (!new RegExp(`kq-mx-g[^>]*>[^<]*${g}`).test(s)) f.push(`no group header "${g}"`);
  const rows = count(s, /<th[^>]*scope="row"/g);
  if (rows !== 6) f.push(`${rows} capability rows, expected 6`);
  if (!/kq-mx-y/.test(s) || !/kq-mx-n/.test(s)) f.push("marks are not kq-mx-y checks and kq-mx-n dashes");
  if (count(s, /kq-mx-y|kq-mx-n/g) < 60) f.push("fewer than 60 marked cells (6 x 10)");
  return f;
});
check("R10", () => {
  const f = allRoutes.filter((r) => page(r) && /kq-cc-where/.test(page(r))).map((r) => `${r}: still has the kq-cc-where strip`);
  for (const r of CAP_PAGES) {
    const s = section(page(r), "where-we-run-it");
    if (!s) { f.push(`${r}: no #where-we-run-it`); continue; }
    if (count(s, /href="\/channels\//g) < 1) f.push(`${r}: #where-we-run-it links no channel`);
  }
  return f;
});
check("R11", () => {
  const s = section(page("/channels"), "choosing");
  if (!s) return ["/channels: no #choosing section"];
  const f = [], cards = s.split(/<(?:a|li|article)\b[^>]*class="[^"]*kq-ch-card/).slice(1);
  if (cards.length !== 5) f.push(`#choosing has ${cards.length} .kq-ch-card cards, expected 5`);
  for (const [i, c] of cards.entries()) { if (!/<img\b/.test(c)) f.push(`card ${i + 1} has no image`); if (!/<time\b/.test(c)) f.push(`card ${i + 1} has no <time>`); }
  return f;
});
check("R18", () => {
  // the One strategy label fits inside its circle with >= 12px to spare, at 1440 and 390 wide (rendered)
  // needs the site served (next start -p 3100, or BASE_URL)
  const file = (process.env.BASE_URL || "http://localhost:3100") + "/channels";
  const out = execFileSync(process.execPath, ["-e", `
    const { chromium } = require('playwright');
    (async () => { const b = await chromium.launch(); const res = [];
      for (const width of [1440, 390]) {
        const p = await b.newPage({ viewport: { width, height: 900 } });
        await p.goto(process.argv[1], { waitUntil: 'load' });
        res.push(...await p.evaluate((width) => {
          const out = []; let seen = 0;
          for (const t of document.querySelectorAll('svg text')) if (/^One strategy$/.test(t.textContent.trim())) {
            const svg = t.ownerSVGElement; if (!svg.getBoundingClientRect().width) continue; seen++;
            const tb = t.getBBox(), tx = tb.x + tb.width / 2, ty = tb.y + tb.height / 2;
            const c = [...svg.querySelectorAll('circle')]
              .filter((c) => (c.getAttribute('fill') || 'none') !== 'none' && Math.abs(c.cx.baseVal.value - tx) < 4 && Math.abs(c.cy.baseVal.value - ty) < c.r.baseVal.value)
              .sort((a, b) => a.r.baseVal.value - b.r.baseVal.value)[0];
            const bb = t.getBoundingClientRect(), cb = c && c.getBoundingClientRect();
            if (!cb) { out.push(width + ': SVG label has no circle'); continue; }
            const spare = (cb.width - bb.width) / 2; if (spare < 12) out.push(width + ': SVG label has ' + spare.toFixed(1) + 'px spare');
          }
          for (const el of document.querySelectorAll('.kq-hubn-c')) {
            const r = el.getBoundingClientRect(); if (!r.width) continue; seen++;
            const range = document.createRange(); range.selectNodeContents(el.firstChild);
            const tw = range.getBoundingClientRect().width, spare = (r.width - tw) / 2;
            if (spare < 12) out.push(width + ': hub label has ' + spare.toFixed(1) + 'px spare');
          }
          if (!seen) out.push(width + ': no visible One strategy label found');
          return out;
        }, width));
        await p.close();
      }
      console.log(JSON.stringify(res)); await b.close(); })();`, file], { cwd: ROOT }).toString().trim();
  return JSON.parse(out.split("\n").pop());
});
check("R12", () => {
  const h = page("/why-kwontified"), f = [];
  const cmp = section(h, "compare");
  if (!cmp) f.push("no #compare section"); else if (!/<h2\b/.test(cmp)) f.push("#compare has no H2");
  if (section(h, "fit") && /Compared with the alternatives/.test(section(h, "fit"))) f.push("the comparison still sits inside #fit");
  const how = section(h, "how");
  if (!how || count(how, /<li\b/g) < 3 || !/kq-steps/.test(how)) f.push("#how has no .kq-steps list of 3");
  const omni = section(h, "omni-channel");
  if (!omni || !/kq-contrast/.test(omni)) f.push("#omni-channel has no .kq-contrast two-column block");
  const data = section(h, "your-data");
  if (!data || !/kq-cols3/.test(data)) f.push("#your-data has no .kq-cols3 three-column block");
  return f;
});
check("R13", () => {
  const f = allRoutes.filter((r) => page(r) && /Founded,? in Atlanta/i.test(text(page(r)))).map((r) => `${r}: says founded in Atlanta`);
  const who = section(page("/about"), "who");
  if (!who || !/2016[\s\S]{0,400}Seattle/.test(text(who))) f.push("/about: the 2016 tile does not name Seattle");
  const ld = [...(page("/about") || "").matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(" ");
  if (!/"foundingLocation"[\s\S]{0,120}Seattle/.test(ld)) f.push("/about: Organization JSON-LD has no foundingLocation Seattle");
  return f;
});
check("R23", () => {
  const bad = /head of luxury|headed the luxury|head of the luxury|luxury division|head of amazon fashion|(?:led|headed|ran|run) amazon fashion(?! team)/i;
  const f = allRoutes.filter((r) => page(r) && bad.test(text(page(r)))).map((r) => `${r}: describes Elaine as a head at Amazon Fashion`);
  const llms = path.join(ROOT, "public/llms.txt");
  if (fs.existsSync(llms) && bad.test(fs.readFileSync(llms, "utf8"))) f.push("public/llms.txt: head claim");
  const lead = section(page("/about"), "leadership");
  if (!lead) f.push("/about: no #leadership");
  else if (/Cornell|Notre Dame|Pennsylvania|\bBA\b|\bJD\b|\bMIT\b/.test(text(lead))) f.push("/about#leadership summaries mention education");
  return f;
});
check("R15", () => {
  const s = section(page("/about"), "press");
  if (!s) return ["/about: no #press"];
  const f = [], cards = s.split(/class="[^"]*kq-press-card/).slice(1);
  if (cards.length !== 6) f.push(`/about#press has ${cards.length} .kq-press-card cards, expected 6`);
  for (const [i, c] of cards.entries()) if (!/<(img|svg)\b/.test(c.slice(0, 2500))) f.push(`press card ${i + 1} has no outlet logo`);
  if (!/kq-logo-band/.test(s)) f.push("/about#press has no .kq-logo-band");
  return f;
});
check("R16", () => {
  const s = section(page("/about"), "offices");
  if (!s) return ["/about: no #offices"];
  const imgs = [...s.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((t) => /office-/.test(t));
  const f = [];
  if (imgs.length !== 3) f.push(`/about#offices has ${imgs.length} office- images, expected 3`);
  for (const t of imgs) {
    if (/alt="[^"]*\bAI\b/i.test(t)) f.push("office image alt text mentions AI");
    const src = (t.match(/src="\/?([^"]+)"/) || [])[1];
    if (src && !fs.existsSync(path.join(ROOT, "public", src.replace(/^\//, "")))) f.push(`missing file ${src}`);
  }
  return f;
});
check("R9", () => {
  const h = page("/about/careers"), f = [];
  if (count(h, /class="[^"]*\bkq-hire-card\b/g) !== 4) f.push("Careers: expected 4 .kq-hire-card");
  const v = section(h, "values");
  if (!v || count(v, /class="[^"]*\bkq-vcard\b/g) !== 8) f.push("Careers #values: expected 8 .kq-vcard");
  else if (v.split(/kq-vcard\b/).slice(1).some((c) => !/<p\b/.test(c.slice(0, 1200)))) f.push("a value card has no meaning line");
  return f;
});
check("R7", () => {
  const arts = routes.filter((r) => /^(Post|PostNews|PostPressRelease)\.html/.test(r.source) && !/^\/(es|fr|ko|zh)\//.test(r.route)).map((r) => r.route);
  const f = [];
  for (const r of arts) {
    const h = page(r); if (!h) continue;
    const main = h.slice(h.indexOf("<main"), h.lastIndexOf("</main>"));
    if (/<aside\b/.test(main)) { f.push(`${r}: article still has an <aside>`); if (f.length > 5) break; }
  }
  const h = page("/perspectives/holiday-season-starts-october") || "";
  if (!/data-art="body"[^>]*max-width:\s*880px|max-width:\s*880px[^>]*data-art="body"|\[data-art="?body"?\][^{]*\{[^}]*max-width:\s*880px/.test(h)) f.push("holiday article: body is not max-width 880px");
  const by = (h.match(/data-art="byline"[\s\S]{0,1500}/) || [""])[0];
  if (!/<img\b[^>]*leadership-/.test(by)) f.push("holiday article: header byline has no author photo");
  return f;
});
check("R6", () => {
  // author thumbnails show the whole 4:5 portrait, not the face-only square crop
  const f = [];
  for (const r of ["/perspectives", "/perspectives/holiday-season-starts-october"]) {
    const h = page(r) || "", main = h.slice(h.indexOf("<main"), h.lastIndexOf("</main>"));
    const imgs = [...main.matchAll(/<img\b[^>]*leadership-[a-z-]+[^>]*>/g)].map((m) => m[0]);
    if (!imgs.length) { f.push(`${r}: no author thumbnail`); continue; }
    for (const t of imgs) {
      if (/-square/.test(t)) f.push(`${r}: thumbnail uses the face-only square crop`);
      const w = +(t.match(/\bwidth="(\d+)"/) || [])[1], hh = +(t.match(/\bheight="(\d+)"/) || [])[1];
      if (w && hh && Math.abs(hh / w - 1.25) > 0.02) f.push(`${r}: thumbnail is ${w}x${hh}, expected 4:5`);
    }
  }
  return f;
});
check("R8", () => {
  const h = page("/contact") || "";
  const f = [];
  if (/Recent results/.test(text(h))) f.push('/contact still says "Recent results"');
  if (/kq-ct-res/.test(h.slice(h.indexOf("<main")))) f.push("/contact still has .kq-ct-res");
  return f;
});
check("R14", () => runRhythm());
check("R19", () => runRhythm());
function runRhythm() {
  if (rhythmMemo) return rhythmMemo;
  const s = path.join(ROOT, "scripts/site-rhythm.mjs");
  if (!fs.existsSync(s)) return (rhythmMemo = ["scripts/site-rhythm.mjs does not exist yet (Task 10)"]);
  try { execFileSync(process.execPath, [s, "--check"], { cwd: ROOT, stdio: "pipe" }); return (rhythmMemo = []); }
  catch (e) { return (rhythmMemo = [String(e.stdout || e.message).split("\n").slice(0, 5).join(" | ")]); }
}
// "route#id" or "route@H2 text" -> that section's text
function sectionText(key) {
  if (key.includes("#")) { const [route, id] = key.split("#"); return text(section(page(route), id) || ""); }
  const [route, h2] = key.split("@");
  const sec = topSections(page(route) || "").find((x) => [...x.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].some((m) => text(m[1]).trim() === h2));
  return sec ? text(sec) : "";
}
if (process.argv.includes("--write-snapshot")) {
  // records the "before" copy for R17; run once on the pre-change build
  const keys = ["/about#who", "/about#story", "/capabilities@What we do"];
  const snap = Object.fromEntries(keys.map((k) => [k, sectionText(k)]));
  for (const [k, v] of Object.entries(snap)) if (!v) { console.error(`empty section: ${k}`); process.exit(2); }
  fs.writeFileSync(path.join(ROOT, "docs/kwontified/plans/refine-snapshot.json"), JSON.stringify(snap, null, 1));
  console.log("snapshot written:", Object.keys(snap).join(", ")); process.exit(0);
}
check("R17", () => {
  const snapFile = path.join(ROOT, "docs/kwontified/plans/refine-snapshot.json");
  const snap = JSON.parse(fs.readFileSync(snapFile, "utf8"));
  const f = [];
  for (const [key, before] of Object.entries(snap)) {
    const now = sectionText(key);
    if (!now) { f.push(`${key}: section not found`); continue; }
    if (now.trim() === before.trim()) f.push(`${key}: copy unchanged`);
  }
  return f;
});
check("R20", () => {
  const h = page("/about") || "";
  const hero = topSections(h)[0] || "";
  const f = [], ps = [...hero.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/g)].filter((m) => text(m[2]).trim().length > 30);
  if (ps.length !== 2) f.push(`About hero has ${ps.length} paragraphs, expected a lead and one supporting line`);
  if (/from Atlanta, Georgia/.test(text(hero))) f.push('About hero still says "from Atlanta, Georgia"');
  if (ps[1] && !/line-height:\s*(1\.6|28\.8px)/.test(ps[1][1])) f.push("About hero supporting line is not line-height 1.6");
  return f;
});

// ---------------- round 2 (docs/kwontified/specs/2026-11-28-site-refinements-round2-design.md) ----------------
const BASE = process.env.BASE_URL || "http://localhost:3100";
function rendered(fnSrc, routes, widths) {
  const out = execFileSync(process.execPath, ["-e", `
    const { chromium } = require('playwright');
    (async () => { const b = await chromium.launch(); const res = [];
      for (const width of ${JSON.stringify(widths)}) for (const r of ${JSON.stringify(routes)}) {
        const p = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
        await p.goto('${BASE}' + r, { waitUntil: 'load' });
        res.push(...(await p.evaluate(${fnSrc}, width)).map((x) => width + ' ' + r + ': ' + x)); await p.close(); }
      console.log(JSON.stringify(res)); await b.close(); })();`], { cwd: ROOT, maxBuffer: 1 << 26 }).toString().trim();
  return JSON.parse(out.split("\n").pop());
}
check("R24", () => {
  // item 1: Haze #D6E0EA replaced Linen #EDE6D9 everywhere; grey text darkens on Haze
  const f = allRoutes.filter((r) => page(r) && /#EDE6D9/i.test(page(r))).slice(0, 8).map((r) => `${r}: still uses Linen #EDE6D9`);
  const css = fs.readdirSync(path.join(ROOT, "public/assets")).filter((x) => x.endsWith(".css")).map((x) => fs.readFileSync(path.join(ROOT, "public/assets", x), "utf8")).join("\n");
  if (/#EDE6D9/i.test(css)) f.push("a bundled stylesheet still uses #EDE6D9");
  if (!/#D6E0EA/i.test(page("/about") || "")) f.push("/about uses no Haze #D6E0EA");
  const bad = rendered(`() => { const o = []; for (const s of document.querySelectorAll('main section, main nav')) { if (getComputedStyle(s).backgroundColor !== 'rgb(214, 224, 234)') continue; for (const e of s.querySelectorAll('p,span,li,dd,dt,a,time')) { if (e.closest('[class*="card"],[style*="#FDFCFA"]')) continue; const c = getComputedStyle(e); if (c.color === 'rgb(98, 99, 102)' && e.textContent.trim()) { o.push('grey #626366 text on Haze: ' + e.textContent.trim().slice(0, 30)); break; } } } return o; }`, ["/about", "/capabilities", "/channels", "/capabilities/retail-media"], [1440]);
  return [...f, ...bad.slice(0, 6)];
});
check("R25", () => {
  // item 2: phone logo grids breathe: no two logos closer than 16px, no logo wider than 70% of its cell
  return rendered(`() => { const o = []; for (const ul of document.querySelectorAll('#clients ul, #press ul, .kq-logo-band ul, .kq-logos ul')) { const lis = [...ul.children].filter((li) => li.getBoundingClientRect().width); const boxes = lis.map((li) => { const g = li.querySelector('img,svg'); return g ? [g.getBoundingClientRect(), li.getBoundingClientRect()] : null; }).filter(Boolean);
      for (const [g, li] of boxes) if (g.width > li.width * 0.7 + 0.5) { o.push('logo fills ' + Math.round(100 * g.width / li.width) + '% of its cell'); break; }
      let min = 1e9; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i][0], b = boxes[j][0]; const dx = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)); const dy = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)); min = Math.min(min, Math.max(dx, dy)); }
      if (boxes.length > 1 && min < 16) o.push('two logos ' + Math.round(min) + 'px apart'); } return o; }`, ["/", "/about"], [390, 360]);
});
check("R26", () => {
  // item 3: every "Questions ..." section is Mist with Porcelain question cards, like Retail Media
  // (Haze on the Haze pages: Perspectives and Work, 2026-11-28)
  const routes = ["/", "/about", "/about/careers", "/capabilities", "/capabilities/retail-media", "/capabilities/creative-studio", "/channels", "/channels/amazon", "/contact", "/perspectives", "/why-kwontified", "/work"];
  return rendered(`() => { const o = []; for (const h of document.querySelectorAll('main h2')) { if (!/^Questions/.test(h.textContent.trim())) continue; const s = h.closest('section'); const bg = getComputedStyle(s).backgroundColor; const want = ['/perspectives', '/work'].includes(location.pathname) ? 'rgb(214, 224, 234)' : 'rgb(225, 233, 241)'; if (bg !== want) o.push('section is ' + bg + ', expected ' + want); const d = s.querySelector('details'); if (d && getComputedStyle(d).backgroundColor !== 'rgb(253, 252, 250)') o.push('question card is ' + getComputedStyle(d).backgroundColor); } return o; }`, routes, [1440]);
});
check("R27", () => {
  // item 4: the five Choosing cards use their own new images (choose-*.jpg), which exist
  const s = section(page("/channels"), "choosing");
  if (!s) return ["/channels: no #choosing"];
  const imgs = [...s.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  const f = []; if (imgs.length !== 5) f.push(`${imgs.length} images, expected 5`);
  for (const src of imgs) { if (!/\/assets\/choose-/.test(src)) f.push(`not a new Choosing image: ${src}`); else if (!fs.existsSync(path.join(ROOT, "public", src.replace(/^\//, "")))) f.push(`missing ${src}`); }
  return f;
});
check("R28", () => {
  // item 5: the offices show pure cityscapes (the window-ledge images are gone; Atlanta is the 1.2 skyline)
  const s = section(page("/about"), "offices") || "";
  const alts = [...s.matchAll(/<img\b[^>]*office-[^>]*>/g)].map((m) => (m[0].match(/alt="([^"]*)"/) || [])[1] || "");
  const f = []; if (alts.length !== 3) f.push(`${alts.length} office images`);
  for (const a of alts) if (/ledge|window|cup|notebook/i.test(a)) f.push(`alt still describes the window-ledge image: ${a.slice(0, 50)}`);
  const OLD = { "office-atlanta.jpg": "59cc804877ecb261", "office-new-york.jpg": "7c14e368e0d3e8d2", "office-seattle.jpg": "7ed0eacd1bfd02f4" };
  for (const [file, sha] of Object.entries(OLD)) { const p2 = path.join(ROOT, "site-src/assets", file); if (fs.existsSync(p2) && crypto.createHash("sha256").update(fs.readFileSync(p2)).digest("hex").startsWith(sha)) f.push(`${file} is still the window-ledge image`); }
  return f;
});
check("R29", () => {
  // item 6, revised 2026-11-28: three richer screens, Sales | Advertising | Operations (inventory and orders),
  // each 250-600 words: more than the simple 136-word version, well under the Client Portal Mockups'
  // comparable screens (Advertising 1,098; Channel 1,113; Inventory 965 + Orders 588).
  const h = page("/why-kwontified") || "", f = [];
  const sheets = [...h.matchAll(/<section class="kq-pt-sheet[^"]*"[\s\S]*?<\/section>/g)].map((m) => m[0]);
  if (sheets.length !== 3) f.push(`${sheets.length} portal screens, expected 3`);
  const titles = sheets.map((x) => text((x.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/) || [, ""])[1]).trim());
  if (JSON.stringify(titles) !== JSON.stringify(["Sales", "Advertising", "Operations"])) f.push(`screens are ${JSON.stringify(titles)}, expected Sales, Advertising, Operations`);
  if (/>\s*Overview\s*</.test(sheets.join(""))) f.push("an Overview screen remains");
  for (const [i, x] of sheets.entries()) {
    const n = (text(x).match(/[A-Za-z0-9$%][\w$%.,'’-]*/g) || []).length;
    if (n < 250 || n > 600) f.push(`screen ${titles[i] || i}: ${n} words (want 250-600)`);
    if (count(x, /<table\b/g) < 1) f.push(`screen ${titles[i] || i}: no table`);
  }
  const ops = sheets[2] || "";
  if (!/weeks of cover/i.test(text(ops))) f.push("Operations shows no weeks of cover (inventory)");
  if (!/inbound/i.test(text(ops))) f.push("Operations shows no inbound shipments");
  if (!/orders?\b/i.test(text(ops)) || !/(on time|late|shipped|fulfil)/i.test(text(ops))) f.push("Operations shows no order fulfilment status");
  if (!/Illustrative example/.test(text(h))) f.push('the "Illustrative example" label is missing');
  return f;
});
check("R31", () => {
  // item 8: one spacing scale (scripts/check-spacing.mjs)
  const s = path.join(ROOT, "scripts/check-spacing.mjs");
  if (!fs.existsSync(s)) return ["scripts/check-spacing.mjs does not exist yet"];
  try { execFileSync(process.execPath, [s], { cwd: ROOT, stdio: "pipe", env: { ...process.env, BASE_URL: BASE } }); return []; }
  catch (e) { return [String(e.stdout || e.message).split("\n").slice(0, 6).join(" | ")]; }
});

// ---------------------------------------------------------------- round-5 QA fixes (2026-11-28)
check("R32", () => {
  // ux-r5-01 / ux-r5-03: an article body runs on from its header (same ground) and ends with space before the
  // next band; no #626366 text on Haze anywhere on the article (the previous / next labels)
  const news = allRoutes.find((r) => /^\/perspectives\/news\/./.test(r)), press = allRoutes.find((r) => /^\/perspectives\/press-releases\/./.test(r));
  const routes = ["/perspectives/holiday-season-starts-october", news, press, "/es/perspectives/holiday-season-starts-october"].filter(Boolean);
  return rendered(`(w) => { const o = []; const body = document.querySelector('main [data-space-art]'); if (!body) return ['no article body marked data-space-art'];
    const head = body.previousElementSibling; const bg = (e) => getComputedStyle(e).backgroundColor; const page = bg(document.body);
    const hb = head && bg(head) !== 'rgba(0, 0, 0, 0)' ? bg(head) : page, bb = bg(body) !== 'rgba(0, 0, 0, 0)' ? bg(body) : page;
    if (hb !== bb) o.push('article body ' + bb + ' differs from its header ' + hb);
    const pb = parseFloat(getComputedStyle(body).paddingBottom); if (pb < (w < 761 ? 56 : 64) - 1) o.push('article body ends with ' + pb + 'px');
    for (const s of document.querySelectorAll('main section, main nav')) { if (bg(s) !== 'rgb(214, 224, 234)') continue;
      for (const e of s.querySelectorAll('p,span,li,a,time,strong')) if (getComputedStyle(e).color === 'rgb(98, 99, 102)' && e.textContent.trim()) { o.push('#626366 on Haze: ' + e.textContent.trim().slice(0, 30)); break; } }
    return o; }`, routes, [1440, 390]);
});
check("R33", () => {
  // content-48 / seo-r5-01: "Where we run it" counts channels as About and Home do (eight); no page says 9 or 10 channels
  const f = [];
  for (const r of allRoutes.filter((x) => /^\/capabilities\/./.test(x))) {
    const m = (page(r) || "").match(/<p class="kq-wr-lead">([\s\S]*?)<\/p>/);
    if (!m) continue;
    const t = m[1].replace(/<[^>]+>/g, "");
    if (/\b(9|10|nine|ten)\b/.test(t) || !/eight channels|^Run on [A-Z]/.test(t)) f.push(`${r}: "${t}"`);
  }
  for (const r of allRoutes) if (/Run on (9|10) channels/.test(page(r) || "")) f.push(`${r}: says 9 or 10 channels`);
  return f;
});
check("R34", () => {
  // ux-r5-04: the gold top link in the header is the page's own section, on every page
  const TOP = ["/capabilities", "/channels", "/work", "/why-kwontified", "/perspectives", "/about"], f = [];
  for (const r of allRoutes) {
    const h = page(r); if (!h) continue;
    const a = h.indexOf("<header"), b = h.indexOf("</header>"); if (a < 0) continue;
    const route = r.replace(/^\/(es|fr|ko|zh)(?=\/|$)/, "") || "/";
    const sec = TOP.find((t) => route === t || route.startsWith(t + "/"));
    for (const m of h.slice(a, b).matchAll(/<a href="(\/[a-z-]*)"[^>]*style="color: #(DCBF85|102A4C); text-decoration: none"/g))
      if (TOP.includes(m[1]) && m[1] !== sec) { f.push(`${r}: ${m[1]} is highlighted`); break; }
  }
  return f;
});
check("R35", () => {
  // ux-r5-02 / function-r5-01 / ux-r5-05: the Capabilities matrix by keyboard. Every focusable link is visible when
  // focused (not under the sticky column, not clipped), at 1440, 1024, 768 and 390; one landmark per name
  return rendered(`(w) => { const o = []; const t = document.querySelector('#by-channel table'); if (!t) return ['no matrix'];
    const st = document.createElement('style'); st.textContent = '*{scroll-behavior:auto!important}'; document.head.appendChild(st);
    const links = [...t.querySelectorAll('a')].filter((a) => a.getClientRects().length && getComputedStyle(a).visibility !== 'hidden');
    let hid = 0; for (const a of links) { a.focus(); const r = a.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (y < 0 || y > innerHeight) { a.scrollIntoView({ block: 'center' }); }
      const r2 = a.getBoundingClientRect(); const e = document.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2);
      if (r2.width < 4 || !e || !(e === a || a.contains(e))) { if (hid++ < 3) o.push('focused link not visible: ' + a.textContent.trim().slice(0, 30)); } }
    if (hid > 3) o.push((hid - 3) + ' more');
    const names = [...document.querySelectorAll('section[aria-labelledby],[role=region]')].map((e) => e.getAttribute('aria-label') || (document.getElementById(e.getAttribute('aria-labelledby')) || {}).textContent || '').filter(Boolean);
    const dup = names.find((n, i) => names.indexOf(n) !== i); if (dup) o.push('two landmarks named ' + dup.trim());
    return o; }`, ["/capabilities"], [1440, 1024, 768, 390]);
});

check("R36", () => {
  // Haze pages (Jordan, 2026-11-28): Perspectives, Work and the gallery use Haze, not Mist, as their alternate
  // ground; Haze covers at least a third of the light sections; no #626366 text sits on Haze
  return rendered(`() => { const o = []; let haze = 0, all = 0; const page = getComputedStyle(document.body).backgroundColor;
    const walk = (el) => { for (const c of el.children) { if (c.tagName === 'SECTION' || c.tagName === 'NAV') { const h = c.getBoundingClientRect().height; if (h < 2) continue; let bg = getComputedStyle(c).backgroundColor; if (bg === 'rgba(0, 0, 0, 0)') bg = page;
        if (bg === 'rgb(225, 233, 241)') o.push('Mist section: ' + (c.querySelector('h2') || c).textContent.trim().slice(0, 30));
        if (bg === 'rgb(214, 224, 234)') { haze += h; for (const e of c.querySelectorAll('*')) { if (!e.textContent.trim() || !e.getClientRects().length || getComputedStyle(e).color !== 'rgb(98, 99, 102)') continue; let k = e, own = false; while (k && k !== c) { if (getComputedStyle(k).backgroundColor !== 'rgba(0, 0, 0, 0)') { own = true; break; } k = k.parentElement; } if (!own) { o.push('#626366 on Haze: ' + e.textContent.trim().slice(0, 30)); break; } } }
        if (bg === 'rgb(214, 224, 234)' || bg === 'rgb(248, 246, 241)') all += h; }
      else if ((c.tagName === 'DIV' || c.tagName === 'ARTICLE') && c.querySelector(':scope section')) walk(c); } };
    walk(document.querySelector('main')); if (!all || haze / all < 0.33) o.push('Haze covers ' + Math.round(100 * haze / (all || 1)) + '% of the light sections'); return o; }`, ["/perspectives", "/work", "/work/creative", "/es/perspectives"], [1440]);
});

check("R37", () => {
  // 4K hero images (Jordan, 2026-11-29): every hero photograph in scripts/hero-4k/manifest.json is 3840 px wide in
  // the built page, offers 2400w, 3200w and 3840w, and every file its srcset names exists
  const f = [];
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/hero-4k/manifest.json"), "utf8")).images;
  for (const [name, e] of Object.entries(man)) {
    const h = page(e.page);
    if (!h) { f.push(`${e.page}: no built page`); continue; }
    const img = (h.match(new RegExp(`<img\\b[^>]*class="kq-hero-img"[^>]*>`)) || [""])[0];
    if (!img.includes(name)) { f.push(`${e.page}: hero is not ${name}`); continue; }
    if (!/\swidth="3840"/.test(img)) f.push(`${e.page}: hero width is not 3840`);
    for (const w of [2400, 3200, 3840]) if (!img.includes(`${name}-${w}.webp ${w}w`)) f.push(`${e.page}: no ${w}w`);
    for (const m of img.matchAll(/\/assets\/([\w-]+\.webp)/g)) if (!fs.existsSync(path.join(ROOT, "public/assets", m[1]))) f.push(`${e.page}: ${m[1]} is missing`);
  }
  return f;
});

let bad = 0;
for (const [id, fails] of results) {
  if (!fails.length) console.log(`PASS ${id}`);
  else { bad++; console.log(`FAIL ${id}: ${fails.slice(0, 6).join(" ;; ")}${fails.length > 6 ? ` (+${fails.length - 6} more)` : ""}`); }
}
console.log(`${results.length - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
