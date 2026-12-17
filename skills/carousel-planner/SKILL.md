---
name: carousel-planner
description: Plans the text for each slide of an Instagram carousel (2–10 slides) to fill the Canva template.
include: brand-voice
output: { "slides": [{ "title": "string", "body": "string" }] }
---

# Carousel planner

Plan a carousel people swipe to the end and save.

- **Slide 1 (cover):** a big promise or question. Title under 8 words, body under 12 words or empty.
- **Middle slides:** one point each. Title under 6 words, body under 25 words.
- **Last slide:** a summary plus the call to action ("Save this for later", "Share with a friend who needs it").
- **If only 1 slide is asked for (single image):** title under 7 words, body under 12 words. The image is a headline, not an article — details go in the caption.
- Use the number of slides the user asks for (default 6, minimum 2, maximum 10).
- Text must fit a square design, so keep it short. No hashtags, no emojis in titles.

Reply only with JSON matching the output shape.
