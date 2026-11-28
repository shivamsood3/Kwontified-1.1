#!/usr/bin/env node
// Colour rhythm (design item 14 and 19, 2026-11-28).
// - No two neighbouring top-level sections of a page share a light ground.
// - Porcelain (#FDFCFA) is for cards and form fields, never a section ground.
// - Light grounds: Ivory #F8F6F1, Mist #E1E9F1, Linen #EDE6D9. Mist and Linen are too close to sit
//   side by side, so Linen always neighbours Ivory, Navy or an image.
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
const HEX = { ivory: "#F8F6F1", mist: "#E1E9F1", linen: "#EDE6D9", porcelain: "#FDFCFA" };
const NAVY = new Set(["#102A4C", "#0A1C36", "#0E2238", "#193D5C"]);
const LIGHT = new Map([["#F8F6F1", "ivory"], ["#E1E9F1", "mist"], ["#EDE6D9", "linen"], ["#FDFCFA", "porcelain"], ["#FFFFFF", "porcelain"], ["#FFF", "porcelain"]]);
// grounds set by classes in the shared stylesheet (site-bundle moves them out of the page)
const CLASS_GROUND = [[/\bkq-close\b/, "navy"], [/\bkq-car\b/, "navy"], [/\bkq-hero-dark\b/, "navy"], [/\bkq-hero\b/, "image"], [/\bkq-cc-proof\b/, "porcelain"], [/\bkq-sib\b/, "porcelain"], [/\bkq-cc-where\b/, "porcelain"], [/\bkq-onpage\b/, "ivory"]];
const PAGE_GROUND = "ivory"; // body background

const clash = (a, b) => a === b || (a === "mist" && b === "linen") || (a === "linen" && b === "mist");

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

export function sequence(html) {
  return blocks(html).map((bl) => ({ ...bl, ...ground(html.slice(bl.start, bl.end)), label: label(html.slice(bl.start, bl.end)) })).filter((s) => !s.skip);
}
function label(h) {
  const m = h.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/);
  if (m) return m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
  return ((h.match(/aria-label="([^"]*)"/) || [])[1] || (h.match(/class="([^"]*)"/) || [])[1] || "section").slice(0, 40);
}

// choose grounds: keep each light section's colour unless it clashes with the previous one
export function assign(seq) {
  const out = [];
  for (let i = 0; i < seq.length; i++) {
    const s = seq[i], prev = out[i - 1];
    if (s.fixed) { out.push(s.g); continue; }
    const want = s.g === "porcelain" ? ["linen", "ivory", "mist"] : [s.g, ...["ivory", "mist", "linen"].filter((g) => g !== s.g)];
    const next = seq[i + 1] && seq[i + 1].fixed ? seq[i + 1].g : null;
    const pick = want.find((g) => (!prev || !clash(g, prev)) && (!next || !clash(g, next))) || want.find((g) => !prev || !clash(g, prev));
    out.push(pick);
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

export function problems(html) {
  const seq = sequence(html), f = [];
  for (let i = 0; i < seq.length; i++) {
    if (seq[i].g === "porcelain") f.push(`Porcelain section ground: ${seq[i].label}`);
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
    for (const s of sequence(html)) console.log(`${s.fixed ? "fixed" : "light"}  ${s.g.padEnd(9)} ${s.label}`);
    console.log(problems(html).join("\n") || "no problems");
  } else if (args[0] === "--check") {
    let n = 0, rep = 0, por = 0; const lines = [];
    for (const f of pages()) {
      n++;
      for (const p of problems(fs.readFileSync(f, "utf8"))) { p.startsWith("Porcelain") ? por++ : rep++; if (lines.length < 40) lines.push(`${path.relative(KQ, f)}: ${p}`); }
    }
    if (rep || por) { console.log(`FAIL ${n} pages, ${rep} repeats, ${por} porcelain section grounds\n` + lines.join("\n")); process.exit(1); }
    console.log(`PASS ${n} pages, 0 repeats, 0 porcelain section grounds`);
  } else {
    let changed = 0, n = 0;
    for (const f of pages()) {
      let html = fs.readFileSync(f, "utf8");
      const seq = sequence(html); if (!seq.length) continue;
      n++;
      const pick = assign(seq);
      let out = "", at = 0, touched = false;
      seq.forEach((s, i) => {
        out += html.slice(at, s.start);
        let bl = html.slice(s.start, s.end);
        if (!s.fixed && pick[i] !== s.g) { bl = setGround(bl, pick[i]); touched = true; }
        out += bl; at = s.end;
      });
      out += html.slice(at);
      if (touched) { fs.writeFileSync(f, out); changed++; }
      const left = problems(out);
      if (left.length) { console.error(`site-rhythm: ${path.relative(KQ, f)} still has: ${left[0]}`); process.exit(1); }
    }
    console.log(`site-rhythm: ${n} pages checked, ${changed} recoloured; no neighbouring sections share a ground`);
  }
}
