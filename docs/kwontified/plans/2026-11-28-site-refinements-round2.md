# Site refinements round 2 implementation plan

> For the builder: use kwontified-superpowers (references/executing-plans.md). Steps use checkboxes.

**Goal:** Ship the eight round-2 items to the branch build, each proven by a check and a desktop and
phone render.

**Architecture:** Same pipeline as round 1 (`scripts/build-all.mjs` string-patch steps over `public/_kq`).
Site-wide visual rules live in post steps:
- `site-rhythm.mjs` handles grounds.
- `site-spacing.mjs` (new) sets the spacing scale, the Questions sections and the phone logo grids.

Content changes stay in the owning steps.

**Stack:** Node 22 ESM, Next.js 16 static export, Playwright, sharp, Higgsfield MCP.

**Design doc:** `docs/kwontified/specs/2026-11-28-site-refinements-round2-design.md`

**Execution mode:** Subagent-driven (approved for round 1 and kept): WS-D (portal) and WS-E (spacing,
Questions sections, phone logos, quotes off Home) in parallel worktrees, each reviewed; Claude does
Haze, the images, the merge and verification.

## Global constraints

- **Colours:**
  - Haze `#D6E0EA` replaces Linen `#EDE6D9` everywhere.
  - Haze never neighbours Mist `#E1E9F1`.
  - On Haze, grey text `#626366` becomes `#4E5A66`.
  - Porcelain `#FDFCFA` is for cards only.
- **Questions sections:** Mist ground, Porcelain cards, the same layout as `/capabilities/retail-media`.
- **Spacing:**
  - Standard sections `clamp(64px, 9vw, 128px)`, compact bands `clamp(48px, 5vw, 80px)`, gutters
    `clamp(20px, 4.4vw, 64px)`.
  - Roles are set with `data-space="standard|compact|none"`.
- **Phone logos (≤ 760px):** at least 16px between logos, no logo wider than 70% of its cell; 3 columns
  for client logos, 2 for press wordmarks.
- **Portal:** two screens, **Sales** and **Advertising**, each under 700 words.
  - Keep "Illustrative example", the sample brand and the CSV export.
  - Keep the illustrative data consistent with the current example's numbers.
- **Quotes:** Why Kwontified only (four, verbatim, order Kang, Willis, Vinciguerra, Raggiri).
- **Images:**
  - Choosing cards: `site-src/assets/choose-<slug>.jpg`, 16:10. Offices: same file names, 4:3.
  - Atlanta becomes the 1.2 skyline (`site-src/assets/1d65378e675d.jpg`, cropped 4:3); New York and
    Seattle are generated to match it.
  - No AI label on the site; provenance goes in HANDOVER.md.
- **Higgsfield:** Kwontified Team workspace, cap 50 credits (approved 2026-11-28).
- **Git:** branch `site-fixes-archive` only. No PR, no Vercel.

## Live systems touched

- Higgsfield, Task 4: up to 50 credits, approved by Jordan on 2026-11-28.
- GitHub push to the branch, Task 5.

## Review focus

1. **The spacing step overrides inline padding on sections that need their own.** Heroes, article
   bodies, the portal and the matrix scroller must keep theirs (`data-space="none"`) → `check-spacing`
   plus renders, Task 2.
2. **Translated previews and archive hubs** must get the same spacing and grounds as English → the
   rhythm gate and `check-spacing` run over all templates, Task 5.
3. **Haze next to Mist after the Questions sections become fixed Mist.** The rhythm assignment must still
   find a ground for every neighbour → `site-rhythm --check`, Task 1.
4. **Portal interactivity.** Tabs, sorting and CSV export still work with keyboard, and the screens fit
   at 320px → Task 3 renders.
5. **Phone logo grids** at 320 and 360 as well as 390 → R25, Task 2.

## File map

| File | Responsibility | Task |
|---|---|---|
| `scripts/site-rhythm.mjs`, round-1 sources with `#EDE6D9` | Haze ground and rules; Questions sections fixed Mist | 1 |
| `scripts/site-spacing.mjs` (new), `scripts/build-all.mjs` | Spacing scale, Questions section look, phone logo grids | 2 |
| `scripts/site-home.mjs` | Quotes off Home | 2 |
| `scripts/portal-example.mjs` | Sales and Advertising screens | 3 |
| `site-src/assets/choose-*.jpg`, `office-*.jpg`, `scripts/site-channel-content.mjs`, `scripts/site-about.mjs` (office alt), `HANDOVER.md` | Images and their wiring | 4 |
| `site-i18n/**` | Any changed shared strings | 5 |

---

### Task 1: Haze (Claude)

**Files:** Modify `scripts/site-rhythm.mjs` and every source file containing `#EDE6D9` · Test `scripts/check-refine.mjs` (R24, R14/R19)

**Interfaces:**
- Consumes: none.
- Produces: `HEX.haze = "#D6E0EA"`; `clash(a, b)` true for haze/mist; sections whose H2 starts with
  "Questions" become `fixed: true, g: "mist"`.

- [ ] **Step 1: Write the failing check.** R24 exists. `node scripts/check-refine.mjs --only R24` → expected: FAIL (Linen still used).
- [ ] **Step 2: Implement.** Swap Linen for Haze in the rhythm palette, the clash rule and every hard-coded use. Add a CSS rule under Haze grounds mapping `#626366` text to `#4E5A66`. Treat Questions sections as fixed Mist.
- [ ] **Step 3: Build and run.** `node scripts/build-all.mjs && node scripts/check-refine.mjs --only R24,R14,R19` → expected: 3 passed.
- [ ] **Step 4: Commit.** `git commit -m "feat(rhythm): Haze replaces Linen; Questions sections fixed Mist"`

