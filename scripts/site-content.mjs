// Content changes applied after site-fixes.mjs, on public/_kq.
//   1. Accessibility statement at /accessibility (Terms layout); footer links point to it
//   2. Newsletter confirmation page at /subscribe/thank-you (Thank-you layout);
//      the newsletter form opens it after a successful sign-up
//   3. press releases renamed and reworded (three names removed), press materials block removed
//   4. "one plan" copy becomes one agile omni-channel strategy, with an explainer
//   5. the "One strategy" hub on /channels redrawn with a larger centre and a wider orbit
// Each edit asserts that it matched, so a changed export fails the build loudly.
import fs from "node:fs";
import path from "node:path";
import { latestCards } from "./latest-cards.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const KQ = path.join(ROOT, "public/_kq");
const P = {};
for (const f of fs.readdirSync(KQ)) if (f.endsWith(".html")) P[f] = fs.readFileSync(path.join(KQ, f), "utf8");
const fail = (m) => { throw new Error("site-content: " + m); };
const count = (s, x) => s.split(x).length - 1;
// JSON-LD copies of the same sentence escape non-ASCII characters and keep a bare ampersand
const ld = (s) => s.replace(/&amp;/g, "&").replace(/[\u0080-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
function swap(file, from, to) {
  if (!count(P[file], from)) fail(`${file}: "${from.slice(0, 50)}" not found`);
  P[file] = P[file].split(from).join(to).split(ld(from)).join(ld(to));
}
const setMeta = (h, title, desc, route) => {
  h = h.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title} | Kwontified</title>`);
  h = h.replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, (_, a) => `${a}${title} | Kwontified`);
  h = h.replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, (_, a) => a + desc);
  return h.replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*/g, (_, a) => `${a}https://kwontified.com${route}`);
};
const newRoutes = [];
const addPage = (route, html, source) => {
  const file = route.slice(1).replace(/\//g, "--") + ".html";
  P[file] = html;
  newRoutes.push({ route, file: `/_kq/${file}`, source });
};

// ---- 1. Accessibility ------------------------------------------------------------
{
  const SECTIONS = [
    ["Our commitment", [
      "<strong>Last Updated:</strong> November 26, 2026",
      "Kwontified wants everyone to be able to use kwontified.com and the Kwontified client portal, including people who rely on screen readers, keyboard navigation, voice control, screen magnification or other assistive technology.",
      "Our goal is to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at Level AA across the site and the client portal.",
    ]],
    ["What we do", [
      "Pages are built with headings, landmarks and labels that assistive technology can read, and images carry text descriptions.",
      "Every link, button and form can be reached and used with a keyboard, with a visible focus indicator.",
      "Text and controls are designed to meet contrast requirements, and pages can be zoomed and reflowed on small screens.",
      "Moving content can be paused, and animation is reduced for visitors whose device asks for reduced motion.",
    ]],
    ["Known limitations", [
      "The site has not yet had an independent accessibility audit, so some pages may not fully meet our goal. Charts, downloadable documents and content hosted by other companies, such as press articles, marketplaces and social platforms, are the areas most likely to fall short.",
      "We treat a reported barrier as a defect and fix it as quickly as we can.",
    ]],
    ["Feedback and help", [
      "If something on this site is difficult to use, or you need information from it in another format, tell us. Please include the page address, what you were trying to do and the assistive technology you use, if any.",
      'Email: <a href="mailto:contact@kwontified.com">contact@kwontified.com</a><br>Phone: <a href="tel:+14048739148">404.873.9148</a>',
      "We aim to reply within two business days.",
    ]],
  ];
  let h = P["terms.html"] || fail("no Terms page to build the Accessibility page from");
  h = setMeta(h, "Accessibility", "How Kwontified works to make kwontified.com and its client portal usable by everyone, and how to tell us about a barrier.", "/accessibility");
  const one = (re, fn) => { let k = 0; h = h.replace(re, (...a) => { k++; return fn(...a); }); if (k !== 1) fail(`accessibility template: ${k} of ${re}`); };
  const m0 = h.indexOf("<main");
  one(/(<span class="kq-line">)Terms of Use(<\/span>)/g, (_, a, b) => a + "Accessibility" + b);
  one(/(<nav aria-label="Breadcrumb"[^>]*>[\s\S]*?<span aria-current="page">)Terms of Use(<\/span>)/g, (_, a, b) => a + "Accessibility" + b);
  one(/(<\/h1><p[^>]*>)The terms that govern[^<]*/g, (_, a) => a + "How we work to make kwontified.com and the Kwontified client portal usable by everyone, and how to reach us if something gets in your way.");
  const nav = h.indexOf('<nav aria-label="On this page"', m0), navEnd = h.indexOf("</nav>", nav) + 6;
  const li = h.slice(nav, navEnd).match(/<li[^>]*><a href="#s1"[^>]*>/) || fail("no contents entry");
  const h2 = h.slice(navEnd).match(/<h2 id="s1"[^>]*>/) || fail("no section heading");
  const p = h.slice(navEnd).match(/<\/h2>(<p[^>]*>)/) || fail("no paragraph");
  one(/(<nav aria-label="On this page"[\s\S]*?<ol[^>]*>)[\s\S]*?(<\/ol>)/g, (_, a, b) => a + SECTIONS.map(([t], i) => `${li[0].replace("#s1", "#s" + (i + 1))}${i + 1}. ${t}</a></li>`).join("") + b);
  const navEnd2 = h.indexOf("</nav>", h.indexOf('<nav aria-label="On this page"', m0)) + 6;
  const open = h.indexOf(">", h.indexOf("<div", navEnd2)) + 1;
  const secEnd = h.indexOf("</section>", open);
  const tail = h.slice(open, secEnd).match(/(?:\s*<\/div>){3}\s*$/) || fail("accessibility template: end of policy text not found");
  const close = secEnd - tail[0].length;
  h = h.slice(0, open) + SECTIONS.map(([t, ps], i) => `${h2[0].replace('id="s1"', `id="s${i + 1}"`)}${i + 1}. ${t}</h2>` + ps.map((x) => p[1] + x + "</p>").join("")).join("") + h.slice(close);
  if (/Terms of Use|binding agreement|legal@kwontified/.test(h.slice(h.indexOf("<main"), h.indexOf("</main>")).replace(/<a href="\/terms"[^>]*>[^<]*<\/a>/g, ""))) fail("accessibility page: Terms text left behind");
  addPage("/accessibility", h, "Terms.html layout (site-content)");
  let n = 0;
  for (const f of Object.keys(P)) P[f] = P[f].replace(/href="\/privacy"([^>]*>\s*Accessibility\s*<)/g, (_, a) => { n++; return `href="/accessibility"${a}`; });
  if (n < 90) fail(`only ${n} Accessibility footer links found`);
}

// ---- 2. Newsletter confirmation -----------------------------------------------------
// The page a visitor lands on after signing up in the footer. It confirms the sign-up, says
// what arrives, how often and from where, offers the three newest articles, and replaces the
// footer sign-up form (they have just used it) with a prompt to request a review.
// With double opt-in the sign-up API answers confirm: true and the form opens the page with
// ?confirm=1, which swaps in the "confirm by email" wording.
{
  let h = P["contact--thank-you.html"] || fail("no Thank-you page");
  h = setMeta(h, "You’re subscribed", "You are subscribed to the Kwontified Briefing, our monthly note on the marketplace changes that matter for brands.", "/subscribe/thank-you");
  const sw = (from, to) => { if (count(h, from) !== 1) fail(`confirmation template: expected one "${from.slice(0, 40)}", found ${count(h, from)}`); h = h.split(from).join(to); };
  sw(">Thank you.</h1>", ">You’re subscribed.</h1>");
  sw("Your request has reached us. A member of our team will read it and reply within one business day to suggest times for a discovery call.", "Thank you. The Kwontified Briefing will reach your inbox once a month.");
  sw("On the call we ask about your channels, your goals and your constraints. Afterwards we send a short written note on where we see the growth and what it would take. Nothing more is needed from you now.", "Each issue covers the marketplace changes that matter, what they mean for your brand and our latest guides. Your first may be a few weeks away, so our three newest articles are below.");
  sw("If something changes before we speak, write to ", "Every issue comes from newsletter@kwontified.com and has a one-click unsubscribe link. Add the address to your contacts so the briefing reaches your inbox. If an issue does not arrive, check your spam folder or write to ");
  // questions about the briefing go to the address it is sent from
  sw('<a href="mailto:contact@kwontified.com" style="color: #F8F6F1">contact@kwontified.com</a>', '<a href="mailto:newsletter@kwontified.com" style="color: #F8F6F1">newsletter@kwontified.com</a>');
  // buttons: read now, or see the work
  const one = (re, fn, what) => { let k = 0; h = h.replace(re, (...a) => { k++; return fn(...a); }); if (k !== 1) fail(`confirmation template: ${what} matched ${k} times`); };
  one(/href="\/work"([^>]*>)See our work<\/a>/g, (_, x) => `href="/perspectives"${x}Browse Perspectives</a>`, "first button");
  one(/href="\/"([^>]*>)Back to the homepage<\/a>/g, (_, x) => `href="/work"${x}See our case studies</a>`, "second link");
  // the three newest articles replace the fixed cards (site-archive.mjs refreshes them)
  sw(">Recent work and thinking</h2>", ">The latest from Perspectives</h2>");
  one(/(<h2 id="related-title"[^>]*>[^<]*<\/h2><div[^>]*>)[\s\S]*?(<\/div><\/div><\/section>\s*<\/main>)/g, (_, a, b) => a + latestCards(P["perspectives.html"]) + b, "cards");
  // the visitor has just signed up, so the footer does not ask again
  one(/(<h2[^>]*>)Get our marketplace briefing once a month\.(<\/h2>\s*<p[^>]*>)[^<]*(<\/p>)\s*<form data-kq-form="newsletter"[\s\S]*?<\/form>/g, (_, a, b, c) =>
    `${a}Want a first read on your own account?${b}Share your channels and goals. A member of our team will reply within one business day to suggest times for a discovery call; your written first read follows the call.${c}` +
    '<a class="kq-btn" href="/contact" style="align-self: flex-start; margin-top: 10px; display: inline-flex; align-items: center; min-height: 46px; padding: 0 22px; box-sizing: border-box; background: #DCBF85; color: #102A4C; font-size: 16px; font-weight: 500; text-decoration: none">Request a marketplace review</a>', "footer sign-up block");
  // double opt-in: the same page, worded for someone who still has to confirm by email
  sw("</section>\n<section", `</section><script>/* confirm by email (double opt-in) */
(function(){if(!/[?&]confirm=1(&|$)/.test(location.search))return;var h=document.getElementById('page-title');if(!h)return;var ps=h.parentNode.querySelectorAll('p');if(ps.length<3||!ps[2].firstChild)return;
h.textContent='One step left.';ps[0].textContent='We have sent a confirmation email to the address you entered. Open it and select the link to start receiving the Kwontified Briefing.';
ps[2].firstChild.nodeValue='The email comes from newsletter@kwontified.com. If it has not arrived in a few minutes, check your spam folder or write to ';
document.title='Confirm your subscription | Kwontified';})();</script>\n<section`);
  if (!/<meta name="robots"/.test(h)) h = h.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">');
  if (/data-kq-form="newsletter"/.test(h)) fail("confirmation page still has a sign-up form");
  addPage("/subscribe/thank-you", h, "ThankYou.html layout (site-content)");
  // the newsletter form opens the confirmation page once the sign-up is saved
  let n = 0;
  for (const f of Object.keys(P)) P[f] = P[f].replace(/var p=document\.createElement\('p'\);p\.setAttribute\('role','status'\);[\s\S]*?f\.replaceWith\(p\);/, () => { n++; return "return r.json().catch(function(){return {};}).then(function(j){location.assign('/subscribe/thank-you'+(j&&j.confirm?'?confirm=1':''));});"; });
  if (n < 90) fail(`newsletter form hook found on only ${n} pages`);
}

// ---- 2b. Newsletter sign-up page (Mailchimp; Jordan, 2026-11-29) ----------------------
// /subscribe carries the Kwontified Marketplace Briefing sign-up form, which posts straight to the
// Mailchimp audience (the action address, field names and the hidden bot field come from Mailchimp's
// embed code for the audience; first and last name are required there). It is the site's own markup and
// styling: Mailchimp's stylesheet, jQuery and validation scripts are not loaded, the browser checks the
// required fields. The footer form on every page keeps its one email field and opens this page with the
// address filled in (with or without JavaScript), so nothing is sent to /api/subscribe any more.
{
  const MC_ACTION = "https://kwontified.us13.list-manage.com/subscribe/post?u=993072f5a28afc32eca522c55&amp;id=ec34d93f1d&amp;f_id=00d551e9f0";
  const MC_BOT = "b_993072f5a28afc32eca522c55_ec34d93f1d";
  let h = P["subscribe--thank-you.html"] || fail("no confirmation page to build the sign-up page from");
  h = setMeta(h, "Subscribe to the Kwontified Marketplace Briefing", "Sign up for the Kwontified Marketplace Briefing: one email a month on the marketplace changes that matter for brands, and what to do about them.", "/subscribe");
  const sw = (from, to) => { if (count(h, from) !== 1) fail(`sign-up page: expected one "${from.slice(0, 40)}", found ${count(h, from)}`); h = h.split(from).join(to); };
  const one = (re, fn, what) => { let k = 0; h = h.replace(re, (...a) => { k++; return fn(...a); }); if (k !== 1) fail(`sign-up page: ${what} matched ${k} times`); };
  sw('aria-label="Confirmation"', 'aria-label="Newsletter sign-up"');
  sw(">You’re subscribed.</h1>", ">The Kwontified Marketplace Briefing.</h1>");
  sw("Thank you. The Kwontified Briefing will reach your inbox once a month.", "One email a month on the marketplace changes that matter for brands.");
  sw("Each issue covers the marketplace changes that matter, what they mean for your brand and our latest guides. Your first may be a few weeks away, so our three newest articles are below.", "Each issue covers what changed on the marketplaces, what it means for your brand and our latest guides.");
  one(/<script>\/\* confirm by email \(double opt-in\) \*\/[\s\S]*?<\/script>/g, () => "", "the confirm-by-email script");
  const L = 'style="display: block; font-size: 15px; line-height: 1.4; color: #F8F6F1; margin-bottom: 8px"';
  const I = 'style="display: block; width: 100%; box-sizing: border-box; min-height: 48px; padding: 12px 14px; font: inherit; font-size: 16px; color: #102A4C; background: #FDFCFA; border: 1px solid #C5CCD3; border-radius: 2px"';
  const field = (id, name, label, type, auto, req, max) =>
    `<div class="kq-sub-f"><label for="${id}" ${L}>${label}${req ? "" : ' <span style="color: #C9D4DF">(optional)</span>'}</label><input id="${id}" type="${type}" name="${name}" autocomplete="${auto}" maxlength="${max}"${req ? ' required="required"' : ""} ${I}></div>`;
  // no data-kq-form attribute: the export's runtime cancels the submit of any form that has one
  const form =
    `<form class="kq-sub" action="${MC_ACTION}" method="post" style="margin-top: 36px; max-width: 640px">` +
    `<div class="kq-sub-g">` +
    field("mce-EMAIL", "EMAIL", "Email address", "email", "email", true, 254).replace('class="kq-sub-f"', 'class="kq-sub-f kq-sub-w"') +
    field("mce-FNAME", "FNAME", "First name", "text", "given-name", true, 80) +
    field("mce-LNAME", "LNAME", "Last name", "text", "family-name", true, 80) +
    field("mce-MMERGE5", "MMERGE5", "Brand name", "text", "organization", false, 120) +
    field("mce-MMERGE8", "MMERGE8", "Job title", "text", "organization-title", false, 120) +
    `</div>` +
    `<div aria-hidden="true" style="position: absolute; left: -5000px"><input type="text" name="${MC_BOT}" tabindex="-1" value="" autocomplete="off"></div>` +
    `<button type="submit" class="kq-btn" style="margin-top: 28px; background: #DCBF85; color: #102A4C; border: 0; padding: 16px 28px; min-height: 52px; font: inherit; font-size: 18px; font-weight: 500; cursor: pointer">Subscribe</button>` +
    `<p style="margin: 20px 0 0; font-size: 15px; line-height: 1.6; max-width: 40em; color: #C9D4DF">Selecting Subscribe sends these details to Mailchimp, which delivers the briefing for us. Every issue comes from newsletter@kwontified.com and has a one-click unsubscribe link. See our <a href="/privacy" style="color: #F8F6F1">Privacy Policy</a>.</p>` +
    `</form>` +
    `<style>.kq-sub-g{display:grid;grid-template-columns:minmax(0,1fr);gap:20px}@media (min-width:600px){.kq-sub-g{grid-template-columns:repeat(2,minmax(0,1fr))}.kq-sub-w{grid-column:1 / -1}}.kq-sub input:focus-visible{outline:3px solid #DCBF85;outline-offset:2px}</style>` +
    `<script>/* email carried over from the footer form */(function(){var m=/[?&]email=([^&]*)/.exec(location.search);if(!m)return;var e=document.getElementById('mce-EMAIL');if(!e)return;try{e.value=decodeURIComponent(m[1].replace(/\\+/g,' '));}catch(x){return;}var f=document.getElementById('mce-FNAME');if(e.value&&f)f.focus({preventScroll:true});})();</script>` +
    // Jordan, 2026-11-29: after signing up the visitor lands on /subscribe/thank-you, on this site. Mailchimp has
    // no cross-origin answer to read, so the form is sent through its post-json address (the one Mailchimp's own
    // embedded forms use), which answers by calling a function. Success goes to the thank-you page (with
    // ?confirm=1 when Mailchimp says a confirmation email was sent); a refusal (already subscribed, bad address)
    // is shown under the button. Without JavaScript, or if Mailchimp does not answer in 10 s, the form posts to
    // Mailchimp as before. next.config.ts allows the script from the Mailchimp host.
    `<script>/* newsletter sign-up: answer read here, thank-you page on this site */(function(){var d=document,f=d.querySelector('form.kq-sub');if(!f||!f.action||f.action.indexOf('/subscribe/post?')<0)return;
var b=f.querySelector('button[type=submit]'),note=d.createElement('p');note.setAttribute('role','alert');note.style.cssText='margin:16px 0 0;font-size:16px;line-height:1.5;color:#F8F6F1;max-width:40em';note.hidden=true;b.insertAdjacentElement('afterend',note);
var busy=false;f.addEventListener('submit',function(ev){if(busy||!f.checkValidity||!f.checkValidity())return;ev.preventDefault();busy=true;b.disabled=true;note.hidden=true;
var q=[],els=f.elements;for(var i=0;i<els.length;i++){var el=els[i];if(el.name&&el.type!=='submit')q.push(encodeURIComponent(el.name)+'='+encodeURIComponent(el.value));}
var cb='kqMc'+Date.now(),s=d.createElement('script'),done=false,t;
function plain(){if(done)return;done=true;clearTimeout(t);try{delete window[cb];}catch(x){}busy=true;f.submit();}
window[cb]=function(r){if(done)return;done=true;clearTimeout(t);try{delete window[cb];}catch(x){}s.remove();
if(r&&r.result==='success'){location.assign('/subscribe/thank-you'+(/confirm|almost finished/i.test(r.msg||'')?'?confirm=1':''));return;}
var m=String((r&&r.msg)||'').replace(/<[^>]*>/g,' ').replace(/^\\s*\\d+\\s*-\\s*/,'').replace(/\\s+/g,' ').trim();
note.textContent=m||'The sign-up did not go through. Please try again, or write to newsletter@kwontified.com.';note.hidden=false;busy=false;b.disabled=false;};
s.src=f.action.replace('/subscribe/post?','/subscribe/post-json?')+'&'+q.join('&')+'&c='+cb;s.onerror=plain;t=setTimeout(plain,10000);d.head.appendChild(s);});})();</script>`;
  // the form replaces the third paragraph and the two buttons
  one(/<p style="[^"]*">Every issue comes from newsletter@kwontified\.com[\s\S]*?<\/p><div style="margin-top: 40px;[^"]*">[\s\S]*?<\/div>/g, () => form, "the paragraph and buttons the form replaces");
  if (count(h, 'name="EMAIL"') !== 1 || count(h, 'name="FNAME"') !== 1 || count(h, 'name="LNAME"') !== 1 || count(h, MC_BOT) !== 1) fail("sign-up page: the Mailchimp fields are not all there");
  // unlike the confirmation page it is built from, this page is for search results and the sitemap
  h = h.replace(/<meta name="robots" content="noindex">\n?/, "");
  if (/<meta name="robots" content="noindex"/.test(h)) fail("sign-up page: still noindex");
  addPage("/subscribe", h, "ThankYou.html layout (site-content, Mailchimp sign-up)");

  // every footer form opens that page with the address filled in
  let forms = 0, hooks = 0;
  for (const f of Object.keys(P)) {
    if (f === "subscribe.html") continue;
    P[f] = P[f].replace(/<form data-kq-form="newsletter" method="post" action="\/api\/subscribe"/g, () => { forms++; return '<form data-kq-form="newsletter" method="get" action="/subscribe"'; });
    // the two spam-brake fields belonged to /api/subscribe; they would only add noise to the address
    P[f] = P[f].replace(/<div aria-hidden="true" style="position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden"><label for="kq-nl-hp">Leave this field empty<\/label><input id="kq-nl-hp"[^>]*><\/div><input type="hidden" name="t" value="">/g, "");
    P[f] = P[f].replace(/var b=f\.querySelector\('button\[type="submit"\],button:not\(\[type\]\)'\);if\(b\)b\.disabled=true;\s*var old=f\.parentNode\.querySelector\('\[data-kq-nl-error\]'\);if\(old\)old\.remove\(\);\s*fetch\('\/api\/subscribe'[\s\S]*?note\(f,s===429\?MSG\.wait:MSG\.failed\);\}\);/, () => { hooks++; return "var em=f.querySelector('input[type=\"email\"]');location.assign('/subscribe?email='+encodeURIComponent(em?em.value:''));"; });
  }
  if (forms < 90 || hooks < 90) fail(`footer sign-up forms pointed at /subscribe on ${forms} pages, script on ${hooks}`);
}

// ---- 3. press releases ------------------------------------------------------------------
const MOVED = {};
for (const [oldSlug, slug, oldTitle, title, oldLead, lead] of [
  ["kwontifieds-elaine-kwon-jordan-taylor-corey-brown-and-priyanka-shah", "kwontified-to-attend-amazon-ads-unboxed-2026-in-san-francisco",
    "Kwontified’s Elaine Kwon, Jordan Taylor, Corey Brown and Priyanka Shah to attend Amazon Ads unBoxed 2026 in San Francisco", "Kwontified to attend Amazon Ads unBoxed 2026 in San Francisco",
    "managing partners Elaine Kwon and Jordan Taylor, Vice President of Growth Corey Brown and Vice President of Commercial and Retail Media Priyanka Shah will attend", "managing partners Elaine Kwon and Jordan Taylor will attend"],
  ["kwontifieds-jordan-taylor-corey-brown-and-dennis-wong-to-attend", "kwontified-to-attend-amazon-accelerate-2026-in-seattle",
    "Kwontified’s Jordan Taylor, Corey Brown and Dennis Wong to attend Amazon Accelerate 2026 in Seattle", "Kwontified to attend Amazon Accelerate 2026 in Seattle",
    "managing partner Jordan Taylor, Vice President of Growth Corey Brown and Senior Account Manager Dennis Wong will attend", "managing partner Jordan Taylor will attend"],
]) {
  const from = `perspectives--press-releases--${oldSlug}.html`, to = `perspectives--press-releases--${slug}.html`;
  const a = `/perspectives/press-releases/${oldSlug}`, b = `/perspectives/press-releases/${slug}`;
  if (!P[from]) fail(`${from} not found`);
  if (!P[from].includes(oldLead)) fail(`${from}: opening sentence not found`);
  P[to] = P[from].replace(/Kwontified’s [^<…]*…/g, title.slice(0, 40).replace(/\s\S*$/, "") + "…"); delete P[from];
  MOVED[a] = b;
  for (const f of Object.keys(P)) P[f] = P[f].split(oldTitle).join(title).split(oldLead).join(lead).split(a).join(b);
}
// the two renamed releases kept only their title as a description; give them a full one
for (const [f, d] of Object.entries({
  "perspectives--press-releases--kwontified-to-attend-amazon-accelerate-2026-in-seattle.html": "Kwontified’s Jordan Taylor will attend Amazon Accelerate 2026 in Seattle, September 22–24, watching AI shopping agents, holiday readiness and creator demand.",
  "perspectives--press-releases--kwontified-to-attend-amazon-ads-unboxed-2026-in-san-francisco.html": "Elaine Kwon and Jordan Taylor of Kwontified will attend Amazon Ads unBoxed 2026 in San Francisco from September 28, watching ads in AI shopping and video."
})) {
  let k = 0;
  P[f] = P[f].replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, (_, a) => { k++; return a + d; });
  if (!k) fail(`${f}: no description to replace`);
}
// the press materials block held placeholder links only; it comes back with the press kit
{
  let n = 0;
  for (const f of Object.keys(P)) P[f] = P[f].replace(/<div[^>]*><p[^>]*>Press materials<\/p><p[^>]*>[\s\S]*?<\/p><\/div>/g, () => { n++; return ""; });
  if (n < 2) fail(`expected a press materials block on every press release, found ${n}`);
}
for (const [f, h] of Object.entries(P)) if (/Corey Brown|Priyanka|Dennis Wong|\[Logo files\]/.test(h)) fail(`${f}: a removed name or press kit link is still on the page`);

