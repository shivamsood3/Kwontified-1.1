# Hero images at 4K, without coffee cups, with the current portal screens: design

**Date:** 2026-11-29 · **Author:** Claude with Jordan · **Size:** Project · **Status:** Approved by Jordan 2026-11-29 (85 credits, spike first; mapping as proposed; Home untouched; Careers keeps its training screen)

## Intent

Jordan: the hero images "look less sharp than I was expecting". Upscale them to 4K, remove any cups of
coffee, and make the dashboards on laptop and monitor screens look like the Kwontified portal screens
(Sales, Advertising, Operations) on the Why Kwontified page. Article heroes are out of scope.

## What the reconnaissance found (2026-11-29, no spend)

- The 25 full-width heroes (`img.kq-hero-img`) are 2000 x 848 at source (Perspectives 2000 x 1115) and are
  drawn at 100vw. A retina laptop needs about 2880 px and a large retina display 3840 px, so the browser
  stretches them 1.4 to 1.9 times. That is the softness. The image step also stops its WebP ladder at 1600
  plus the original.
- Heroes that sit in a half-width column (25 case studies, 5 job pages, 2 profiles, sign-in, thank-you)
  are 1440 to 1536 px for slots under 720 px: already sharp at 2x. Home's hero is a 1080p video with a
  matching still.
- **Coffee cups, 7 confirmed, 1 to confirm at full size:** About, Leadership (two cups), Capabilities,
  Analytics and Forecasting, Retail Media, Instagram Shop, Perspectives; Careers has what looks like a mug
  beside the monitor. Every cup has steam and a cast shadow.
- **Screens:** About (laptop, seen at an angle), Capabilities (monitor), Analytics and Forecasting
  (monitor) and Retail Media (monitor) show an *older* Kwontified dashboard mock ("Weekly performance",
  "Sales forecast", "Advertising"), not the current portal example. On Retail Media the laptop lid covers
  the monitor's lower right corner. Careers' monitor shows a training page, not a dashboard: left alone.
- **Higgsfield:** the upscaler (`upscale_image`, 4K) costs 2 credits an image and takes no prompt. GPT
  Image 2.6 edits by re-rendering the whole frame from a reference (no mask input); 2 credits at high/2K,
  3.25 at high/4K. No inpainting model with a mask is on the catalogue.

## Goals

- 25 full-width heroes at 3840 px wide, visibly sharper at 1440@2x and 2560@2x, with nothing else changed.
- No coffee cup, steam or cup shadow in any hero.
- The four dashboard screens show the real Sales, Advertising or Operations screen from the portal
  example, correctly oriented, sized to the lit screen area and lit like the photograph.
- Phones and ordinary screens download no more than they do now.

## Non-goals

- Article heroes, case-study, job, profile and sign-in pictures; the Home hero video and its still.
- Changing any composition, colour or object other than the cups and the four screens.
- The glass of water (Agentic Commerce) and the tumbler (TikTok Shop).

## Anti-goals

- An upscale that redraws small text: parcel labels, clipboards, the six result cards on /work, the
  framed pieces on the gallery hero. Sharper but wrong is a failure.
- A cup removal that also shifts, recolours or re-renders the rest of the picture.
- A screen that looks pasted on: wrong perspective, spilling over the bezel, covering the laptop lid on
  Retail Media, or glowing brighter than the room.
- A dashboard redrawn by the image model, with invented numbers or garbled labels.
- Heavier pages on phones, or a slower first paint.

## Constraints

- Environment: this cloud session; Higgsfield (Kwontified Team workspace, never changed); the site's
  build pipeline; Vercel project `kwontified-website-1.3` (production from `main`).