### Task 2: Spacing, Questions sections, phone logos, quotes off Home (WS-E)

**Files:** Create `scripts/site-spacing.mjs` · Modify `scripts/build-all.mjs` (after `site-effects.mjs`, before `site-rhythm.mjs`), `scripts/site-home.mjs`, `scripts/site-logos.mjs` (phone logo rules only) · Test `scripts/check-spacing.mjs`, `check-refine.mjs` (R3, R22, R25, R26, R31)

**Interfaces:**
- Consumes: built `public/_kq/*.html`.
- Produces: a `data-space` attribute on every top-level section; one `<style data-kq-spacing>` block per
  page (bundled by `site-bundle`).

- [ ] **Step 1: Write the failing check.** Run `node scripts/check-refine.mjs --only R3,R22,R25,R26,R31` → expected: 5 FAIL (the checks exist).
- [ ] **Step 2: Remove "What clients say" from Home** in `site-home.mjs`. The `QUOTES` export stays for Why Kwontified.
- [ ] **Step 3: Write `site-spacing.mjs`.**
  - Assign `data-space` roles: compact for logo bands, sibling navigation and Where we run it; none for
    heroes, closing bands, article headers and bodies, the contact hero and the Work carousel; standard
    otherwise.
  - Emit CSS that sets padding by role with `!important` over inline padding, at desktop and at
    ≤ 760px.
  - Style every Questions section's cards as Porcelain on Mist, with the Retail Media layout.
  - Set the phone logo grid rules.
- [ ] **Step 4: Build and run.** `node scripts/build-all.mjs && npx next build --webpack`, serve on 3205, then `BASE_URL=http://localhost:3205 node scripts/check-refine.mjs --only R3,R22,R25,R26,R31` → expected: 5 passed.
- [ ] **Step 5: Commit.** `git commit -m "feat(spacing): one spacing scale, consistent Questions sections, phone logo grids, quotes off Home"`

### Task 3: Portal Sales and Advertising (WS-D)

**Files:** Modify `scripts/portal-example.mjs` · Test `check-refine.mjs` (R29)

**Interfaces:**
- Consumes: the existing portal data constants in `portal-example.mjs`.
- Produces: two `section.kq-pt-sheet` screens with `h3` "Sales" and "Advertising"; the switch "Sales |
  Advertising".

- [ ] **Step 1: Write the failing check.** `node scripts/check-refine.mjs --only R29` → expected: FAIL (Overview and Operations, 1,400 and 3,065 words).
- [ ] **Step 2: Implement both screens.**
  - Each has four headline numbers, one chart, one table (≤ 5 rows × 5 columns) and one notes line.
  - The type scale is larger than today.
  - Remove the Overview and Operations screens and their unused data.
  - Keep the sidebar and top bar, simplified.
- [ ] **Step 3: Build and run.** `node scripts/build-all.mjs && node scripts/check-refine.mjs --only R29` → expected: 1 passed.
  - Render 1440, 390 and 320; nothing scrolls sideways outside the table scroller.
  - Keyboard: the switch and the CSV export.
- [ ] **Step 4: Commit.** `git commit -m "feat(portal): simpler Sales and Advertising screens"`

### Task 4: Images (Claude)

**Files:** Create `site-src/assets/choose-*.jpg` (5) · Replace `site-src/assets/office-{atlanta,new-york,seattle}.jpg` · Modify `scripts/site-channel-content.mjs` (card image source), `scripts/site-about.mjs` (office alt text), `HANDOVER.md` · Test `check-refine.mjs` (R27, R28)

**Interfaces:**
- Consumes: the five Choosing slugs from `site-channel-content.mjs`.
- Produces: the image files at the paths in Global constraints.

- [ ] **Step 1: Write the failing check.** `node scripts/check-refine.mjs --only R27,R28` → expected: FAIL.
- [ ] **Step 2: Generate.**
  - Drafts (medium 1K) for 5 Choosing images and for New York and Seattle, using Atlanta 1.2 as the style
    reference.
  - Review, then render finals at high 2K.
  - Check spend with `balance`, cap 50.
- [ ] **Step 3: Wire them in.** Crop Atlanta 1.2 to 4:3, save all files, point the cards at `choose-*.jpg`, rewrite the office alt text and record provenance.
- [ ] **Step 4: Build and run.** `node scripts/build-all.mjs && node scripts/check-refine.mjs --only R27,R28` → expected: 2 passed.
- [ ] **Step 5: Commit.** `git commit -m "feat(images): Choosing cards and office skylines"`

### Task 5: Merge, verify, mockup, QA (Claude)

**Files:** none new

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces: the pushed branch, the updated 1.3 mockup and round-5 scores.

- [ ] **Step 1: Write the failing check.** Run `node scripts/check-refine.mjs` on the unmerged branch → expected: FAIL on the round-2 checks.
- [ ] **Step 2: Merge WS-D and WS-E,** then `node scripts/build-all.mjs && npx next build --webpack` and restart :3100 → expected: exit 0.
- [ ] **Step 3: Run every check.** `node scripts/check-refine.mjs && node scripts/site-rhythm.mjs --check && node scripts/check-spacing.mjs` → expected: all pass.
- [ ] **Step 4: Renders.** Recapture the mockup with the generator and republish to the same link; run the round-5 QA council.
- [ ] **Step 5: Push.** `git push -u origin site-fixes-archive` → expected: the branch updated.