// ---- 4. one agile omni-channel strategy --------------------------------------------------
const COPY = {
  "index.html": [
    ["One team owns the plan and the work.", "One team, one agile omni-channel strategy."],
    ["We run all of it as one plan, reviewed against one P&amp;L.", "We build a specific strategy for each channel and marketplace, then connect them in one agile omni-channel strategy, reviewed against one P&amp;L."],
    ["One plan, with sales, margin, advertising and inventory targets you approve.", "One agile omni-channel strategy, with sales, margin, advertising and inventory targets you approve for each channel."],
    ["business reviews against that plan.", "business reviews against that strategy."],
    ["Every channel you sell in, under one plan.", "Every channel you sell in, in one agile omni-channel strategy."],
    ["We manage every marketplace as one business. Spend moves between channels on measured return, catalog work is done once and adapted, and reporting shows the whole P&amp;L in one view.", "Each channel and marketplace gets its own strategy, built for how its shoppers search and buy. Those strategies connect in one agile omni-channel strategy that also accounts for your stores and your brand website. Budgets move between channels only with your approval, and reporting shows the whole P&amp;L in one view."],
    ["Six capabilities under one plan: retail media and advertising, creative, marketplace operations, analytics and forecasting, agentic commerce, and revenue recovery on Amazon. You approve one set of sales, margin, advertising and inventory targets.", "Six capabilities within one agile omni-channel strategy: retail media and advertising, creative, marketplace operations, analytics and forecasting, agentic commerce, and revenue recovery on Amazon. You approve the sales, margin, advertising and inventory targets for each channel."],
    ["Here one named team owns the plan and the work, so budget moves between channels on measured return and catalog work is done once and adapted for each platform.", "Here one named team builds a strategy for each channel and connects them, so advertising, creative and inventory decisions on one channel account for the others, and catalog work is done once and adapted for each platform. Budgets move between channels only with your approval."],
    ["business reviews against the plan you approved.", "business reviews against the strategy you approved."],
  ],
  "channels.html": [
    ["One budget, allocated by marginal return.", "Channel strategies, connected in one agile omni-channel strategy."],
    ["Because one team sees every channel, we put the next advertising dollar where it earns most, do catalog and content work once and adapt it per platform, and report total performance across every channel.", "Because one team sees every channel, each channel’s strategy accounts for the others. We do catalog and content work once and adapt it per platform, show you where the next advertising dollar would earn most, and report total performance across every channel. Budgets move between channels only with your approval."],
    [">One plan</text>", ">One strategy</text>"],
    ["By marginal return. Because one team sees every channel, we put the next advertising dollar where it earns most each month and report total performance across every channel, not channel by channel.", "With your approval. Each channel has its own budget inside one agile omni-channel strategy. Because one team sees every channel, we show you each month where the next advertising dollar would earn most and recommend any change. No budget moves between channels or marketplaces until you approve it."],
  ],
  "about.html": [
    ["to a single plan to close that gap.", "to one agile omni-channel strategy to close that gap."],
    ["to one plan for sales, margin, advertising and inventory that you approve.", "to one agile omni-channel strategy for sales, margin, advertising and inventory that you approve."],
  ],
  "capabilities.html": [["All six share one plan, one data set and one account lead,", "All six work inside one agile omni-channel strategy, with one data set and one account lead,"]],
  "channels--amazon.html": [["One team owns the plan, the daily work and the results,", "One team owns the Amazon strategy, the daily work and the results,"]],
  "channels--instagram-shop.html": [["We run posts, Stories, Reels, creators and Meta advertising to one plan.", "We run posts, Stories, Reels, creators and Meta advertising to one strategy."]],
  "channels--international.html": [["Each market is run day to day, with consolidated reporting and budgets that move between markets on measured return.", "Each market is run day to day to its own strategy, with consolidated reporting. Budgets move between markets only with your approval."],
    ["Budgets move between markets on measured return, as they do between channels.", "Budgets move between markets only with your approval, as they do between channels."],
    ["with consolidated reporting and budgets that move between markets on measured return.", "with consolidated reporting. Budgets move between markets only with your approval."],
  ],
  "capabilities--retail-media.html": [
    ["reported on one page, so budget can move between them.", "reported on one page, so you can see where a budget change would pay and approve it before anything moves."],
    ["and budget moves between channels on measured return.", "and we recommend budget changes between channels on measured return, for your approval."],
    ["and move money between channels when the next dollar earns more elsewhere.", "and recommend moving money between channels when the next dollar earns more elsewhere. Nothing moves between channels without your approval."],
    ["then move money to whichever channel returns more on the next dollar.", "then recommend moving money to whichever channel returns more on the next dollar. You approve any move between channels."],
  ],
  "channels--tiktok-shop.html": [
    ["the creator program and the ads as one plan.", "the creator program and the ads as one strategy."],
    ["content and ads run as one plan.", "content and ads run as one strategy."],
  ],
  "channels--walmart.html": [
    ["and budgets move to what returns most.", "so budget can go to the ad type that returns most. We recommend the change for your approval, or make it ourselves if you prefer us to manage budget flexibly."],
    ["Walmart is reported beside your other channels, so budget and stock move to where they earn the most.", "Walmart has its own strategy and is reported beside your other channels, so you can see where budget and stock would earn the most and approve any move."],
  ],
  "why-kwontified.html": [
    ["What does one plan cover?", "What does the omni-channel strategy cover?"],
    ["Sales, margin, advertising and inventory targets that you approve, across every marketplace you sell in. Retail media, creative, marketplace operations, analytics and forecasting, agentic commerce and revenue recovery all work to that plan.", "A strategy for each channel and marketplace, with sales, margin, advertising and inventory targets that you approve, connected across your marketplaces, your stores and your brand website. Retail media, creative, marketplace operations, analytics and forecasting, agentic commerce and revenue recovery all work to that strategy."],
  ],
};
for (const [f, pairs] of Object.entries(COPY)) for (const [from, to] of pairs) swap(f, from, to);

