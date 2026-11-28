#!/usr/bin/env node
// Colour rhythm (design item 14 and 19, 2026-11-28).
// - No two neighbouring top-level sections of a page share a light ground.
// - Porcelain (#FDFCFA) is for cards and form fields, never a section ground.
// - Light grounds: Ivory #F8F6F1, Mist #E1E9F1, Haze #D6E0EA (Jordan, 2026-11-28; it replaced the beige
//   Linen). Mist and Haze are too close to sit side by side, so Haze always neighbours Ivory, Navy or an image.
// - "Questions ..." sections are pinned to Mist (with Porcelain cards, site-spacing.mjs); neighbours adapt.
// - On Haze, grey text #626366 (4.49:1) darkens to #4E5A66 (5.27:1).
// Navy sections and image heroes keep their own ground ("fixed").
//
// Runs after the page steps and before site-i18n, so translated pages inherit it.
//   node scripts/site-rhythm.mjs           rewrite public/_kq/*.html
//   node scripts/site-rhythm.mjs --check   exit 1 on any repeat or Porcelain section ground
//   node scripts/site-rhythm.mjs --print /about   show a page's sequence
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const KQ = process.env.KQ_DIR || path.join(ROOT, "public/_kq");
const HEX = { ivory: "#F8F6F1", mist: "#E1E9F1", haze: "#D6E0EA", porcelain: "#FDFCFA" };
const NAVY = new Set(["#102A4C", "#0A1C36", "#0E2238", "#193D5C"]);
const LIGHT = new Map([["#F8F6F1", "ivory"], ["#E1E9F1", "mist"], ["#D6E0EA", "haze"], ["#FDFCFA", "porcelain"], ["#FFFFFF", "porcelain"], ["#FFF", "porcelain"]]);
// grounds set by classes in the shared stylesheet (site-bundle moves them out of the page)
const CLASS_GROUND = [[/\bkq-close\b/, "navy"], [/\bkq-car\b/, "navy"], [/\bkq-hero-dark\b/, "navy"], [/\bkq-hero\b/, "image"], [/\bkq-cc-proof\b/, "porcelain"], [/\bkq-sib\b/, "porcelain"], [/\bkq-cc-where\b/, "porcelain"], [/\bkq-onpage\b/, "ivory"]];
const PAGE_GROUND = "ivory"; // body background

// Haze pages (Jordan, 2026-11-28): on these pages Haze is the alternate ground in place of Mist, so the page reads
// in clearer blocks (Ivory to Haze is about 1.24:1, Ivory to Mist 1.14:1). Mist is not used on them at all, and their
// Questions section is Haze with the same Porcelain cards. `pin` names sections that are Haze whatever they were.
const HAZE_PAGES = new Map([
  ["perspectives.html", []],
  ["work.html", [/^Find a case study/]],
  ["work--creative.html", [/^Filter the gallery/]],
]);
const hazePage = (file) => HAZE_PAGES.get(path.basename(file || "").replace(/^(es|fr|ko|zh)--/, ""));

const clash = (a, b) => a === b || (a === "mist" && b === "haze") || (a === "haze" && b === "mist");

// top-level children of <main> that are sections or navs, with their [start, end) offsets.
// A wrapper (div or article) holding sections is looked through: its sections count.
export function blocks(html) {
  const a = html.indexOf("<main"), b = html.lastIndexOf("</main>");
  if (a < 0 || b < 0) return [];
  return blocksIn(html, html.indexOf(">", a) + 1, b);
}
function blocksIn(html, from, to) {
  const out = [], re = /<(section|nav|div|aside|article)\b[^>]*>|<\/(section|nav|div|aside|article)>/g;
  re.lastIndex = from;
  let depth = 0, start = -1, tag = "", x;
  while ((x = re.exec(html)) && x.index < to) {
    if (x[1]) { if (depth === 0) { start = x.index; tag = x[1]; } depth++; continue; }
    depth--;
    if (depth !== 0) continue;
    const end = x.index + x[0].length;
    if (tag === "section" || tag === "nav") out.push({ start, end, tag });
    else if ((tag === "div" || tag === "article") && /<section\b/.test(html.slice(start, end))) out.push(...blocksIn(html, html.indexOf(">", start) + 1, x.index));
  }
  return out;
}

