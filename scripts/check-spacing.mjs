#!/usr/bin/env node
// One spacing scale (round 2, item 8). Renders one page per template at 1440 and 390 and measures each
// top-level section's effective whitespace: from the section's edge to its first and last visible content,
// and its side gutter.
//   standard section: 128px top and bottom at 1440 (clamp(64px, 9vw, 128px)), 56px at 390
//   compact band:      80px at 1440 (clamp(48px, 5vw, 80px)), 48px at 390
//   gutter:            64px at 1440, 20px at 390 (clamp(20px, 4.4vw, 64px)); wider only where a centred
//                      1312px container leaves more
// A section opts into a role with data-space="standard|compact|none" (site-spacing.mjs sets these);
// without one it is standard. Heroes, the navy closing band, the contact hero, article headers and
// bodies are "none" by default.
// Tolerance 8px (headings carry their own line-height). Needs the site served: BASE_URL (default :3100).
//   node scripts/check-spacing.mjs [--verbose]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const BASE = process.env.BASE_URL || "http://localhost:3100";
const routes = JSON.parse(fs.readFileSync(path.join(ROOT, "site-routes.json"), "utf8"));
const pick = new Map();
for (const r of routes) { if (/^\/(es|fr|ko|zh)(\/|$)/.test(r.route)) continue; const k = r.source.split("#")[0]; if (!pick.has(k)) pick.set(k, r.route); }
const list = [...pick.values()];
const out = execFileSync(process.execPath, ["-e", `
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const res = [];
  for (const width of [1440, 390]) { const ctx = await b.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    for (const r of ${JSON.stringify(list)}) { const p = await ctx.newPage(); await p.goto('${BASE}' + r, { waitUntil: 'load' });
      const rows = await p.evaluate((width) => {
        const NONE = (s) => /kq-hero|kq-fh|kq-close|kq-ct\\b|kq-car/.test(s.className) || /Article header/.test(s.getAttribute('aria-label') || '') || /Article header/.test(s.getAttribute('data-kq-label') || '') || s.querySelector('[data-art="body"]');
        const main = document.querySelector('main'); if (!main) return [];
        const secs = [...main.querySelectorAll(':scope > section, :scope > nav, :scope > article > section, :scope > div > section')].filter((s) => s.getBoundingClientRect().height > 40);
        const o = [];
        for (const s of secs) {
          const role = s.dataset.space || (NONE(s) ? 'none' : 'standard'); if (role === 'none') continue;
          const r = s.getBoundingClientRect(); let top = 1e9, bot = -1e9, left = 1e9, right = -1e9;
          for (const e of s.querySelectorAll('h1,h2,h3,h4,p,li,a,img,svg,table,button,input,details,figure,time,span,label')) {
            const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.opacity === '0' || e.closest('[hidden],[aria-hidden="true"]')) continue;
            if (q.right < r.left || q.left > r.right) continue; // off-screen scroller items
            top = Math.min(top, q.top); bot = Math.max(bot, q.bottom); left = Math.min(left, q.left); right = Math.max(right, q.right); }
          if (top === 1e9) continue;
          const label = ((s.querySelector('h2') || {}).textContent || s.getAttribute('aria-label') || s.className || 'section').trim().slice(0, 36);
          o.push({ role, label, top: Math.round(top - r.top), bottom: Math.round(r.bottom - bot), gutter: Math.round(Math.min(left - r.left, r.right - right)) });
        }
        return o;
      }, width);
      for (const x of rows) res.push({ width, route: r, ...x }); await p.close(); }
    await ctx.close(); }
  console.log(JSON.stringify(res)); await b.close(); })();`], { cwd: ROOT, maxBuffer: 1 << 26 }).toString().trim();
const rows = JSON.parse(out.split("\n").pop());
const WANT = { 1440: { standard: 128, compact: 80, gutter: 64 }, 390: { standard: 56, compact: 48, gutter: 20 } };
const TOL = 8, bad = [];
for (const x of rows) {
  const w = WANT[x.width], v = w[x.role];
  if (Math.abs(x.top - v) > TOL) bad.push(`${x.width} ${x.route} | ${x.label} (${x.role}): top ${x.top}px, want ${v}`);
  if (Math.abs(x.bottom - v) > TOL) bad.push(`${x.width} ${x.route} | ${x.label} (${x.role}): bottom ${x.bottom}px, want ${v}`);
  if (x.gutter < w.gutter - TOL) bad.push(`${x.width} ${x.route} | ${x.label}: gutter ${x.gutter}px, want >= ${w.gutter}`);
  if (x.width === 390 && x.gutter > w.gutter + TOL) bad.push(`390 ${x.route} | ${x.label}: gutter ${x.gutter}px, want ${w.gutter}`);
}
if (process.argv.includes("--verbose")) for (const x of rows) console.log(JSON.stringify(x));
if (bad.length) { console.log(`FAIL ${bad.length} spacing problems across ${list.length} templates\n` + bad.slice(0, 60).join("\n")); process.exit(1); }
console.log(`PASS ${rows.length} sections across ${list.length} templates at 1440 and 390`);