// the explainer: two FAQ entries (page and structured data) and a section on Why Kwontified
const FAQ = [
  ["What is an agile omni-channel strategy?", "It is one strategy that connects every place your customers shop: marketplaces and other e-commerce channels, brick-and-mortar stores and your brand website. Each channel and marketplace has its own strategy, built for how its shoppers search and buy, and each one is planned with the others in view. We review it against live sales, inventory and advertising data every week and adjust it as conditions change."],
  ["How is that different from a multi-channel strategy?", "A traditional multi-channel strategy runs each channel on its own budget and calendar, usually set once a year. An agile omni-channel strategy plans the channels together and keeps adjusting, so pricing, promotions, inventory and advertising on one channel support the others instead of competing with them. Budgets still belong to each channel: we recommend changes, and nothing moves between channels or marketplaces without your approval."],
];
function addFaq(f, after, FAQ) {
  const item = P[f].match(new RegExp(`<details[^>]*><summary[^>]*>${reEsc(after)}</summary><p[^>]*>[\\s\\S]*?</p></details>`)) || fail(`${f}: FAQ entry "${after}" not found`);
  const make = ([q, a]) => item[0].replace(/(<summary[^>]*>)[\s\S]*?(<\/summary>)/, (_, x, y) => x + q + y).replace(/(<\/summary><p[^>]*>)[\s\S]*?(<\/p><\/details>)/, (_, x, y) => x + a + y);
  P[f] = P[f].replace(item[0], () => item[0] + FAQ.map(make).join(""));
  const q = new RegExp(`\\{"@type": "Question", "name": "${reEsc(ld(after))}", "acceptedAnswer": \\{"@type": "Answer", "text": "(?:[^"\\\\]|\\\\.)*"\\}\\}`);
  const hit = P[f].match(q) || fail(`${f}: structured data for "${after}" not found`);
  P[f] = P[f].replace(hit[0], () => hit[0] + FAQ.map(([x, y]) => `, {"@type": "Question", "name": ${ld(JSON.stringify(x))}, "acceptedAnswer": {"@type": "Answer", "text": ${ld(JSON.stringify(y))}}}`).join(""));
}
const AD_TYPES = [["Can you move budget between ad types without asking us?", "That is your choice. If you set strict budgets by ad type, we recommend a reallocation when we see an opportunity and wait for your approval. If you prefer a more flexible approach, we move budget between ad types as circumstances change, guided by your advertising and sales objectives. Either way, budgets move between channels or marketplaces only with your approval."]];
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
for (const [f, after, FAQ] of [["capabilities--retail-media.html", "How do you decide how much to spend on each channel?", AD_TYPES]]) addFaq(f, after, FAQ);
for (const [f, after] of [["index.html", "How is this different from hiring separate agencies?"], ["channels.html", "How do you split budget across channels?"], ["why-kwontified.html", "What does the omni-channel strategy cover?"]]) addFaq(f, after, FAQ);
{
  const F = "why-kwontified.html";
  const a = P[F].indexOf('<section aria-labelledby="approach-title"'), b = P[F].indexOf("</section>", a) + 10;
  if (a < 0) fail("Why Kwontified: section to model the explainer on not found");
  let s = P[F].slice(a, b);
  const one = (re, fn) => { let k = 0; s = s.replace(re, (...x) => { k++; return fn(...x); }); if (k !== 1) fail(`explainer: ${k} of ${re}`); };
  s = s.split("approach-title").join("omni-title");
  one(/(<h2 id="omni-title"[^>]*>)[^<]*/g, (_, x) => x + "One agile omni-channel strategy");
  one(/(<img[^>]*?src=")[^"]*(" alt=")[^"]*/g, (_, x, y) => x + "/assets/931ce73e9a6c.jpg" + y + "A laptop showing sales by channel, with a tablet and a phone each showing the same shampoo in a different store and the bottle standing beside them");
  one(/(<p[^>]*>)We find the cause before we choose the fix\.[\s\S]*?(<\/p>)/g, (_, x, y) => x + "A traditional multi-channel plan sets each channel’s budget and calendar once a year and runs each one on its own, so a promotion on one channel can undercut a price on another, or advertising can outrun the stock behind it. We work differently. Each channel and marketplace gets a strategy built for how its shoppers search and buy, and each of those strategies is part of one omni-channel strategy that also covers your stores and your brand website. It is agile because we review it against live sales, inventory and advertising data every week and adjust it when a channel changes. It stays yours: no budget moves between channels or marketplaces without your approval. Within a channel we work the way you prefer. If you set budgets by ad type, we recommend reallocations for your approval, and if you prefer a flexible approach, we move budget between ad types as conditions and your objectives require." + y);
  one(/(<p[^>]*>)A clear diagnosis, a recommendation with the numbers behind it[^<]*(<\/p>)/g, (_, x, y) => x + "A strategy for each channel, one view of how they work together, and a recommendation you approve before any budget moves." + y);
  P[F] = P[F].slice(0, b) + s + P[F].slice(b);
}

// ---- 5. the "One strategy" hub on /channels, redrawn larger --------------------------------
// The centre label ("One strategy", "one P&L") had half a pixel to spare inside its circle at
// 1440 px (refinement 18, 2026-11-28). Redrawn on a larger canvas (720 x 585, was 640 x 520): centre
// circle r 84 (was 64), label 22 (was 23), channel names 17 (was 15, so they draw at the same size
// as before), the ten nodes on a wider orbit (204, was 178) so nothing touches. The drawing shows
// at 520 px wide, where the label has about 16 px to spare inside the circle.
// Same channels, icons, order and words; site-charts.mjs reads this drawing for its phone layout.
{
  const F = "channels.html";
  const a = P[F].indexOf('<svg font-family="inherit" role="img" aria-label="Diagram: one plan at the center');
  if (a < 0) fail(`${F}: the hub diagram is not there`);
  let depth = 0, b = -1;
  for (const m of P[F].slice(a).matchAll(/<svg\b|<\/svg>/g)) { depth += m[0] === "<svg" ? 1 : -1; if (!depth) { b = a + m.index + 6; break; } }
  const svg = P[F].slice(a, b);
  const open = svg.slice(0, svg.indexOf(">") + 1);
  if (!open.includes('viewBox="0 0 640 520"') || !open.includes("aspect-ratio: 16 / 13")) fail(`${F}: the hub diagram's frame changed`);
  const nodes = [...svg.matchAll(/<svg x="[^"]*" y="[^"]*" width="28" height="28" (viewBox="0 0 24 24"[^>]*)>([\s\S]*?)<\/svg><text\b[^>]*>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1], icon: m[2], name: m[3] }));
  const want = ["Amazon", "Walmart", "Target Plus", "Temu", "International", "Zalando", "Mercado Libre", "TikTok Shop", "Instagram Shop", "Amazon brand programs"];
  if (nodes.map((n) => n.name).join("|") !== want.join("|")) fail(`${F}: the hub's channels changed: ${nodes.map((n) => n.name).join(", ")}`);
  if (!svg.endsWith('<text x="320" y="262" text-anchor="middle" font-size="23" fill="#F8F6F1">One strategy</text><text x="320" y="286" text-anchor="middle" font-size="15" fill="#C9D4DF">one P&amp;L</text></svg>')) fail(`${F}: the hub's centre changed`);
  const W = 720, H = 585, cx = 360, cy = 296, R = 204, RC = 84, f = (v) => v.toFixed(1);
  let out = open.replace('viewBox="0 0 640 520"', `viewBox="0 0 ${W} ${H}"`) +
    `<rect width="${W}" height="${H}" fill="#102A4C"></rect><circle cx="${cx}" cy="${cy}" r="140" fill="none" stroke="#244676" stroke-width="1" stroke-dasharray="2 7"></circle><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#244676" stroke-width="1"></circle>`;
  nodes.forEach((n, k) => {
    const t = ((-108 + 36 * k) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), x = cx + R * c, y = cy + R * s;
    out += `<line x1="${f(cx + (RC + 6) * c)}" y1="${f(cy + (RC + 6) * s)}" x2="${f(cx + (R - 33) * c)}" y2="${f(cy + (R - 33) * s)}" stroke="#DCBF85" stroke-width="1" opacity="0.55"></line>` +
      `<circle cx="${f(x)}" cy="${f(y)}" r="31" fill="#0A1C36" stroke="#7F9BB5" stroke-width="1.25"></circle>` +
      `<svg x="${f(x - 14)}" y="${f(y - 14)}" width="28" height="28" ${n.attrs}>${n.icon}</svg><text x="${f(x)}" y="${f(y + 52)}" text-anchor="middle" font-size="17" fill="#F8F6F1">${n.name}</text>`;
  });
  out += `<circle cx="${cx}" cy="${cy}" r="${RC}" fill="#0A1C36" stroke="#DCBF85" stroke-width="2"></circle><text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" fill="#F8F6F1">One strategy</text><text x="${cx}" y="${cy + 24}" text-anchor="middle" font-size="15" fill="#C9D4DF">one P&amp;L</text></svg>`;
  P[F] = P[F].slice(0, a) + out + P[F].slice(b);
}