export function ground(blockHtml) {
  const openTag = blockHtml.slice(0, blockHtml.indexOf(">") + 1);
  // the article header (hero image, then title) runs into the body; translated pages translate its label, so look for the hero image too
  if (/(?:aria-label|data-kq-label)="Article header"/.test(openTag) || /class="kq-art-hero"/.test(blockHtml.slice(0, 1500))) return { g: "image", fixed: true };
  const style = (openTag.match(/\bstyle="([^"]*)"/) || [])[1] || "";
  const bg = (style.match(/background(?:-color)?:\s*(#[0-9A-Fa-f]{3,6})\b/) || [])[1];
  if (bg) {
    const h = bg.toUpperCase();
    if (NAVY.has(h)) return { g: "navy", fixed: true };
    if (LIGHT.has(h)) return { g: LIGHT.get(h), fixed: false };
    return { g: h, fixed: true }; // an unknown colour is left alone
  }
  const cls = (openTag.match(/\bclass="([^"]*)"/) || [])[1] || "";
  for (const [re, g] of CLASS_GROUND) if (re.test(cls)) return { g, fixed: g === "navy" || g === "image" };
  if (/\bhidden\b/.test(openTag) || /display:\s*none/.test(style)) return { g: "hidden", fixed: true, skip: true };
  return { g: PAGE_GROUND, fixed: false };
}

export function sequence(html, file) {
  const hz = hazePage(file);
  return blocks(html).map((bl) => {
    const h = html.slice(bl.start, bl.end), g = ground(h);
    const q = !g.fixed && /<h2\b[^>]*>\s*(?:<[^>]+>\s*)*Questions\b/.test(h); // "Questions executives ask" and kin
    // an article body runs on from its header, which sits on the page ground: it stays Ivory (QA ux-r5-01)
    const art = !g.fixed && /<article\b[^>]*data-art="body"/.test(h);
    const lab = label(h), hp = hz && !g.fixed && hz.some((re) => re.test(lab));
    return { ...bl, ...g, pinned: art ? "ivory" : hp ? "haze" : q ? (hz ? "haze" : "mist") : undefined, noMist: !!hz, label: lab }; // an article body that asks questions inside is still an article body
  }).filter((s) => !s.skip);
}
function label(h) {
  const m = h.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/);
  if (m) return m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
  return ((h.match(/aria-label="([^"]*)"/) || [])[1] || (h.match(/class="([^"]*)"/) || [])[1] || "section").slice(0, 40);
}

// choose grounds for the whole page at once (a small dynamic programme): every run of light sections
// between fixed ones gets colours with no clash between neighbours, pinned sections keep their colour,
// and as few sections as possible change (Porcelain prefers Haze).
const LIGHTS = ["ivory", "mist", "haze"];
export function assign(seq) {
  const out = seq.map((s) => (s.fixed ? s.g : null));
  for (let i = 0; i < seq.length; ) {
    if (seq[i].fixed) { i++; continue; }
    let j = i; while (j < seq.length && !seq[j].fixed) j++;
    const run = seq.slice(i, j);
    // on a Haze page Mist is not available, and a section that was Mist becomes Haze at no cost
    const cost = (s, g) => (s.noMist && g === "mist" ? Infinity : s.pinned ? (g === s.pinned ? 0 : Infinity) : s.g === "porcelain" || (s.noMist && s.g === "mist") ? (g === "haze" ? 0 : 1) : g === s.g ? 0 : 1);
    let best = LIGHTS.map((g) => ({ c: cost(run[0], g), path: [g] }));
    for (let k = 1; k < run.length; k++) {
      best = LIGHTS.map((g) => {
        let m = { c: Infinity, path: null };
        for (const prev of best) if (prev.path && !clash(prev.path[prev.path.length - 1], g) && prev.c < m.c) m = prev;
        return m.path ? { c: m.c + cost(run[k], g), path: [...m.path, g] } : { c: Infinity, path: null };
      });
    }
    const win = best.filter((x) => x.path).sort((a, b) => a.c - b.c)[0];
    if (!win || win.c === Infinity) throw new Error("site-rhythm: no colouring satisfies the rules for: " + run.map((x) => x.label).join(" | "));
    win.path.forEach((g, k) => (out[i + k] = g));
    i = j;
  }
  return out;
}

function setGround(blockHtml, g) {
  const end = blockHtml.indexOf(">");
  let openTag = blockHtml.slice(0, end + 1);
  const hex = HEX[g];
  if (/\bstyle="/.test(openTag)) {
    openTag = openTag.replace(/\bstyle="([^"]*)"/, (all, st) => {
      if (/background(?:-color)?:\s*#[0-9A-Fa-f]{3,6}\b/.test(st)) return `style="${st.replace(/background(?:-color)?:\s*#[0-9A-Fa-f]{3,6}\b/, `background: ${hex}`)}"`;
      return `style="${st.replace(/;?\s*$/, "")}; background: ${hex}"`;
    });
  } else openTag = openTag.replace(/>$/, ` style="background: ${hex}">`);
  return openTag + blockHtml.slice(end + 1);
}