- Kwontified rules: generated media is never presented as real client work; device screens show
  illustrative sample data only; images are not labelled AI-generated on the site (Jordan's decision);
  provenance goes in HANDOVER.md; alt text describes what is in the picture.
- Live systems: Higgsfield spend (needs a cap from Jordan); push to GitHub; Vercel production deploy
  (needs an explicit go after Jordan has seen the before and after).

## Approaches

| Approach | How | Trade-off |
|---|---|---|
| A (picked) | Upscale first; remove cups by editing a **crop** and pasting back only the cup area; composite the **real** portal screens by perspective warp | Most steps, but every change is confined to a measured region and can be checked by pixel difference |
| B | One GPT Image edit per picture at 4K: "remove the cup, replace the screen, sharpen" | Fewest steps and about the same credits, but the model re-renders the whole frame: text, labels and colours drift, the dashboard is invented, and nothing can be verified except by eye |
| C | No AI: Lanczos upscale with sharpening, clone-stamp the cups by code | Free and exact, but adds no real detail (still soft at 2x) and code cannot rebuild a desk edge behind a cup convincingly |

Picked **A**: my call, Jordan to confirm. It is the only one where "nothing else changed" can be proven.

## Design

### Order of work (my call)

1. **Upscale** each of the 25 originals to 4K.
2. **Remove cups** on the upscaled picture (8 pictures).
3. **Composite screens** on the result (4 pictures).
4. **Pipeline, alt text, checks, build.**

Upscaling first means the cup fill and the screens are made at final resolution and are never run
through the upscaler, which is the step most likely to disturb fine text.

### Step 1. Upscale (Higgsfield `upscale_image`)

- Input: the tracked original in `site-src/assets/` (2000 px), uploaded as is. Parameters: `resolution:
  "4k"`, `width` and `height` of the source. No prompt exists for this tool.
- Output is normalised by script to exactly 3840 wide at the source aspect (3840 x 1628; Perspectives
  3840 x 2141), sRGB, JPEG quality 86, progressive.
- **Guard for small text (my call):** for each picture I list its text regions by hand (labels,
  clipboards, cards). If the upscaler changes a glyph there, that region is replaced with a Lanczos
  upscale of the original, feathered over 12 px. The four dashboard screens are exempt: step 3 replaces
  them.

### Step 2. Remove the cups (GPT Image 2.6, crop and paste back)

- For each cup, a script cuts a square crop from the 4K picture, sized so the cup, its steam and its
  shadow fill no more than the middle 40% (context on every side), at 2048 x 2048 or 1024 x 1024 so the
  model's 2K or 1K output maps 1:1 to the crop with no resampling.
- Request: `model gpt_image_2_6`, `aspect_ratio 1:1`, `quality high`, `resolution 2k` (or `1k`), the crop
  as `image_references`.
- Prompt (one per crop; the bracketed parts are filled from what is in that crop):

  > Edit this photograph. Remove the [ceramic coffee cup] on the [oak desk], together with the steam
  > rising from it and the shadow it casts. Where it stood, continue the [desk surface and the pink
  > plaster wall behind it] exactly as they appear around it: same wood grain direction, same light from
  > the left, same soft shadow edges, same film grain. Change nothing else. Every other object, edge,
  > colour and shadow must stay exactly where it is, pixel for pixel: [the monitor, the open notebook,
  > the pens]. Do not add any object. Do not crop, reframe, zoom or relight the picture.

- **Paste back only the cup area.** A hand-drawn mask (cup + steam + shadow, grown 24 px, feathered
  16 px) decides which pixels come from the edit; everything outside it stays the upscaled original, so
  model drift elsewhere in the crop cannot reach the picture.
- **Alignment guard:** before pasting, the script compares edit and original in a 40 px ring just outside
  the mask. If the ring differs (the model shifted the scene), it tries a sub-pixel registration; if that
  fails the edit is rejected and re-run (at most two re-runs per cup, then I stop and show Jordan).
- Leadership's two cups are one crop. Careers' object is confirmed at full size first and skipped if it
  is not a cup.

### Step 3. Put the real portal screens on the devices (no AI, no credits)

- **Source:** the three screens are captured from the built `/why-kwontified` page with Playwright at
  device scale 3, each at a viewport whose aspect equals the device's lit screen area (measured below),
  showing the app frame from the top: sidebar, title, headline numbers, main chart. The capture is the
  site's own HTML, so the type, colours and figures are exactly the portal example's.
- **Which screen where (my call):**

  | Hero | Device | Screen |
  |---|---|---|
  | Retail Media | monitor | Advertising |
  | Analytics and Forecasting | monitor | Sales (its chart carries the forecast) |
  | Capabilities | monitor | Operations |
  | About | laptop | Sales |

  Retail Media's laptop keeps its product listing.
- **Finding the screen:** on the 4K picture a script thresholds the lit panel inside the bezel, takes its
  outline and fits a four-corner quadrilateral (sub-pixel, by fitting a line to each edge). I overlay the
  quad on the picture and check it by eye before anything is pasted.
- **Orientation and size:** the capture is mapped onto the quad with a perspective (homography)
  transform, computed from the four corners. It is rendered at 2x and reduced, so edges and small type
  are anti-aliased. The capture's aspect is set from the quad's *rectified* width and height, so the
  dashboard is neither stretched nor squeezed. The laptop on About is seen from the left and above; the
  same transform handles it.
- **Things in front of the screen:** an occlusion mask keeps whatever overlaps the panel (the laptop lid
  on Retail Media). It is drawn by hand on the 4K picture and feathered 2 px.
- **Making it sit in the photograph:** the capture's white point and black point are matched to the
  original screen's (measured from the old screen's lightest and darkest areas), a 0.6 px blur matches
  the lens, the picture's own grain is added at the measured strength, and the panel edge is feathered
  1.5 px inside the bezel. Any light falling across the old screen (a sun band) is carried over as a
  low-frequency luminance map.
