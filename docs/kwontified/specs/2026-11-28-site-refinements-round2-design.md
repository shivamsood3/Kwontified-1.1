# Site refinements, round 2 (8 items) design

**Date:** 2026-11-28 · **Author:** Claude with Jordan · **Size:** Project · **Status:** Draft, awaiting approval
Builds on `2026-11-28-site-refinements-design.md` (round 1, merged at 3a31747).

## Revision (Jordan, 2026-11-28, after the simple version was built)
Item 6 now asks for a **more complex** version than the simple two screens, with **less text than the Client
Portal Mockups**, on the website example (Jordan's choice), with three screens: **Sales | Advertising |
Operations**. Operations covers inventory and orders (Jordan's choice): weeks of cover and stock at risk
by product, inbound shipments, order fulfilment status. Each screen 250-600 words (simple version 136;
Mockups' comparable screens about 1,100, inventory plus orders about 1,550). Each screen: a period
control, 4-5 headline numbers, a main chart, a second visual (split by channel or type), a table of 6-8
rows with status pills or filters, and one recommendation with an owner and a decide-by date. Data comes
from the existing sample (restored from git where the simple version removed it); totals and ratios
reconcile.

## Decisions already made by Jordan
- **Haze #D6E0EA** replaces the beige Linen #EDE6D9 everywhere (chosen 2026-11-28 from Steel Mist, Haze
  and Harbor).
- Client quotes come off Home and stay on Why Kwontified only.
- The office images become pure cityscapes like the Website 1.2 mockup's, with one consistent time of
  day and light.

## Design

1. **Haze replaces Linen.**
   - `site-rhythm.mjs` swaps Linen for Haze as its third light ground. Every hard-coded `#EDE6D9`
     becomes `#D6E0EA`: leadership, credentials, the logo band, Where we run it, Choosing between
     channels and the Capabilities matrix section.
   - Haze is only 1.09:1 from Mist, so Haze never sits next to Mist. That's the same rule Linen had, now
     enforced against Mist.
   - On Haze, secondary grey text (#626366, 4.49:1, just under AA) darkens to #4E5A66 (5.27:1).
   - Navy text on Haze is 10.8:1.
2. **Phone logo grids** (Home Selected clients and Featured in, About logo band).
   - On phones each logo draws smaller (about 70% of today's size, capped by height), with wider gaps:
     at least 24px between rows and 20px between columns.
   - Three columns for client logos, two for press wordmarks, as today.
   - Check: at 390px no two logos are closer than 16px, and no logo fills more than 70% of its cell.
3. **"Questions …" sections look the same everywhere**, as on Retail Media.
   - The section is Mist and each question is a Porcelain card, with the same width, padding and gap.
   - This fixes Capabilities (Mist cards on Mist) and Home, Channels, Contact, Perspectives and Why
     Kwontified (Porcelain cards on Ivory, 1.05:1).
   - The rhythm step treats these sections as fixed Mist and recolours their neighbours instead.
4. **Choosing between channels imagery.** Five new images, one per card, made on Higgsfield:
   - The site's Alice Gao still-life look: soft directional window light, the same warm neutral palette
     as the heroes, people-free.
   - Where a phone, tablet or laptop appears, its screen shows representative e-commerce information
     (a sales chart, product tiles, an ads dashboard), never a blank screen, never a real logo.
   - Each image says something about its comparison, for example two parcels with different packaging
     for "Amazon Europe vs Zalando", or a phone and laptop showing shop listings for "Instagram Shop vs
     TikTok Shop".
   - 16:10. They're used only on these cards; the articles keep their own heroes.
5. **Office cityscapes.** Three pure skylines that follow the 1.2 compositions:
   - Atlanta above the tree canopy.
   - Midtown Manhattan across the East River.
   - Seattle with the Space Needle and Mount Rainier.
   - All shot at the same golden hour: low warm sun from the left, clear sky with light haze, the same
     colour grade.
   - 4:3 for the office cards. The 1.2 images serve as composition references.
   - They replace the current window-ledge images under the same file names; nothing is labelled on the
     site.
6. **Client portal example: simpler, and Sales and Advertising.** The two screens become **Sales** and
   **Advertising**, replacing Overview and the team operations view. Each screen has:
   - four headline numbers (with sparklines kept small),
   - one chart,
   - one short table (at most 5 rows and 5 columns),
   - one line of notes.
   Both screens use larger type and less text on screen (target: under half of today's words per
   screen). The "Illustrative example" label, the sample brand and the CSV export stay. The switch
   reads "Sales | Advertising". Phone layout stacks.
7. **Quotes off Home.** "What clients say" is removed from Home and stays on Why Kwontified with all four
   quotes. The checks change to allow Why Kwontified only.
8. **Padding and spacing**, through a new `site-spacing.mjs` step that sets one scale site-wide:
   - **Standard sections:** `clamp(64px, 9vw, 128px)` top and bottom on desktop, 56px on phones.
   - **Compact bands** (logo bands, sibling navigation, Where we run it): `clamp(48px, 5vw, 80px)`.
   - **Side gutters:** `clamp(20px, 4.4vw, 64px)`. Home moves from 80px to 64px.
   - **Fixes:** legal pages' 132px top padding on phones; the 89px sections on About and Why; the
     72–115px sections on Home.
   - **Unchanged:** heroes, the navy closing band and the contact hero.
   - **Check:** an audit script (`scripts/check-spacing.mjs`) measures every template at 1440 and 390.
     It fails on any section outside its scale by more than 4px, and any gutter other than 64 or 20.

## Approaches
- **Picked (my call):** CSS-level steps (`site-spacing.mjs`, the rhythm step) for items 1, 3 and 8. They
  apply site-wide and are gated, instead of editing about 15 owning scripts. That's the same pattern the
  rhythm step proved: consistent by construction, and one place to change later.
- **Alternative:** edit each owning step's inline padding. Cleaner source, but about 15 files and easy to
  miss one.

## Build
- **Checks first:** R24–R31 are added to `check-refine.mjs`, plus `check-spacing.mjs`.
- **Builders, in two parallel worktrees:**
  - **WS-D:** the portal (item 6).
  - **WS-E:** items 2, 3, 7, 8 (spacing, Questions sections, phone logos, quotes off Home).
- **Claude:**
  - Haze (item 1) and the rhythm rule for Questions sections.
  - The Higgsfield images (items 4 and 5) and wiring them in.
  - Merge, translations, full build, checks, renders, the mockup update, then the round-5 QA re-score.
- **Higgsfield:**
  - Drafts at medium 1K, 1 credit each: 2 per image for the 8 images, 16 credits.
  - Finals at high 2K, 2 credits each: 16 credits.
  - About 32 credits planned. **Cap 50**, Kwontified Team workspace.
- **Live systems:** Higgsfield (the spend above) and a push to the branch only. No Vercel.
