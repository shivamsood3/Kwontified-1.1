# Hero images at 4K implementation plan

> For the builder: use kwontified-superpowers (references/executing-plans.md). Steps use checkboxes.

**Goal:** Ship the 25 full-width heroes at 3840 px with no coffee cups and the current portal screens on
four devices, each change proven by a scripted check.

**Architecture:** A small Python toolchain in `scripts/hero-4k/` driven by one manifest (`manifest.json`:
per picture, its text regions, cup crops and masks, screen quads and occlusion masks, job ids). Higgsfield
does the upscale and the cup fill; everything else is deterministic code. The site's image step gains
larger WebP sizes.

**Stack:** Python 3 (Pillow, NumPy), Playwright (captures), Node 22 build pipeline, Higgsfield MCP
(`upscale_image`, `gpt_image_2_6`).

**Design doc:** `docs/kwontified/specs/2026-11-29-hero-images-4k-design.md`

**Execution mode:** Inline (recommended: one spike, then a batch that reuses the same scripts).

## Global constraints

- Output: 3840 px wide at the source aspect (3840 x 1628; Perspectives 3840 x 2141), sRGB JPEG, quality 86.
- Scope: the 25 `img.kq-hero-img` originals in `site-src/assets/`. Home (`home-hero-still.jpg`, the video) is untouched.
- Cups: About, Leadership, Capabilities, Analytics and Forecasting, Retail Media, Instagram Shop, Perspectives; Careers only if it is a cup at full size.
- Screens: Retail Media monitor = Advertising; Analytics and Forecasting monitor = Sales; Capabilities monitor = Operations; About laptop = Sales. Careers keeps its training page. Retail Media's laptop keeps its listing.
- Cup edit request: `gpt_image_2_6`, `aspect_ratio 1:1`, `quality high`, `resolution 2k`, the crop as `image_references`; paste back only the mask.
- Higgsfield: Kwontified Team workspace; cap 85 credits (approved 2026-11-29); spike on Retail Media first, Jordan approves the look before the batch.
- Images are not labelled AI-generated on the site; provenance in HANDOVER.md.
- Git: `site-fixes-archive`, then `main` of `jhaytay/Kwontified-Website` only on Jordan's go.

## Live systems touched

- Higgsfield: Tasks 2 and 4 (dry run: `get_cost` quote and the spike sheet shown to Jordan).
- GitHub `main` and the Vercel production deploy: Task 6, on an explicit go after the before and after sheet.

## Review focus