- "Illustrative example" stays visible on the screen where the capture includes it.

### Step 4. Site

- `site-src/assets/<hash>.jpg`: the 25 files are replaced under the same names (no markup changes).
- `scripts/site-images.mjs`: the WebP ladder gains 2400 and 3200 for images wider than 2400, and the
  original becomes the 3840 candidate. `sizes` stays `100vw`, so phones keep choosing 400 to 800.
- Alt text: every mention of a cup, mug or coffee is removed and the screen descriptions name the new
  screens (`site-src/pages/*.html`, the scripts that set hero alts).
- HANDOVER.md: provenance (jobs, prompts, credits), the mapping above and how to redo one image.
- Tooling lives in `scripts/hero-4k/` (upscale normaliser, crop and paste, quad finder, compositor, QA),
  with the masks, quads and prompts in one JSON manifest so any picture can be rebuilt.

## QA process

**Gate 0: a spike on one picture before the batch.** Retail Media is the hardest (a cup, a monitor, and
a laptop in front of the monitor). It goes through steps 1 to 3 for about 4 credits; the thresholds
below are calibrated on it; Jordan sees the before and after and approves the look before the other 24.

**Per picture, by script (written before the build, failing first):**

| # | Check | Pass |
|---|---|---|
| Q1 | Size, aspect, colour space | 3840 wide, aspect within 1 px of the source, sRGB, no alpha |
| Q2 | Fidelity of the upscale | Reduced to 2000 px and compared with the original: structural similarity at least 0.92 overall and 0.85 in every cell of an 8 x 4 grid; mean colour shift under 2 (Delta E) |
| Q3 | Sharpness actually gained | Edge energy at 4K at least 1.3 times a plain bicubic enlargement of the original |
| Q4 | Small text unchanged | Side-by-side crops of every listed text region; any changed glyph fails and the region falls back to the Lanczos original |
| Q5 | Cup removal stayed in its box | Zero pixel difference outside the mask against the upscaled picture; ring continuity under the threshold |
| Q6 | Cup is gone, nothing added | Contact sheet of every cup area, before and after, reviewed at 200% |
| Q7 | Screen fits the device | Each corner of the pasted screen within 2 px of the measured quad; zero difference outside quad and occlusion mask; rectified aspect within 1% of the capture's |
| Q8 | Screen sits in the light | White and black points within 5% of the old screen's; no clipped highlights added |
| Q9 | Screen is the real one | The capture's text matches the portal example on the page (same headline figures) |

(Thresholds in Q2, Q3, Q5 and Q8 are starting values, fixed on the spike and then not moved.)

**Independent visual review.** A reviewer subagent that has not seen the build gets the 25 before and
after pairs at full size and a brief to find artefacts: redrawn text, warped edges, halos, repeated
texture, leftover steam or shadow, screens off their bezels. It reports per picture; I fix or reject.

**Site level:**

- Full build; `check-refine` (35 checks) and the colour-rhythm check still pass.
- New check R37: every full-width hero offers a candidate of at least 3200 px and each file exists; no
  hero alt text contains cup, mug or coffee; the four screen alts name the new screens.
- Screenshots of all 25 pages at 1440@2x and 2560@2x, and at 390 on a phone, reviewed against the old.
- Page weight: the hero file chosen at 390 and at 1440@1x is no larger than today; Lighthouse mobile
  performance on Home, Retail Media and About is not more than 2 points lower.

**Sign-off.** Jordan reviews a before and after sheet of all 25. Only then: push to `main` and the
production deploy, each on an explicit go.

## Cost

| Step | Count | Credits each | Credits |
|---|---|---|---|
| Spike (Retail Media) | 1 | 4 | 4 |
| Upscale to 4K | 24 more | 2 | 48 |
| Cup edits | 7 more (8 with Careers) | 2 | 14 to 16 |
| Re-runs allowance | | | up to 17 |
| **Cap** | | | **85** |

The repository grows by about 40 to 60 MB (25 larger JPEG originals).

## Left to the builder

- Exact crop boxes, mask shapes, quad corners and thresholds (all recorded in the manifest).
- JPEG quality within 84 to 88; file layout inside `scripts/hero-4k/`.

## Open questions for Jordan

1. Approve up to 85 Higgsfield credits, with the 4-credit spike on Retail Media first?
2. Screen mapping: Advertising on Retail Media, Sales on Analytics and Forecasting, Operations on
   Capabilities, Sales on About. Any you would swap?
3. Leave the Home hero video and still as they are?
