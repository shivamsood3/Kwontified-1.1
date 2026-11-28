# Site refinements (22 items) design

**Date:** 2026-11-28 · **Author:** Claude with Jordan · **Size:** Project · **Status:** Approved 2026-11-28 (answers recorded under Decisions)

## Decisions (Jordan, 2026-11-28)

- Article width: the recommended option. No sidebar, text column about 880 px, figures full width.
- Office images: approved, up to 30 credits. **Not marked AI-generated on the site** (no label, no
  "AI-generated" in alt text). Alt text describes the scene and never calls it a photograph of our
  office. The internal provenance record (model, prompt, job ID) stays in HANDOVER.md as for every
  other generated asset.
- Item 17 covers every "Who we are", "What we do" and "Our story" section: About's three sections
  and the "What we do" cards on Capabilities.
- Item 20: no other size problem reported. Fix the line height and do the rewrite.
- **Item 23 (new):** rewrite the leadership summaries on About.
  - The summaries carry no education.
  - Elaine is never described as head of Amazon Fashion, or of its luxury division. She worked on
    the Amazon Fashion team.
  - The false "head" claim is corrected everywhere it appears: About, Why Kwontified (body and
    description), Leadership, Elaine's author page (summary, bio, highlight chips, experience list,
    meta description), llms.txt and the four translations.
  - Education stays in the full bios on Leadership and the author pages; only the About summaries
    drop it.
  - The "P&L across 150+ luxury brands" claim (About story, Why Kwontified, author page) reads as
    ownership of the business. It's removed until Jordan confirms it in this form.
  - What stays: Vendor Manager in watches and jewelry, the Corporate Holiday Free-Shipping program,
    McMaster-Carr. None of these were disputed.

- **Fourth quote (Jordan, 2026-11-28):** "I have not met people like Elaine and Jordan or
  Kwontified… They were the very rare people who when I met them felt like a peer, felt like a
  colleague, felt like my business was their business." David Kang, former Senior Vice President of
  Digital Commerce & Marketing Solutions, LG. Verbatim, ellipsis included. What clients say on Home
  and Why Kwontified now holds four quotes in a 2 × 2 grid (one column on phones), in this order: Kang,
  Willis, Vinciguerra, Raggiri. Kang leads because it speaks to the whole relationship. **(my call:**
  order and grid.)

## Intent

Jordan's 21 refinements plus one added mid-review (item 22): tighten the home page's proof sections,
make dense sections on Capabilities, Channels, Why Kwontified, About and Careers easier to scan,
correct the founding city (Seattle, 2016), fix article and contact layout, give every page a clear
colour rhythm, and add original office images. The site's look stays the same: navy and gold
anchors, ivory and mist grounds, sunlit still-life photography.

## Goals

- All 22 items are live on the branch build, desktop (1440 px) and phone (390 px), checked by a
  script and by screenshots.
- No two neighbouring sections on any page share a background colour. Porcelain is used only for
  cards and form fields, not for section backgrounds.
- The build still passes every existing gate (i18n, SEO, CSP, redirects, alt text), and the four
  translations (es, fr, ko, zh) carry every changed sentence.
- Changed pages hold the last QA bar: no page below 85, site overall 95 or higher.

## Non-goals

- No new pages, no navigation changes, and no copy changes outside the named sections.
- Case-study depth stays as it is (blocked on real records).
- No Vercel deploy. That still waits for Jordan's go after review.

## Anti-goals

- A section that is "nicer" but drops or rewrites content Jordan called good (Capabilities by
  channel, Where this applies, Choosing between channels).
- Copy that states facts we can't show: no date the headquarters moved to Atlanta, no founder
  backstory beyond what the site already says.
- Colour rhythm fixed on desktop but broken on phones, or fixed by hand on some pages and not
  enforced by the build.

## Constraints

- Environment: Claude Code (cloud). Repo shivamsood3/kwontified-1.1, branch `site-fixes-archive`.
  Static Next.js export built by `scripts/build-all.mjs` (string-patch steps that fail loudly on a
  missing anchor).
