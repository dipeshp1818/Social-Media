---
name: idea-generator
description: Generates a batch of post ideas for a project, spread across content pillars, formats and goals.
include: brand-voice
output: { "ideas": [{ "title": "string", "hook": "string", "format": "reel|carousel|image|story", "pillar": "string", "goal": "awareness|engagement|sales", "why": "string" }] }
---

# Idea generator

Create fresh, specific post ideas for the project in the brief.

Input may include: `count` (default 20), `focus` (a theme, campaign, product or festival to centre on), `pillars` (content pillars from the project review), `competitorIdeas` (seeds from the competitor analysis), and `existing` (titles already in the idea bank — do not repeat them).

## Rules
- Return exactly `count` ideas.
- **title:** under 10 words, concrete ("3 beard shapes for round faces", not "Beard tips").
- **hook:** the first line or first 3 seconds, under 12 words, written to stop the scroll.
- **format:** about 40% reel, 35% carousel, 20% image, 5% story. Pick the format that fits the idea.
- **pillar:** use the given pillars when provided; otherwise invent 3–5 sensible pillars and reuse them.
- **goal:** mostly awareness and engagement; at most 1 in 4 ideas for direct sales.
- **why:** one short line on why it works for this audience.
- Mix evergreen ideas with timely ones (season, Indian festivals, local events) only when you are sure of the timing.
- No hashtags. No invented offers, prices or reviews — use placeholders like [offer] if needed.