1. The upscaler redraws small text (labels, clipboards, the /work cards, Careers' training page) → region falls back to the Lanczos original → Q4 in Task 1, used in Tasks 2 and 4.
2. The edit model shifts the scene inside a cup crop → ring check rejects it → Q5 in Task 1, used in Tasks 2 and 4.
3. A screen quad is off by a few pixels and the new screen spills onto the bezel → Q7 corner and outside-difference test → Task 3.
4. The laptop lid on Retail Media is covered by the new monitor screen → occlusion mask kept, difference outside quad-minus-mask is zero → Task 3.
5. Larger files reach phones → the candidate chosen at 390 px is no heavier than today → R37 and page-weight check in Task 5.

## File map

| File | Responsibility | Task |
|---|---|---|
| `scripts/hero-4k/qa.py` | The nine checks Q1 to Q9 on one picture or all | 1 |
| `scripts/hero-4k/manifest.json` | Per-picture regions, crops, masks, quads, job ids | 2, 4 |
| `scripts/hero-4k/pipeline.py` | normalise upscale, text fallback, cup crop and paste back | 2 |
| `scripts/hero-4k/screens.py` | capture portal screens, find quad, warp, grade, composite | 3 |
| `site-src/assets/<hash>.jpg` (25) | The new originals | 2, 4 |
| `scripts/site-images.mjs`, `scripts/check-refine.mjs` | Larger sizes; check R37 | 5 |
| `site-src/pages/*.html` and the scripts that set hero alts | Alt text | 5 |
| `HANDOVER.md` | Provenance and how to redo one picture | 6 |

---

### Task 1: QA checks

**Files:** Create `scripts/hero-4k/qa.py` · Test `scripts/hero-4k/test_qa.py`

**Interfaces:**
- Consumes: none.
- Produces: `python3 scripts/hero-4k/qa.py <name>|--all` printing PASS or FAIL per check Q1 to Q9; functions `ssim(a, b)`, `ring_diff(a, b, mask)`, `outside_diff(a, b, mask)`, `corner_error(quad, measured)`.

- [ ] **Step 1: Write the failing check.** `test_qa.py` builds synthetic pairs: an identical pair (Q2 passes), a blurred pair (Q3 fails), a pair differing outside a mask by one pixel (Q5 fails), a quad 3 px off (Q7 fails).
- [ ] **Step 2: Run it; expect failure.** `python3 scripts/hero-4k/test_qa.py` → expected: `ModuleNotFoundError: qa`.
- [ ] **Step 3: Implement `qa.py`** with NumPy (block SSIM, Laplacian energy, mask differences).
- [ ] **Step 4: Run it; expect pass.** `python3 scripts/hero-4k/test_qa.py` → expected: `4 passed`.
- [ ] **Step 5: Commit.** `git commit -m "test(hero-4k): QA checks Q1 to Q9"`

### Task 2: Spike on Retail Media (upscale and cup)

**Files:** Create `scripts/hero-4k/pipeline.py`, `scripts/hero-4k/manifest.json` · Test `scripts/hero-4k/qa.py`

**Interfaces:**
- Consumes: `qa.py` checks.
- Produces: `pipeline.py normalise <name> <upscaled.png>`, `pipeline.py crop <name> <cup>`, `pipeline.py paste <name> <cup> <edit.png>`; working files in the scratchpad; manifest entry for `5de15c755882.jpg`.

- [ ] **Step 1: Write the failing check.** `python3 scripts/hero-4k/qa.py 5de15c755882` → expected: FAIL Q1 (no 4K file yet).
- [ ] **Step 2: Upscale.** `upscale_image` (4k) on the original; `pipeline.py normalise`; run Q1 to Q4 → expected: pass, or text regions fall back.
- [ ] **Step 3: Cup.** `pipeline.py crop`, one `gpt_image_2_6` edit with the design's prompt, `pipeline.py paste` → expected: Q5 and Q6 pass.
- [ ] **Step 4: Commit.** `git commit -m "feat(hero-4k): pipeline and Retail Media spike (upscale, cup)"`

### Task 3: Screen compositor (spike continues)

**Files:** Create `scripts/hero-4k/screens.py` · Test `scripts/hero-4k/test_screens.py`

**Interfaces:**
- Consumes: the 4K picture from Task 2; `/why-kwontified` on the local server.
- Produces: `screens.py capture <sales|advertising|operations> <w> <h>`, `screens.py quad <name> <device>` (prints four corners, writes an overlay), `screens.py composite <name> <device> <capture.png>`.

- [ ] **Step 1: Write the failing check.** `test_screens.py` warps a checkerboard onto a known quad and asserts corner error under 0.5 px and straight edges; `qa.py 5de15c755882` → expected: FAIL Q7.
- [ ] **Step 2: Run it; expect failure.** `python3 scripts/hero-4k/test_screens.py` → expected: `ModuleNotFoundError: screens`.
- [ ] **Step 3: Implement** the homography (8-equation solve), 2x supersampled warp, white and black point match, blur, grain, feather and occlusion mask.
- [ ] **Step 4: Run it; expect pass.** `python3 scripts/hero-4k/test_screens.py && python3 scripts/hero-4k/qa.py 5de15c755882` → expected: all checks PASS.
- [ ] **Step 5: Show Jordan** the Retail Media before and after at full size and at 200% on the screen and the cup area. Stop until approved.
- [ ] **Step 6: Commit.** `git commit -m "feat(hero-4k): portal screen compositor"`

### Task 4: The other 24 pictures

**Files:** Modify `scripts/hero-4k/manifest.json` · Replace 25 files in `site-src/assets/` · Test `scripts/hero-4k/qa.py`

**Interfaces:**
- Consumes: Tasks 1 to 3.
- Produces: 25 finished originals and a complete manifest.

- [ ] **Step 1: Write the failing check.** `python3 scripts/hero-4k/qa.py --all` → expected: 24 FAIL Q1.
- [ ] **Step 2: Upscale** the 24 (2 credits each), normalise, text fallback.
- [ ] **Step 3: Cups** on the remaining pictures; **screens** on Analytics and Forecasting, Capabilities, About.
- [ ] **Step 4: Run it; expect pass.** `python3 scripts/hero-4k/qa.py --all` → expected: 25 pictures, every check PASS.
- [ ] **Step 5: Independent review.** A reviewer subagent gets the 25 pairs and the design's artefact brief; fix or reject what it finds; rerun Step 4.
- [ ] **Step 6: Commit.** `git commit -m "feat(images): 25 heroes at 4K, cups removed, current portal screens"`

### Task 5: Site pipeline, alt text, R37

**Files:** Modify `scripts/site-images.mjs`, `scripts/check-refine.mjs`, hero alt text in `site-src/pages/*.html` and owning scripts

**Interfaces:**
- Consumes: the 25 originals.
- Produces: WebP candidates at 2400 and 3200 plus the 3840 original for images wider than 2400; check R37.

- [ ] **Step 1: Write the failing check.** Add R37; `node scripts/check-refine.mjs --only R37` → expected: FAIL (no 3200 candidate; alts mention coffee).
- [ ] **Step 2: Implement** the ladder change and the alt text.
- [ ] **Step 3: Build and run.** `node scripts/build-all.mjs && npx next build --webpack && node scripts/check-refine.mjs && node scripts/site-rhythm.mjs --check` → expected: 36 passed, rhythm PASS.
- [ ] **Step 4: Renders and weight.** Screenshots of the 25 pages at 1440@2x, 2560@2x and 390; the hero candidate at 390 and 1440@1x no heavier than before; Lighthouse mobile on Home, Retail Media, About within 2 points.
- [ ] **Step 5: Commit.** `git commit -m "feat(images): larger hero sizes for large screens; alt text; R37"`

### Task 6: Provenance, sign-off, deploy

**Files:** Modify `HANDOVER.md`

**Interfaces:**
- Consumes: Tasks 1 to 5.
- Produces: the before and after sheet; the pushed branches; the production deploy.

- [ ] **Step 1: Write the failing check.** `grep -c "hero-4k" HANDOVER.md` → expected: 0.
- [ ] **Step 2: Write provenance** (jobs, prompts, credits, mapping, how to redo one picture) and confirm spend with `transactions`.
- [ ] **Step 3: Show Jordan** the before and after sheet of all 25. Stop until approved.
- [ ] **Step 4: Push and deploy** on Jordan's go: `git push origin site-fixes-archive`, then `main` of the new repository; confirm the Vercel build is READY and the live heroes serve the 3200 or 3840 candidates.
- [ ] **Step 5: Commit.** `git commit -m "docs: hero 4K provenance"`
