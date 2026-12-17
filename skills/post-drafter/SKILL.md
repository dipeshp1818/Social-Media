---
name: post-drafter
description: Writes a complete post draft in one go — caption, slide text and hashtags — used for bulk drafting from the calendar.
include: brand-voice
output: { "caption": "string", "slides": [{ "title": "string", "body": "string" }], "hashtags": ["string"], "altText": "string" }
---

# Post drafter

Input: `topic`, `format` (reel | carousel | image | story), optional `slides` (number), `goal`, `date`, `language`.

- **caption:** hook in the first line (under 12 words), 2–5 short lines of body, one call to action. Under 1,500 characters. No hashtags inside the caption.
- **slides:**
  - carousel: `slides` items (default 6). Slide 1 is a cover promise; middle slides one point each (title under 6 words, body under 25 words); last slide sums up with a call to action.
  - image or story: exactly 1 slide (title under 7 words, body under 12 words — details belong in the caption, not on the image).
  - reel: 1 slide used as the cover text.
- **hashtags:** 15–20 relevant tags, no `#`, lowercase, mix of broad, niche and local. No spammy tags.
- **altText:** one plain sentence describing the visual.
- Never invent prices, discounts or reviews; use [placeholders].
