# Site refinements (23 items) implementation plan

> For the builder: use kwontified-superpowers (references/executing-plans.md). Steps use checkboxes.

**Goal:** Ship the 23 approved refinements to the branch build, with every one proven by a script check
and a desktop and phone render.

**Architecture:** The site is a static export built by `scripts/build-all.mjs`. It runs a chain of
string-patch steps over `site-src/pages/*.html`, writes `public/_kq/*.html`, then runs gates (i18n, SEO,
llms, CSP). Each change goes in the step that already owns its section. One new step,
`scripts/site-rhythm.mjs`, sets section backgrounds and gates repeats. One new check,
`scripts/check-refine.mjs`, proves the 23 items on the built output.

**Stack:** Node 22 ESM build scripts, Next.js 16 static export, Playwright (installed) for renders, sharp
for images, Higgsfield MCP for the office images.

**Design doc:** `docs/kwontified/specs/2026-11-28-site-refinements-design.md`

**Execution mode:** Subagent-driven (recommended). Three builders in parallel worktrees (WS-A, WS-B,
WS-C) with a reviewer per task. Claude does the images, the merge, the rhythm step, the translations and
the verification.

## Global constraints

- Branch `site-fixes-archive`. No PR, no merge to main, no Vercel deploy.
- Colours:
  - Navy `#102A4C`, Mist `#E1E9F1`, Ivory `#F8F6F1`.
  - Porcelain `#FDFCFA` for cards and form fields only.
  - New Linen `#EDE6D9` for section backgrounds.
  - Text greys: Cool Gray 10 `#626366`, Silver `#D3D9DF` (dividers), Antique Gold `#775812`.
- Hero type: 56 / 22 / 18 px. Supporting line height 28.8 px (1.6).
- Article text column `max-width: 880px`. Figures, charts and tables up to `1312px`.
- New quotes, verbatim, with their attributions:
  > "Thanks so much for the great work and for pushing our thinking on AMZ and in sun care overall. I
  > definitely see opportunity."

  Fritz Willis, Head of Sales GTM Diligence. Burt's Bees / Clorox.

  > "I have not met people like Elaine and Jordan or Kwontified… They were the very rare people who
  > when I met them felt like a peer, felt like a colleague, felt like my business was their
  > business."

  David Kang. Former Senior Vice President of Digital Commerce & Marketing Solutions, LG. Former Vice
  President of Global Ecommerce, Mobile Communications Business, Samsung. Both roles are shown.