// ---- write --------------------------------------------------------------------------------
for (const f of fs.readdirSync(KQ)) if (f.endsWith(".html") && !P[f]) fs.rmSync(path.join(KQ, f));
for (const [f, h] of Object.entries(P)) fs.writeFileSync(path.join(KQ, f), h);
const routesFile = path.join(ROOT, "site-routes.json");
let routes = JSON.parse(fs.readFileSync(routesFile, "utf8")).map((r) => (MOVED[r.route] ? { ...r, route: MOVED[r.route], file: "/_kq/" + MOVED[r.route].slice(1).replace(/\//g, "--") + ".html" } : r));
routes = routes.filter((r) => !newRoutes.some((n) => n.route === r.route)).concat(newRoutes).sort((a, b) => a.route.localeCompare(b.route));
fs.writeFileSync(routesFile, JSON.stringify(routes, null, 2) + "\n");
const known = new Set(routes.map((r) => r.route));
const bad = [];
for (const r of routes) for (const m of fs.readFileSync(path.join(ROOT, "public", r.file), "utf8").matchAll(/href=\\?"(\/[a-z0-9\-/]*)(#[^"\\]*)?\\?"/g))
  if (!m[1].startsWith("/assets/") && !m[1].startsWith("/api/") && m[1] !== "/403" && !known.has(m[1])) bad.push(`${r.route}: link to unknown route ${m[1]}`);
if (bad.length) fail([...new Set(bad)].slice(0, 20).join("\n"));
console.log(`site-content: ${newRoutes.length} new pages, ${Object.keys(MOVED).length} press releases renamed, ${Object.values(COPY).flat().length} copy changes, ${routes.length} routes`);