- Brand: kwontified-brand, kwontified-design-taste (no gradients, glows or eyebrows; squircle
  buttons; people-free still-life imagery), Website 1.2 palette (Navy, Gold, Ivory #F8F6F1, Mist
  #E1E9F1, Porcelain #FDFCFA "cards, form fields and raised surfaces").
- Words: changed copy goes through kwontified-voice-pass and is translated into es, fr, ko and zh.
  Walmart and Atlanta stay in Latin script in ko and zh.
- Live systems: Higgsfield (Kwontified Team workspace, already selected, 13,258 credits). The
  spend needs Jordan's yes. GitHub push to the branch only. No PR, no merge, no Vercel.
- Client data: none read. The new quote is supplied by Jordan, used verbatim.

## Approaches

| Approach | How | Trade-off |
|---|---|---|
| A (picked) | Edit the build step that already generates each section (site-home, site-about, site-capchan, site-channel-content, site-contact, the article template). Add one new step, `site-rhythm.mjs`, that sets section backgrounds and fails the build on a repeat. Three parallel worktrees split by file ownership, then merge. | Clean end state; each section has one owner. Needs care at merge because site-about owns About, Why and Careers values. |
| B | One new `site-refine.mjs` step that patches the output of all earlier steps. | Fastest to write, but it patches patches: fragile, and the next editor has to read two steps to understand one section. |
| C | Hand-edit the built HTML. | Lost on the next build. Not viable. |

Picked **A** because the pipeline's rule is one owner per section, and the colour rule has to be
enforced by the build, not by hand. (My call; Jordan to confirm.)

## Design, item by item

Facts in this section were checked against the code and rendered pages on 2026-11-28.

### Home (`scripts/site-home.mjs`, `scripts/site-logos.mjs`)

1. **Results across channels and markets:** remove the "What clients say" quote (Lisa Raggiri). The
   section ends at the three result figures.
2. **Featured in:** its own full-width section, as in the Website 1.2 mockup: label, 5-column logo
   grid (15 logos, 3 rows), "See all press" link. Phone: 3 columns.
3. **What clients say:** a separate section after Featured in, with the quotes side by side.
21. **New quote:** "Thanks so much for the great work and for pushing our thinking on AMZ and in
    sun care overall. I definitely see opportunity." Attributed to Fritz Willis, Head of Sales GTM
    Diligence, Burt's Bees / Clorox, quoted verbatim, "AMZ" included. With it, and with the Kang quote added later (see Decisions), What clients say holds four quotes
    in a 2 × 2 grid. The same section appears on Why Kwontified. **(my call:** placement and order.)
22. **What clients say on Home and Why Kwontified only:** remove it from About and Work, and from
    any other page where the build finds it. A check fails if it appears anywhere else.
5. **Selected clients on Home only:** remove the logo strip from Capabilities, the six capability
    pages, Channels, Amazon, Why Kwontified and About. A check fails if it appears anywhere else.

### Capabilities and Channels (`scripts/site-capchan.mjs`, `scripts/site-channel-content.mjs`, `scripts/site-content.mjs`)

4. **Capabilities by channel (on Capabilities):** same content, better presentation.
   - The table sits on a card with a soft edge.
   - Channel columns are grouped under small group headers: Amazon (Amazon, Brand programs),
     Marketplaces (Walmart, Target Plus, Temu), International (International, Zalando, Mercado
     Libre) and Social commerce (TikTok Shop, Instagram Shop).
   - A navy check in a circle replaces the bare dot. An empty cell shows a faint dash, so no cell is
     blank.
   - Hovering a row or a column highlights it. Each capability name links to its page and each
     channel name to its channel page.
   - The first column stays fixed while the table scrolls sideways.
   - On phones: one card per capability, listing its channels as chips.
10. **Where this applies (six capability pages):** remove the chip strip under the hero.
    - Add a "Where we run it" section later on the page, after the main services section and before
      the case studies.
    - It shows the same channels grouped as a small four-column list (Amazon, Marketplaces,
      International, Social commerce), each channel linked to its page.
    - A one-line lead names how many channels the capability covers ("Run on 10 channels" for
      Creative Studio, "Run on Amazon" for Revenue Recovery). **(my call:** placement and
      grouping; the channel list is the existing one.)
11. **Choosing between channels (on Channels; the request said Capabilities, but the section is on
    Channels):** today it's a list of five article links below the channel grid.
    - It becomes its own section: heading, one-line lead, and five article cards with the
      article's image, date and title.
    - Each card gets a channel-pair label taken from the title ("Amazon Europe vs Zalando").
    - Desktop: 3 + 2 cards. Phone: a horizontal scroller.
18. **One strategy graphic (on Channels):** redraw the SVG with a larger centre circle so "One
    strategy" and "one P&L" fit with clear padding at desktop size.
    - The ten channel nodes move out to a wider orbit to make room.
    - Label sizes stay legible at 390 px.

### Why Kwontified (`scripts/site-about.mjs`, Why section)

12. Five sections are reorganised. The words stay unless noted.
    - **Who we are the right fit for:** the four fit statements become a 2 × 2 grid of short cards.
      The six categories become a compact grid of tiles. The "Not on the list?" note sits under the
      grid.
    - **Compared with the alternatives:** its own section with an H2, on a different background from
      the fit section.
      - The table keeps the highlighted Kwontified column and gains a check or dash marker in
        each Kwontified cell.
      - On phones each row becomes a card that compares the three options.
    - **How we solve problems:** a three-step row (Find the cause → Fix the problem → Fix the process
      that allowed it). Each step uses the existing sentence. The $781K kitchen-appliance example
      becomes a figure callout ("$781K recovered, shortage rate cut 72%"), and "What you see" follows
      it.
    - **One agile omni-channel strategy:** a two-column contrast, "A traditional multi-channel plan"
      versus "One agile omni-channel strategy", using the existing first two paragraphs. Under it,
      three principles: built per channel, reviewed weekly, your approval. They come from the third
      and fourth paragraphs. "What you see" closes the section.
    - **Decisions made from your data:** three columns (Your account data, Benchmarks for context,
      Forecasts as ranges), each from the existing sentences. The 22% / 3.7-point pet-supplements
      case becomes a figure callout linked to the case study.

### About (`scripts/site-about.mjs`, About section)

13. **Founded in Seattle in 2016.** Every "founded in Atlanta" becomes Seattle: the "2016" tile, the
    Our story dates list and the story text.
    - Atlanta stays the headquarters, with offices in New York and Seattle.
    - The Organization structured data gains `foundingLocation: Seattle`.
    - The press releases' boilerplate ("Founded in 2016, it is headquartered in Atlanta") is true and
      stays as it was published.
17. **Who we are, What we do, Our story:** rewritten and reframed from facts already on the site.
    - **Who we are** leads with what Kwontified is and who it serves.
    - **What we do** stays the six capabilities, each with a one-line outcome rather than a list of
      services.
    - **Our story** runs Seattle 2016 → the operator background (Amazon Fashion luxury P&L across
      150+ brands; digital marketing teams serving 11,000+ clients) → today (eight channels, three
      offices, AI shopping assistants).
    - Draft copy goes through the voice pass and comes back for review before push.
    - Capabilities' "What we do" cards are rewritten too: each card's description tightened around
      its outcome, with the same six capabilities, figures and case links (Jordan's answer).
20. **Built by marketplace operators (About hero):** rewrite the two paragraphs into one lead
    paragraph and one supporting line, without the "from Atlanta, Georgia" founding implication.
    - Font sizes: I measured 56 / 22 / 18 px (title / lead / supporting), the same as every other
      hero. The one difference is the supporting line's line height (27 px against 28.8 px on Work,
      Careers and Retail Media), which gets aligned. If Jordan saw a size problem at a particular
      screen width, that width gets checked and fixed too (open question 4).
15. **In the press + Publications:** one press section, in two parts.
    - Six article cards, each with the outlet's logo (instead of the outlet name in small text),
      date and headline, on a 3 × 2 grid.
    - Then the publications logo wall as a full-width band on a contrasting background, with the
      same 5-column grid as Home.
16. **Offices:** three new images, Atlanta, New York and Seattle, in the site's still-life style.
    - Concept: the city's skyline seen from a sunlit interior, with a minimal still life in the
      foreground (a window ledge, a cup, a notebook). Soft directional window light and a warm
      neutral palette matching the heroes. No people and no logos.
    - Generated on Higgsfield with GPT Image 2.6, the model used for the current heroes, 4:3.
    - Drafts: 2 per city at medium 1K, 1 credit each. Finals: 1 per city at high 2K, 2 credits each.
      The plan is 12 credits, with a hard cap of 30 credits including up to two regeneration rounds.
      Billed to the Kwontified Team workspace.
    - Not labelled on the site (Jordan's decision). The model, prompts and job IDs are recorded in
    HANDOVER.md.
    - Prompts describe the look in plain terms (light, palette, composition) and don't name any
      photographer.

### Careers (`site-src/pages/Careers.html` section, `scripts/site-about.mjs` values)

9. **Who we hire:** the four traits move from a 3-column grid with one orphan to a 2 × 2 grid of
   cards (title + existing paragraph). On phones they stack.
   **The values we hire and work by:** the eight values go from a ragged list to a 4 × 2 grid of value
   cards. Each card shows the value and its one-line meaning, taken from the Our values section. The
   "What each one means in practice" link stays.

### Articles (`site-src/pages/Post.html` template and the archive step) and authors

7. **Article width:** remove the "Written by" sidebar that holds the body to about 47% of the page.
   - Author name, photo and role move into the article header byline.
   - A full author card follows the article ("Written by…", "More from Elaine").
   - The body then uses the full width. See open question 1 for how wide the text column runs.
6. **Author thumbnails:** the square crops (`leadership-*-square-*.webp`) are cut so tight that the
   top of the head is lost.
   - Re-cut them from the full 4:5 portraits as head-and-shoulders squares with headroom, at every
     size (112, 168, 240, 480).
   - Use them everywhere a thumbnail shows: the Perspectives byline, the new article byline and
     author cards.

### Contact (`scripts/site-contact.mjs`)

8. Remove "Recent results" from the Contact page.
   - On desktop (≥ 1024 px), the form card moves down so its top edge lines up with the top of the
     letters of "Request a marketplace review."
   - Phone layout is unchanged: the form follows the intro.

### Colour rhythm, all pages (new `scripts/site-rhythm.mjs`)

14. **Porcelain:** stays only for cards, form fields and raised surfaces. It stops being a section
    background. It's used that way today on 1,051 sections:
    - Selected clients strips
    - Where this applies
    - More capabilities and More channels
    - More articles, More news and More press releases
    A third light background is added: **Linen #EDE6D9**, a warm deeper ivory.
    - It's as distinct from Ivory (1.15:1) as Mist is (1.14:1).
    - Text contrast on Linen passes AA: navy 11.6:1, body 12.3:1, Cool Gray 10 4.84:1, Antique Gold
      5.31:1.
    - Linen is used for the thin utility sections (sibling navigation, "More articles", logo bands)
      and for pages that need a third light tone.
19. **No repeated backgrounds:** the new step runs after all page steps.
    - It reads each page's section order and assigns light backgrounds so neighbours always differ.
      Navy sections and image heroes keep their own.
    - It fails the build if any page still has two neighbouring sections on the same background.
    - Today that happens on About (twice), Why Kwontified, Retail Media, the five job pages, the
      Perspectives index (three places) and every article, news item, press release, case study and
      archive hub template.

## Checks (test-first)

- **`scripts/check-refine.mjs`, written first and failing first:** one assertion per item, run on
  the built HTML.
  - No quote in Home's results section.
  - Featured in and What clients say are separate sections.
  - Four quotes, including Willis and Kang, verbatim.
  - What clients say and Selected clients appear only on the allowed pages.
  - "Founded in Atlanta" appears nowhere.
  - `foundingLocation` is Seattle.
  - No "Recent results" on Contact.
  - No `kq-cc-where` strip.
  - No `aside` in articles.
  - Square portraits not cropped above the hairline (headroom ≥ 8% of height in the source crop).
  - The office images exist with descriptive alt text.
  - "head of luxury", "headed the luxury" and "luxury goods P&L" appear on no route, in any
    language.
  - The About leadership summaries name no university or degree.
- **`site-rhythm` gate:** zero repeated neighbouring backgrounds and zero porcelain section
  backgrounds on all 1,094 routes (English and translated).
- **Render checks:** desktop and phone screenshots of every changed section. The contact alignment is
  measured: the form's top edge is within 4 px of the H1 cap top.
- **Existing gates and a re-score:** the full build passes all existing gates. Then a re-score of the
  changed pages with the QA council method (no page below 85, overall 95 or higher).

## Build order

1. Write `check-refine.mjs` and confirm it fails.
2. Run three worktrees in parallel, split by file ownership:
   - **WS-A:** Home, About, Why, Careers values, quotes and logos (items 1, 2, 3, 5, 9 values, 12,
     13, 15, 17, 20, 21, 22).
   - **WS-B:** Capabilities and Channels (items 4, 10, 11, 18).
   - **WS-C:** articles, authors, contact and Careers "Who we hire" (items 6, 7, 8, 9).
3. Generate the office images myself after Jordan's yes (item 16).
4. Merge, then add `site-rhythm.mjs` (items 14, 19).
5. Translate changed copy, run the voice pass, run the full build, run all checks, take screenshots
   and re-score.
6. Show Jordan before-and-after screenshots and the new copy. After approval, commit and push to the
   branch.
7. Rebuild the mockup and Figma import from the new pages, if Jordan still wants them. They replace
   the v1.3 pages already prepared.

## Left to the builder

- Exact spacing, card radius and hover tints within the existing tokens.
- Icon choice for the check and dash markers (inline SVG, navy).
- Which pages get Linen versus Mist, within the rule that neighbours differ.

## Open questions for Jordan

1. Can "managed the P&L across 150+ luxury brands" stay in any form (for example, "worked across
   150+ luxury brands")? Until Jordan answers, it's removed.