- Quote order on Home and Why Kwontified: Kang (LG), Willis (Burt's Bees / Clorox), Vinciguerra
  (Vilebrequin), Raggiri (Dr. Brandt Skincare). Layout: a 2 × 2 grid at ≥ 900px, one column below.
- Founding fact: "Founded in Seattle in 2016". Headquarters stays Atlanta, with offices in New York and
  Seattle. JSON-LD Organization `foundingLocation: {"@type":"Place","name":"Seattle, Washington"}`.
- Elaine:
  - Use "worked on the Amazon Fashion team" or "Vendor Manager in Amazon's watches and jewelry
    category".
  - Never "head", "headed" or "led" Amazon Fashion or its luxury business.
  - Keep the 150+ luxury brands line (Jordan, 2026-11-28), with team wording, for example "managed the
    P&L across 150+ luxury brands on the Amazon Fashion team".
- About leadership summaries name no school or degree. The full bios keep education.
- Office images:
  - GPT Image 2.6 on the Kwontified Team workspace, 4:3. Cap 30 credits.
  - No "AI-generated" label or alt text. Provenance goes in HANDOVER.md only.
  - Prompts describe light, palette and composition and name no photographer. No people, no logos.
- Every changed English sentence gets es, fr, ko and zh strings in `site-i18n/<lang>/`. Walmart and
  Atlanta stay in Latin script in ko and zh.
- Changed public copy goes through kwontified-voice-pass before translation.
- Build commands:
  - In the main checkout: `node scripts/build-all.mjs && npx next build`.
  - In worktrees: `npx next build --webpack`.
  - Never rebuild the main checkout while renders or scoring run against `localhost:3100`.

## Live systems touched

- **Higgsfield, Task 9:** 3 cities × 2 drafts at 1 credit, then 3 finals at 2 credits. 12 credits
  planned, 30 cap. Quotes `quote:WpcJbb811t6xyUME9SZOeA` (draft) and `quote:lFcz5HokSXl5SL6Onwcg3Q`
  (final). Approved by Jordan, 2026-11-28.
- **GitHub, Task 12:** push to `site-fixes-archive` only.

## Review focus

1. **Translated routes keep stale English or old layout.** `check-refine` runs on all 1,094 routes, and
   the i18n gate must pass → Task 11.
2. **Phone layouts break** on the new grids: capability matrix, comparison table, four quotes, value
   cards, office images. Every changed section gets a 390 px render with no horizontal scroll → Task 12.
3. **A later build step puts a removed section back.** `site-logos` and `site-fixes` insert LOGOS and
   quotes after the owning step. `check-refine` reads final output only → Task 1.
4. **The rhythm step miscolours special sections:** navy sections, image heroes, the sticky on-page nav,
   sections with an inner coloured wrapper. Fixture checks on About, Why, an article, a job page and
   Retail Media → Task 10.
5. **CSP hashes and the contact form.** New inline styles or scripts must be re-hashed by
   `site-bundle`, with no CSP-report entries on changed pages. The contact form must still submit to the
   mock email server after the layout change → Task 8 and Task 12.

## File map

| File | Responsibility | Task |
|---|---|---|
| `scripts/check-refine.mjs` (new) | 23 assertions over `public/_kq/**/*.html`; exit 1 with a list | 1 |
| `scripts/site-home.mjs`, `scripts/site-logos.mjs` | Home results, Featured in band, three-quote section; LOGOS only on Home | 2 |
| `scripts/site-about.mjs` (About block) | Hero, Who we are, What we do, Our story, leadership summaries, press, offices, Seattle; drop clients, quotes, logos | 3 |
| `scripts/site-about.mjs` (Why block), `site-src/pages/WhyKwontified.html` | Five sections, four quotes, Elaine claims | 4 |
| `site-src/pages/Careers.html`, `scripts/site-about.mjs` (values) | Who we hire 2 × 2; values 4 × 2 with meanings | 5 |
| `scripts/site-capchan.mjs`, `site-src/pages/Capabilities.html` | Matrix redesign, Where we run it, What we do cards, no LOGOS on capability or channel pages | 6 |
| `scripts/site-channel-content.mjs`, `scripts/site-content.mjs` | Choosing between channels cards, One strategy SVG | 7 |
| `site-src/pages/Post.html`, `scripts/site-archive.mjs`, `site-src/pages/Author.html`, `site-src/pages/Leadership.html`, `scripts/site-llms.mjs` | Article width and byline, author card, full-portrait thumbnails, Elaine claims | 8 |
| `scripts/site-contact.mjs` | Remove Recent results, align the form | 8 |
| `public/assets/office-{atlanta,new-york,seattle}-{800,1440}.webp` (new), `HANDOVER.md` | Office images and provenance | 9 |
| `scripts/site-rhythm.mjs` (new), `scripts/build-all.mjs` | Background assignment and gate, placed before `site-i18n` | 10 |
| `site-i18n/{es,fr,ko,zh}/**` | Translations of changed strings | 11 |

---

### Task 1: The failing check

**Files:** Create `scripts/check-refine.mjs`

**Interfaces:**
- Consumes: the built pages in `public/_kq/`, and `site-routes.json` for route → file.
- Produces: `node scripts/check-refine.mjs [--only R1,R5]`. Prints `PASS Rn` or `FAIL Rn: <file>: <why>`
  for each assertion. Exits 1 on any failure.

- [ ] **Step 1: Write the assertions**
  - R1: the Home `#results` section contains no `<blockquote>` and no "What clients say".
  - R2: Home has a `#press` section whose heading is "Featured in" and which contains no quote. It
    holds 15 logos.
  - R3: Home has `#clients-say` after `#press`, with 4 `<blockquote>` in the Global-constraints
    order.
  - R21: both Home and `/why-kwontified` contain the Willis and Kang quotes verbatim (curly quotes
    and ellipsis normalised) and the lines "Fritz Willis" and "David Kang".
  - R22: "What clients say" appears only on `/` and `/why-kwontified`, in every language prefix.
  - R5: "Selected clients" appears only on `/`.
  - R4: the `/capabilities` matrix has group headers and 6 rows × 10 columns. Marks are SVG checks;
    blanks carry the dash class.
  - R10: no `kq-cc-where` on any route. Each of the six capability pages has `#where-we-run-it` with
    channel links matching the matrix row.
  - R11: on `/channels`, `#choosing` has 5 cards, each with an `<img>` and a date.
  - R18 (rendered from `BASE_URL`, default `localhost:3100`): at 1440 and 390 px, the visible "One
    strategy" label has ≥ 12px spare inside its filled circle. This covers the SVG version and the HTML
    `.kq-hubn-c` version. Baseline: 0.5px spare at 1440.
  - R12: `/why-kwontified` has `#compare` as its own section with an H2, a `.kq-steps` list of 3 in
    `#how`, a two-column contrast in `#omni-channel`, and 3 columns in `#your-data`.
  - R13: "Founded in Atlanta" or "Founded, in Atlanta" appears on no route. `/about` contains
    "Seattle" in the 2016 tile. Organization JSON-LD `foundingLocation.name` contains "Seattle".
  - R23:
    - `/head of luxury|headed the luxury|luxury division|luxury goods P&L|luxury goods business/i`
      appears on no route, nor in `public/llms.txt`.
    - The About `#leadership` summaries contain none of Cornell, Notre Dame, Pennsylvania, BA, JD,
      MIT.
  - R15: `/about#press` has 6 cards, each with an outlet logo `<img>` or `<svg>`, followed by a logo
    band.
  - R16: `/about#offices` has 3 `<img src*="office-">`, with no "AI" in their alt text.
  - R9: the Careers "Who we hire" grid has 4 items. `#values` has 8 cards, each with a `<p>`.
  - R7: no `<aside>` inside article pages. The article body `max-width` is 880px. The header byline has
    the author `<img>`.
  - R6: author thumbnails on `/perspectives` and the holiday article use the full 4:5 portrait
    (`leadership-<name>-400.webp` or larger), not a `-square` file. Their width and height attributes
    are 4:5.
  - R8: `/contact` has no "Recent results" and no `.kq-ct-res`.
  - R14/R19: imported from Task 10's gate.
  - R17: `/about#who`, `/about#story` and `/capabilities` "What we do" text differs from the
    2026-11-28 snapshot, saved as `docs/kwontified/plans/refine-snapshot.json`.
  - R20: the About hero has exactly one lead `<p>` at 22px and one supporting `<p>`, with
    `line-height: 1.6`. Its text no longer contains "from Atlanta, Georgia".
- [ ] **Step 2: Run it; expect failure** — `node scripts/check-refine.mjs` → expected: `FAIL` on every R
  except R14/R19, which are still pending.
- [ ] **Step 3: Commit** — `git add scripts/check-refine.mjs docs/kwontified/plans/refine-snapshot.json && git commit -m "test(refine): failing checks for the 23 refinements"`

### Task 2: Home (WS-A)

**Files:** Modify `scripts/site-home.mjs`, `scripts/site-logos.mjs`

**Interfaces:**
- Consumes: R1, R2, R3, R5, R21, R22 from Task 1.
- Produces:
  - Home sections `#results`, `#press`, `#clients-say`.
  - Exported `QUOTES` array `[{text, name, title, org}]` in `scripts/site-logos.mjs`, for reuse in
    Task 4.

- [ ] **Step 1: Run the failing checks** — `node scripts/check-refine.mjs --only R1,R2,R3,R5,R21,R22` → expected: 6 FAIL.
- [ ] **Step 2: Implement:**
  - Drop the quote from `#results`.
  - `#press` becomes a full-width Mist band with a 5-column logo grid (3 on phones) and "See all
    press".
  - `#clients-say` is a new Ivory section: H2 "What clients say" and four quotes in a 2 × 2 grid
    (one column under 900px), in the order and wording of the Global constraints.
  - LOGOS ("Selected clients") is injected only on Home.
- [ ] **Step 3: Build in the worktree and run the checks** — `node scripts/build-all.mjs && node scripts/check-refine.mjs --only R1,R2,R3,R21` → expected: 4 PASS. R5 and R22 pass after Tasks 3, 4 and 6.
- [ ] **Step 4: Commit** — `git commit -m "feat(home): Featured in band, four client quotes, results without quote"`

### Task 3: About (WS-A)

**Files:** Modify `scripts/site-about.mjs` (About block, lines about 102–180 and 270–320 CSS)

**Interfaces:**
- Consumes: `QUOTES` is not used. R5, R13, R15, R16, R17, R20, R22, R23 (About parts).
- Produces:
  - About section order: hero, onpage nav, `#who`, `#story`, `#leadership`, `#values`, `#results`,
    `#credentials`, `#press`, `#offices`, `#questions`, closing.
  - `#clients` and `#clients-say` are removed.
  - The office `<img>` points at `/assets/office-<city>-1440.webp` with `srcset` 800/1440. Task 9
    supplies the files.

- [ ] **Step 1: Run the failing checks** — `--only R13,R15,R16,R17,R20,R23` → expected: FAIL.
- [ ] **Step 2: Copy**
  - Draft the new hero, Who we are, What we do lines, Our story and the two leadership summaries. Use
    only facts in the design's Decisions section.
  - Run kwontified-voice-pass.
  - Save the drafts to `docs/kwontified/plans/refine-copy.md` for Jordan's review in Task 12.
- [ ] **Step 3: Implement**
  - Replace the copy.
  - Seattle in the tile, dates and story. Remove "Founded, in Atlanta".
  - The 2016 date reads "Founded in Seattle".
  - Leadership summaries carry no education and no "head" claim.
  - Press: a 3 × 2 grid of article cards with outlet logo SVG/IMG (reuse the logo assets from
    `site-logos.mjs`), date and headline. Then a full-width logo band.
  - Offices: image cards with the new image paths and alt text that describes the scene. Example:
    "Seattle's skyline through a sunlit window, a cup and notebook on the ledge". Never "photo of our
    office".
  - Remove `#clients` and `#clients-say` from the About assembly, and from the onpage nav.
  - Hero supporting line height 1.6.
- [ ] **Step 4: Build and run the checks** → expected: R13 (About), R15, R17 (About), R20 and R23
  (About) PASS. R16 passes after Task 9.
- [ ] **Step 5: Commit** — `git commit -m "feat(about): rewrite who/what/story/hero, Seattle founding, press cards, leadership summaries"`

### Task 4: Why Kwontified (WS-A)

**Files:** Modify `scripts/site-about.mjs` (Why block), `site-src/pages/WhyKwontified.html:25,450,455`

**Interfaces:**
- Consumes: `QUOTES` from Task 2. R12, R21, R22, R23.
- Produces: Why sections `#fit`, `#compare` (new, split from `#fit`), `#operators`, `#how`,
  `#omni-channel`, `#your-data`, `#clients-say` (4 quotes), `#portal`, and the rest unchanged. No
  `#clients`.

- [ ] **Step 1: Run the failing checks** — `--only R12,R21,R23` → expected: FAIL.
- [ ] **Step 2: Implement:**
  - `#fit`: 2 × 2 fit cards, plus a 3-column category tile grid (2 on phones).
  - `#compare`: its own section with an H2 "Compared with the alternatives". The table gets a navy
    Kwontified column with check markers. Under 760px each row becomes a card.
  - `#how`: `.kq-steps` with 3 steps from the existing sentences, plus a figure callout "$781K
    recovered · shortage rate cut 72%" linking to `/work/shortage-claims`.
  - `#omni-channel`: a two-column contrast from paragraphs 1–2, plus three principle cards from
    paragraphs 3–4, plus "What you see".
  - `#your-data`: 3 columns plus a figure callout "Sales +22% · TACoS −3.7 pts" linking to
    `/work/sales-up-22-while-tacos-fell-3-7-points`.
  - `#clients-say` renders `QUOTES`. Remove `#clients`.
  - Replace "ran Amazon Fashion's luxury goods P&L across 150+ brands" and "including Amazon Fashion's
    luxury goods business". Use team-level wording, for example "Our leaders worked on the Amazon
    Fashion team and led digital marketing teams serving 11,000+ clients", in the body and the meta
    description.
- [ ] **Step 3: Build and run the checks** → expected: R12, R21 and R23 (Why) PASS.
- [ ] **Step 4: Commit** — `git commit -m "feat(why): restructure five sections, four quotes, correct Amazon Fashion wording"`

### Task 5: Careers (WS-A)

**Files:** Modify `site-src/pages/Careers.html:448`, `scripts/site-about.mjs` (values block)

**Interfaces:**
- Consumes: R9. The value meanings come from the `Our values` section in `site-about.mjs`.
- Produces: `.kq-hire` (4 cards, 2 × 2) and `#values .kq-vcards` (8 cards: value + one-line meaning).

- [ ] **Step 1: Run the failing check** — `--only R9` → expected: FAIL.
- [ ] **Step 2: Implement the two grids.** 2 columns at ≥ 760px for hiring; 4 / 2 / 1 columns at 1100 /
  640 / below for values. Cards are Porcelain on the section background.
- [ ] **Step 3: Build and run the check** → expected: R9 PASS.
- [ ] **Step 4: Commit** — `git commit -m "feat(careers): who we hire grid, value cards with meanings"`

### Task 6: Capabilities (WS-B)

**Files:** Modify `scripts/site-capchan.mjs`, `site-src/pages/Capabilities.html`

**Interfaces:**
- Consumes: R4, R5, R10, R17 (Capabilities).
- Produces:
  - `#by-channel` matrix markup: `table.kq-mx`, with `thead` group row and channel row, `th[scope=row]`
    capability links, and `td` holding `svg.kq-mx-y` or `span.kq-mx-n`.
  - `#where-we-run-it` on the six capability pages.
  - LOGOS removed from Capabilities, the capability pages, Channels and Amazon.

- [ ] **Step 1: Run the failing checks** — `--only R4,R10` → expected: FAIL.
- [ ] **Step 2: Implement the matrix:**
  - Groups: Amazon (Amazon, Brand programs), Marketplaces (Walmart, Target Plus, Temu), International
    (International, Zalando, Mercado Libre), Social commerce (TikTok Shop, Instagram Shop).
  - Row and column hover highlight; a sticky first column.
  - Under 760px, one card per capability listing channel chips.
  - The data is the existing matrix, unchanged.
- [ ] **Step 3: Implement "Where we run it":**
  - Delete the `kq-cc-where` nav.
  - Insert a section after each page's main services section with a lead line ("Run on N channels")
    and a 4-column grouped link list built from the same matrix row.
- [ ] **Step 4: Copy for the "What we do" cards.** Tighten each description around its outcome; the
  figures and case links stay. Voice pass. Add the text to `refine-copy.md`.
- [ ] **Step 5: Build and run the checks** → expected: R4, R10 and R17 (Capabilities) PASS. R5 passes
  once Tasks 3 and 4 merge.
- [ ] **Step 6: Commit** — `git commit -m "feat(capabilities): matrix redesign, where-we-run-it section, what-we-do copy"`

### Task 7: Channels (WS-B)

**Files:** Modify `scripts/site-channel-content.mjs:503-512`, `scripts/site-content.mjs` (the
`channels.html` SVG)

**Interfaces:**
- Consumes: R11, R18. Article image paths come from `site-src/archive/Post.json` (`img` field) for the
  five picked items.
- Produces: `/channels #choosing` (5 cards), and a redrawn SVG in the navy strategy section.

- [ ] **Step 1: Run the failing checks** — `--only R11,R18` → expected: FAIL.
- [ ] **Step 2: Implement:**
  - `#choosing` becomes its own section after "Where we operate": H2, lead, 5 cards (image 16:10,
    date, title, channel-pair label derived from the title), 3 + 2 at desktop, a scroller under
    760px.
  - SVG: centre circle `r=72` (today's is smaller), with "One strategy" at 20px and "one P&L" at 13px
    inside it. Nodes sit on an orbit sized so nothing overlaps; viewBox enlarged to match.
- [ ] **Step 3: Build and run the checks** → expected: R11 PASS. R18's geometry passes; the render
  check is in Task 12.
- [ ] **Step 4: Commit** — `git commit -m "feat(channels): choosing-between-channels cards, larger one-strategy hub"`

### Task 8: Articles, authors and contact (WS-C)

**Files:**
- Modify `site-src/pages/Post.html:443`, `scripts/site-archive.mjs`,
  `site-src/pages/Author.html:7,11,24,434`, `site-src/pages/Leadership.html:451`,
  `scripts/site-llms.mjs`, `scripts/site-contact.mjs:127`

**Interfaces:**
- Consumes: R6, R7, R8, R23 (Leadership, Author, llms).
- Produces:
  - Article header byline `[data-art="byline"]` holding the author image (4:5, 48 × 60), name and role.
  - An end-of-article author card.
  - Thumbnail markup `<img src="/assets/leadership-<name>-400.webp" width="48" height="60">`.

- [ ] **Step 1: Run the failing checks** — `--only R6,R7,R8,R23` → expected: FAIL.
- [ ] **Step 2: Thumbnails show the full portrait.**
  - Every author thumbnail (Perspectives byline and featured card, article header byline, author
    card) uses `leadership-<name>-400.webp`, with `srcset` 400/600, at 4:5. Bylines are 48 × 60.
    Author cards are 96 × 120.
  - `object-fit: cover` stays, but the frame is now 4:5, so nothing is cropped.
  - No new image files are needed; `make-portrait-squares.mjs` is dropped.
- [ ] **Step 3: Article layout.**
  - Remove the `<aside>`.
  - The article becomes `max-width:880px`, centred, with `figure, table, .kq-chart` up to `1312px`.
  - The byline in the header carries the photo.
  - The author card goes after the body, before "Keep reading".
  - Update `site-archive.mjs` wherever it fills `data-art="author"` or `authlink`.
- [ ] **Step 4: Elaine wording.**
  - Author page: summary, bio paragraph and highlight chip ("Amazon Fashion team"); experience
    "Amazon — Vendor Manager, watches and jewelry, Amazon Fashion"; meta description.
  - Leadership bio.
  - `site-llms.mjs` source text.
  - Keep the 150+ luxury brands line, reworded to "managed the P&L across 150+ luxury brands on the
    Amazon Fashion team".
- [ ] **Step 5: Contact.** Delete `.kq-ct-res`. At ≥ 1024px, set the form card's `margin-top` so its
  top equals the H1 cap top. Compute it from the crumb, rule and H1 offsets in CSS; no script.
- [ ] **Step 6: Build and run the checks** → expected: R6, R7, R8 and R23 (non-About/Why) PASS. The
  contact form submits to the mock email server (`node scratchpad/contact/c1.js`-style Playwright
  submit → thank-you page).
- [ ] **Step 7: Commit** — `git commit -m "feat(articles,authors,contact): wider articles, full-portrait author thumbnails, Amazon Fashion wording, contact alignment"`

### Task 9: Office images (Claude)

**Files:** Create `public/assets/office-{atlanta,new-york,seattle}-{800,1440}.webp` · Modify
`HANDOVER.md`

**Interfaces:**
- Consumes: R16, and Task 3's image paths.
- Produces: 6 webp files and a HANDOVER provenance entry (model, prompts, job IDs, credits charged).

- [ ] **Step 1: Run the failing check** — `--only R16` → expected: FAIL (files missing).
- [ ] **Step 2: Drafts.** `generate_image_batch` with 3 items (one per city), `gpt_image_2_6`, medium,
  1K, 4:3, count 2.
  - Prompt pattern: "[City] skyline seen through a tall window from a quiet, sunlit room; on the
    ledge a ceramic cup and a closed notebook; soft directional late-morning light with long window
    shadows; warm neutral palette of ivory, sand and pale blue sky; calm, minimal, high-end editorial
    still life; no people, no text, no logos".
  - City cues: Seattle with the Space Needle and Elliott Bay haze; New York with Lower Manhattan
    towers; Atlanta with the Midtown skyline and tree canopy.
  - `jobs_wait`, then review against the skill's reject list.
- [ ] **Step 3: Finals.** The best draft per city goes to high, 2K, 4:3, using the draft as an
  `image_references` input. Review again: no warped buildings, no text, no people. At most two rounds
  inside the 30-credit cap.
- [ ] **Step 4: Process.** Download, then `sharp` to webp q82 at 1440 and 800 wide. Check
  `transactions` for the credits actually charged.
- [ ] **Step 5: Run the check** — `--only R16` → expected: PASS after Task 3 merges.
- [ ] **Step 6: Commit** — `git commit -m "feat(about): office images for Atlanta, New York and Seattle"`

### Task 10: Colour rhythm step and gate (Claude, after merging WS-A/B/C)

**Files:** Create `scripts/site-rhythm.mjs` · Modify `scripts/build-all.mjs` (insert before
`site-i18n.mjs`)

**Interfaces:**
- Consumes: the built `public/_kq/*.html` after page steps.
- Produces:
  - Rewritten section backgrounds.
  - `node scripts/site-rhythm.mjs --check`, which exits 1 listing `route: sectionA | sectionB
    (colour)` for any repeat or any section background of `#FDFCFA`. This is R14/R19 in Task 1.

- [ ] **Step 1: Write the failing check** (`--check` mode only). Run it on the current output → expected:
  `FAIL` with about 1,076 repeats and about 1,051 Porcelain section backgrounds (the 2026-11-28
  audit).
- [ ] **Step 2: Implement the assignment.**
  - For each page's top-level sections, classify each as fixed or light:
    - Fixed: Navy background, image hero, elements with `data-ground="fixed"`.
    - Light: anything else.
  - Walk them in order. A light section keeps its colour unless it equals the previous section's;
    then it takes the next of Ivory → Mist → Linen that differs from both neighbours.
  - Porcelain section backgrounds become Linen when the neighbours allow, else Ivory or Mist.
  - Set the colour on the section element and any full-bleed inner wrapper.
- [ ] **Step 3: Fixtures.** Assert the resulting sequence for `/about`, `/why-kwontified`,
  `/perspectives/holiday-season-starts-october`, `/about/careers/advertising-analyst` and
  `/capabilities/retail-media`: no repeats, navy positions unchanged.
- [ ] **Step 4: Build and run** — `node scripts/build-all.mjs && node scripts/site-rhythm.mjs --check`
  → expected: `PASS 1094 routes, 0 repeats, 0 porcelain section backgrounds`.
- [ ] **Step 5: Commit** — `git commit -m "feat(rhythm): alternate section backgrounds, Linen ground, gate repeats"`

### Task 11: Translations (Claude)

**Files:** Modify `site-i18n/{es,fr,ko,zh}/_site.json` and `site-i18n/<lang>/pages/{index,about,why-kwontified,capabilities,channels,about--careers,contact,about--leadership,...}.json`

**Interfaces:**
- Consumes: the English strings that changed (from the i18n step's missing-string report).
- Produces: the i18n gate passes, with protected terms intact.

- [ ] **Step 1: Run the gate; expect failure** — `node scripts/build-all.mjs` → expected: the i18n step
  lists the missing strings per language.
- [ ] **Step 2: Translate each missing string** into es, fr, ko and zh. Walmart and Atlanta stay in
  Latin script in ko and zh. The Willis and Kang quotes are translated, with names and companies untranslated.
- [ ] **Step 3: Run the gate and the checks** — `node scripts/build-all.mjs && node scripts/check-refine.mjs` → expected: all i18n gates pass and `check-refine` passes all 23 R on every language.
- [ ] **Step 4: Commit** — `git commit -m "i18n: es/fr/ko/zh for the refinements"`

### Task 12: Verify, review and push (Claude)

**Files:** none new. Screenshots go to the scratchpad.

**Interfaces:**
- Consumes: everything above.
- Produces: an evidence pack (check output, render sheets, scores) and a pushed branch.

- [ ] **Step 1: Write the failing check.** Run the evidence script `scratchpad/r21/evidence.js` (renders plus alignment and padding measurements) on the pre-merge build → expected: FAIL on contact alignment and hub padding. Then do the full build: `node scripts/build-all.mjs && npx next build` → expected: exit 0, all gates pass.
- [ ] **Step 2: Checks** — `node scripts/check-refine.mjs && node scripts/site-rhythm.mjs --check` →
  expected: `23 PASS` and `PASS 1094 routes`.
- [ ] **Step 3: Renders**
  - Desktop 1440 and iPhone 13 screenshots of every changed section, with no horizontal scroll at 390
    px.
  - Contact: form top within 4px of the H1 cap top.
  - One strategy label inside its circle with 12px or more padding.
  - CSP report endpoint empty after visiting the changed pages.
- [ ] **Step 4: Re-score.** Run the QA council method on Home, Capabilities, Channels, one capability
  page, Why Kwontified, About, Careers, Contact and one article → expected: every page ≥ 85, overall
  ≥ 95.
- [ ] **Step 5: Review with Jordan.** Before-and-after sheets plus `refine-copy.md`. Apply the edits he
  asks for and re-run Steps 1–3.
- [ ] **Step 6: Push** — `git push -u origin site-fixes-archive` → expected: the branch updated. No PR,
  no Vercel.