export function problems(html, file) {
  const seq = sequence(html, file), f = [];
  for (let i = 0; i < seq.length; i++) {
    if (seq[i].g === "porcelain") f.push(`Porcelain section ground: ${seq[i].label}`);
    if (seq[i].noMist && seq[i].g === "mist") f.push(`Mist on a Haze page: ${seq[i].label}`);
    if (seq[i].pinned && seq[i].g !== seq[i].pinned) f.push(`Questions section is ${seq[i].g}, not ${seq[i].pinned}: ${seq[i].label}`);
    if (i && !seq[i].fixed && !seq[i - 1].fixed && clash(seq[i].g, seq[i - 1].g)) f.push(`${seq[i - 1].label} | ${seq[i].label} (${seq[i - 1].g}/${seq[i].g})`);
  }
  return f;
}

function pages() {
  return fs.readdirSync(KQ, { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => path.join(KQ, f));
}

const args = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  if (args[0] === "--print") {
    const routes = JSON.parse(fs.readFileSync(path.join(ROOT, "site-routes.json"), "utf8"));
    const r = routes.find((x) => x.route === args[1]) || process.exit(2);
    const html = fs.readFileSync(path.join(ROOT, "public", r.file), "utf8");
    for (const s of sequence(html, r.file)) console.log(`${s.fixed ? "fixed" : "light"}  ${s.g.padEnd(9)} ${s.label}`);
    console.log(problems(html, r.file).join("\n") || "no problems");
  } else if (args[0] === "--check") {
    let n = 0, rep = 0, por = 0; const lines = [];
    for (const f of pages()) {
      n++;
      for (const p of problems(fs.readFileSync(f, "utf8"), f)) { if (p.startsWith("Porcelain")) por++; else rep++; if (lines.length < 40) lines.push(`${path.relative(KQ, f)}: ${p}`); }
    }
    if (rep || por) { console.log(`FAIL ${n} pages, ${rep} repeats, ${por} porcelain section grounds\n` + lines.join("\n")); process.exit(1); }
    console.log(`PASS ${n} pages, 0 repeats, 0 porcelain section grounds`);
  } else {
    let changed = 0, n = 0;
    for (const f of pages()) {
      let html = fs.readFileSync(f, "utf8");
      const seq = sequence(html, f); if (!seq.length) continue;
      n++;
      const pick = assign(seq);
      let out = "", at = 0, touched = false;
      seq.forEach((s, i) => {
        out += html.slice(at, s.start);
        let bl = html.slice(s.start, s.end);
        if (!s.fixed && pick[i] !== s.g) { bl = setGround(bl, pick[i]); touched = true; }
        if (!s.fixed && pick[i] === "haze" && !/^<[^>]*data-ground="haze"/.test(bl)) { bl = bl.replace(/^<(section|nav)\b/, '<$1 data-ground="haze"'); touched = true; }
        out += bl; at = s.end;
      });
      out += html.slice(at);
      if (out.includes('data-ground="haze"') && !out.includes("data-kq-haze")) out = out.replace("</head>", () => `<style data-kq-haze>[data-ground="haze"] [style*="color: #626366"],[data-ground="haze"] [style*="color:#626366"]{color:#4E5A66!important}[data-ground="haze"] :is(.kq-sib-a>span,.kq-pg,.kq-more-wait,.kq-hubnav>p,.kq-gcount){color:#4E5A66!important}main [data-kq-questions][data-ground="haze"]:not(#kq-s):not(#kq-t){background:#D6E0EA!important}</style></head>`);
      if (touched) { fs.writeFileSync(f, out); changed++; }
      const left = problems(out, f);
      if (left.length) { console.error(`site-rhythm: ${path.relative(KQ, f)} still has: ${left[0]}`); process.exit(1); }
    }
    console.log(`site-rhythm: ${n} pages checked, ${changed} recoloured; no neighbouring sections share a ground`);
  }
}
