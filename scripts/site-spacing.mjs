#!/usr/bin/env node
// One spacing scale, consistent Questions sections and phone logo grids (round 2, items 2, 3, 8).
// Design: docs/kwontified/specs/2026-11-28-site-refinements-round2-design.md
//
// Every page step wrote its own section padding (72, 86, 89, 101, 115, 130 px on desktop; 40 to 132 px
// on phones), so neighbouring sections breathed differently. This step gives every top-level section of
// <main> one of three roles and sets its padding from the role, over whatever the page step wrote:
//
//   standard  clamp(64px, 9vw, 128px) top and bottom (128px at 1440), 56px on phones (<= 760px)
//   compact   clamp(48px, 5.6vw, 80px) (80px at 1440; 5vw would give 72), 48px on phones: the logo bands (Home's Selected
//             clients and Featured in), sibling navigation (.kq-sib) and Where we run it
//   none      keeps its own padding: heroes and page headers (a section holding the page's <h1>),
//             the navy closing band, the contact hero, the Work carousel, article headers and bodies,
//             the on-page navigation bar and the Capabilities matrix
//   side gutters clamp(20px, 4.4vw, 64px) for standard and compact (64px at 1440, 20px on phones).
//
// The role is written as data-space="..." on the section; scripts/check-spacing.mjs measures it. Where a
// page step put the padding on the section's inner wrapper (Home), the wrapper is marked
// data-space-wrap and its padding moves to the section. One <style data-kq-spacing> per page (site-bundle
// moves it into a shared file).
//
// Questions sections (item 3): every section whose heading starts with "Questions" looks like Retail
// Media's: Mist ground, each question a Porcelain card with the same padding, gap and toggle. The section
// is marked data-kq-questions and given a Mist ground (site-rhythm.mjs keeps it Mist). A closed
// question's answer is hidden from view until it opens, so it no longer counts as content below the list.
//
// Phone logo grids (item 2): client logos three to a row and press wordmarks two to a row, each drawn at
// about 70% of its size (capped by height and at 70% of its cell), 24px between rows and 20px between
// columns, so no two logos sit closer than 16px. The lists carry kq-ll classes (site-logos.mjs).
//
// Runs after site-effects.mjs and before site-rhythm.mjs. Safe to run again on its own output.
//   node scripts/site-spacing.mjs            rewrite public/_kq/*.html
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const KQ = process.env.KQ_DIR || path.join(ROOT, "public/_kq");
const fail = (m) => { throw new Error("site-spacing: " + m); };

// top-level children of <main> that are sections or navs; a div or article wrapper holding sections is
// looked through (the same reading site-rhythm.mjs and check-spacing.mjs use)
function blocks(html) {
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

const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;| /g, " ").replace(/\s+/g, " ").trim();
const attr = (open, name) => (open.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1] || "";

// the role of one top-level block
export function role(block, ctx) {
  const open = block.slice(0, block.indexOf(">") + 1);
  const cls = attr(open, "class"), id = attr(open, "id"), label = attr(open, "aria-label") + " " + attr(open, "data-kq-label");
  if (/\bkq-(hero|fh|close|ct|car|onpage)\b/.test(cls)) return "none";
  if (/Article header/.test(label)) return "none";
  if (/<article\b[^>]*data-art="body"/.test(block)) return "article"; // keeps its sides and top; standard space below (QA ux-r5-01)
  if (id === "by-channel") return "none"; // the Capabilities matrix keeps its own (the client portal section is standard)
  if (/<h1\b/.test(block) && !ctx.only) return "none"; // a page header (a page whose one section is its whole body is standard)
  // a long-form body with full-bleed pictures (a job description): like an article body it keeps its
  // pictures edge to edge; its top and bottom follow the standard scale (data-space-body)
  if (/<figure class="kq-break\b/.test(block)) return "body";
  if (/\bkq-sib\b/.test(cls) || id === "where-we-run-it" || /\bkq-wr\b/.test(cls)) return "compact";
  if (ctx.home && (id === "clients" || id === "press")) return "compact";
  return "standard";
}

const QUESTIONS = (block) => { const m = block.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/); return !!m && /^Questions\b/.test(text(m[1])); };

