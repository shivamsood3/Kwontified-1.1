# Refinement copy, WS-C (Task 8): articles, authors, Contact

For Jordan's review in Task 12. Every public sentence WS-C changed, new text beside the old. The new lines
went through kwontified-voice-pass (QA gate PASS, no edits needed). Facts come from the design's Decisions
section: Elaine worked on the Amazon Fashion team and managed the P&L across 150+ luxury brands; she never
headed Amazon Fashion or its luxury business.

## Elaine Kwon, author page (`/about/leadership/elaine-kwon`, `site-src/pages/Author.html`)

| Where | Old | New |
|---|---|---|
| Meta, og and twitter description (also the llms.txt line) | Elaine Kwon co-founded Kwontified and leads client engagements and e-commerce operations. Former head of luxury at Amazon Fashion; KeyBanc Industry Leader. | Elaine Kwon co-founded Kwontified and leads client engagements and e-commerce operations. Previously on the Amazon Fashion team; KeyBanc Industry Leader. |
| Bio, second paragraph, first sentence | Before Kwontified, Elaine headed the luxury division at Amazon Fashion, where she managed the P&L across 150+ luxury brands. | Before Kwontified, Elaine worked on the Amazon Fashion team, where she managed the P&L across 150+ luxury brands. |
| Highlight chip | Former head of luxury, Amazon Fashion | Amazon Fashion team |
| Experience list, Amazon | Head of the luxury division, Amazon Fashion; Vendor Manager, watches and jewelry | Amazon Fashion team; Vendor Manager, watches and jewelry |

The experience line follows the WS-C brief ("Amazon Fashion team; Vendor Manager, watches and jewelry").
The plan's Task 8 wording was "Vendor Manager, watches and jewelry, Amazon Fashion"; same facts, either works.
Education stays in this full bio (BA, University of Pennsylvania; MIT Professional Education).

## Leadership (`/about/leadership`, `site-src/pages/Leadership.html`)

| Where | Old | New |
|---|---|---|
| Elaine's bio | Before Kwontified she headed the luxury division at Amazon Fashion. | Before Kwontified she worked on the Amazon Fashion team, where she managed the P&L across 150+ luxury brands. |

## Articles, news items and press releases (templates and `scripts/site-archive.mjs`)

No new sentences. The sidebar's words move to cards after the text, unchanged: "Written by", the
author's name, "Co-Founder and Managing Partner", "More from Elaine" / "More from Jordan"; on news items
"Published by Kwontified", "Perspectives", "More news" and "At a glance"; on press releases "Media
contact", "Press inquiries", press@kwontified.com, "Contact Kwontified".

Alt text: the author photos in the byline and the author card have `alt=""`, because the author's name
is printed beside each one. The featured article's thumbnail on `/perspectives` changes from
`alt="Elaine Kwon"` to `alt=""` for the same reason.

## Contact (`/contact`, `scripts/site-contact.mjs`)

Removed, nothing added:

- Heading "Recent results"
- "+64%. Sales for a clinical skincare brand after entering Premium Beauty"
- "$781K. Shortage claims recovered for a kitchen appliance vendor"
- "6.8x. Omnichannel ROAS for a baby food supplier from Walmart display"