function setAttr(open, name, value) {
  if (new RegExp(`\\s${name}="[^"]*"`).test(open)) return open.replace(new RegExp(`\\s${name}="[^"]*"`), ` ${name}="${value}"`);
  return open.replace(/^<(\w+)/, `<$1 ${name}="${value}"`);
}
function setBackground(open, hex) {
  if (/\sstyle="/.test(open)) return open.replace(/\sstyle="([^"]*)"/, (all, st) => /background(?:-color)?:\s*#[0-9A-Fa-f]{3,6}\b/.test(st)
    ? ` style="${st.replace(/background(?:-color)?:\s*#[0-9A-Fa-f]{3,6}\b/, `background: ${hex}`)}"`
    : ` style="${st.replace(/;?\s*$/, "")}; background: ${hex}"`);
  return open.replace(/>$/, ` style="background: ${hex}">`);
}

export function apply(html, file) {
  const bl = blocks(html);
  if (!bl.length) return { html, n: 0 };
  const ctx = { home: /^([a-z]{2}--)?index\.html$/.test(file), only: bl.length === 1 };
  let out = "", at = 0, q = 0;
  for (const b of bl) {
    out += html.slice(at, b.start);
    let block = html.slice(b.start, b.end);
    const end = block.indexOf(">") + 1;
    let open = block.slice(0, end), rest = block.slice(end);
    const r = role(block, ctx);
    open = setAttr(open, "data-space", r === "body" || r === "article" ? "none" : r);
    if (r === "body") open = setAttr(open, "data-space-body", "");
    if (r === "article") open = setAttr(open, "data-space-art", "");
    if (r !== "none" && r !== "body" && r !== "article") {
      // padding written on the inner wrapper (Home's sections) moves to the section
      rest = rest.replace(/^(\s*<div\b)([^>]*)>/, (all, tag, attrs) => {
        const st = attr(attrs, "style");
        if (!/(^|;)\s*padding(-top|-bottom)?:/.test(st) || /data-space-wrap/.test(attrs)) return all;
        return `${tag} data-space-wrap${attrs}>`;
      });
    }
    if (QUESTIONS(block)) { open = setAttr(open, "data-kq-questions", ""); open = setBackground(open, "#E1E9F1"); q++; }
    out += open + rest;
    at = b.end;
  }
  out += html.slice(at);
  out = out.replace(/<style data-kq-spacing>[\s\S]*?<\/style>/g, "");
  if (out.split("</head>").length !== 2) fail(`${file}: expected one </head>`);
  out = out.replace("</head>", () => CSS + "</head>");
  return { html: out, n: bl.length, q };
}

const S = "clamp(64px,9vw,128px)", C = "clamp(48px,5.6vw,80px)", G = "clamp(20px,4.4vw,64px)";
export const CSS = `<style data-kq-spacing>
/* one spacing scale (scripts/site-spacing.mjs): standard ${S}, compact ${C}, gutters ${G}.
   :not(#kq-s):not(#kq-t) lifts these rules over the page steps' own !important padding rules. */
main [data-space="standard"]:not(#kq-s):not(#kq-t){padding-top:${S}!important;padding-bottom:${S}!important;padding-left:${G}!important;padding-right:${G}!important}
main [data-space="compact"]:not(#kq-s):not(#kq-t){padding-top:${C}!important;padding-bottom:${C}!important;padding-left:${G}!important;padding-right:${G}!important}
main [data-space]:not(#kq-s):not(#kq-t)>[data-space-wrap]{padding:0!important;max-width:1312px!important;margin-left:auto!important;margin-right:auto!important}
/* the content starts and ends at the padding: no stray margin above the first or below the last block */
main :is([data-space="standard"],[data-space="compact"])>div>:first-child{margin-top:0!important}
main :is([data-space="standard"],[data-space="compact"])>div>:last-child{margin-bottom:0!important}
main :is([data-space="standard"],[data-space="compact"]) .kq-mapcol>.kq-h2:first-child{margin-top:0!important}
/* the Work filter panel starts the section (only screen-reader text comes before it) */
main [data-space="standard"] .kq-wf>.kq-fctl{margin-top:0!important}
/* a masonry column's last picture keeps no margin below it (Creative Studio's work) */
main [data-space] figure[style*="break-inside: avoid"]:last-child{margin-bottom:0!important}
/* the channel hub drawing has a band of its own navy above and below the rings; the band's whitespace is the padding */
main [data-space] .kq-dg-hub{margin-top:-6.7%!important;margin-bottom:-6.7%!important}
/* "What you see" boxes are cards: Porcelain, so they read on Mist as well as on Ivory */
main .kq-ab-see{background:#FDFCFA!important}
/* the Perspectives search panel is a card: Porcelain, so it stays visible on any section ground */
main .kq-psf{background:#FDFCFA!important}
/* the job description body: standard top and bottom; its first and last parts start and end at the edge */
main [data-space-body]:not(#kq-s):not(#kq-t){padding-top:${S}!important;padding-bottom:${S}!important}
main [data-space-body]>div>div>section:first-child{padding-top:0!important;border-top:0!important}
main [data-space-body]>div>div>section:last-child{padding-bottom:0!important}
/* the Apply band's short gold rule above its heading is a decorative hairline (house rules); the heading starts the band */
main [data-space="standard"]>div>div[aria-hidden="true"][style*="height: 3px"]:first-child{display:none!important}
/* a picture box the same navy as its section adds invisible space (Agentic Commerce's opening) */
main [data-space][style*="background: #102A4C"] div[style*="background: #102A4C; padding:"]{padding:0!important}
main [data-space="compact"]:not(#kq-s):not(#kq-t).kq-sib .kq-sib-a{padding-top:0!important;padding-bottom:0!important}
/* an article body runs on from its header (same ground), and ends with standard space before the next band */
main [data-space-art]:not(#kq-s):not(#kq-t){padding-bottom:${S}!important}
@media (max-width:760px){
main [data-space-art]:not(#kq-s):not(#kq-t){padding-bottom:56px!important}
main [data-space="standard"]:not(#kq-s):not(#kq-t),main [data-space-body]:not(#kq-s):not(#kq-t){padding-top:56px!important;padding-bottom:56px!important}
main [data-space="compact"]:not(#kq-s):not(#kq-t){padding-top:48px!important;padding-bottom:48px!important}
main [data-space="compact"]:not(#kq-s):not(#kq-t).kq-sib .kq-sib-all{padding:20px 0 0!important}
/* a heading row with a pager: the heading sits at the top of the row (Perspectives) */
main [data-space="standard"]>div>div:has(>.kq-pg){align-items:flex-start!important}
/* the gallery's sticky filter bar sits inside the gutters as a toolbar card (it ran edge to edge) */
main [data-space="standard"] .kq-gbar{margin-left:0!important;margin-right:0!important;padding-left:12px!important;padding-right:12px!important}
}
/* at 320px the channel tiles' 300px column is wider than the page: one column that fits (International channels) */
@media (max-width:420px){main .kq-grid{grid-template-columns:minmax(0,1fr)!important}}
/* Why Kwontified hides this picture at 600px and below (site-about.mjs); its empty column no longer leaves the row gap behind */
@media (max-width:600px){main #operators div:has(>img:only-child){display:none!important}}
/* Questions sections: Mist ground, Porcelain question cards, the Retail Media layout */
main [data-kq-questions]:not(#kq-s):not(#kq-t){background:#E1E9F1!important}
main [data-kq-questions]:not(#kq-s):not(#kq-t) h2{font-size:clamp(30px,2.8vw,40px)!important;line-height:1.06!important;letter-spacing:-.025em!important;font-weight:400!important;color:#102A4C}
main [data-kq-questions]:not(#kq-s):not(#kq-t) details{background:#FDFCFA!important;padding:28px 32px!important;border:0!important}
main [data-kq-questions]:not(#kq-s):not(#kq-t) summary{font-size:22px!important;line-height:1.3;font-weight:500!important}
@media (max-width:760px){
main [data-kq-questions]:not(#kq-s):not(#kq-t) details{padding:20px 22px!important}
main [data-kq-questions]:not(#kq-s):not(#kq-t) summary{font-size:19px!important}
}
/* a closed answer is out of view until its question opens (hidden after the close animation) */
details:has(>.kq-q):not([open])>:not(summary){visibility:hidden;transition:visibility 0s linear 320ms}
details[open]:has(>.kq-q)>:not(summary){visibility:visible}
/* phone logo grids: clients three to a row, press wordmarks two; logos at about 70% of their drawn size,
   no wider than 70% of the cell or than a 30px (press 26px) tall drawing allows; 24px rows, 20px columns.
   :not(#kq-l) lifts the rule over the page steps' id-scoped logo rules. */
@media (max-width:760px){
main ul.kq-ll:not(#kq-l):not(#kq-m){display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:24px 20px!important;justify-items:stretch;align-items:center}
main ul.kq-ll.kq-ll-press:not(#kq-l):not(#kq-m){grid-template-columns:repeat(2,minmax(0,1fr))!important;column-gap:12px!important}
main ul.kq-ll:not(#kq-l):not(#kq-m)>li{min-width:0!important;min-height:40px!important;flex:none!important;display:flex!important;align-items:center!important;justify-content:center!important}
main ul.kq-ll:not(#kq-l):not(#kq-m)>li>img{width:min(calc(var(--kq-lw) * .7),70%,calc(30px * var(--kq-lr)))!important;max-width:70%!important;height:auto!important;max-height:none!important}
main ul.kq-ll.kq-ll-press:not(#kq-l):not(#kq-m)>li>img{width:min(calc(var(--kq-lw) * .7),70%,calc(26px * var(--kq-lr)))!important}
}
</style>`;

if (import.meta.url === `file://${process.argv[1]}`) {
  let pages = 0, sections = 0, questions = 0;
  for (const f of fs.readdirSync(KQ).filter((x) => x.endsWith(".html")).sort()) {
    const file = path.join(KQ, f);
    const r = apply(fs.readFileSync(file, "utf8"), f);
    if (!r.n) continue;
    fs.writeFileSync(file, r.html);
    pages++; sections += r.n; questions += r.q;
  }
  if (pages < 40) fail(`only ${pages} pages have sections; expected every page`);
  console.log(`site-spacing: ${sections} sections on ${pages} pages given a spacing role; ${questions} Questions sections set to Mist with Porcelain cards`);
}
