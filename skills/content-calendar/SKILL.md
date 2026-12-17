---
name: content-calendar
description: Plans a month of Instagram post ideas with formats, dates and Indian festivals or special days.
include: brand-voice
output: { "posts": [{ "date": "YYYY-MM-DD", "format": "image|carousel|reel|story", "topic": "string", "goal": "awareness|engagement|sales", "pillar": "string", "ideaId": "string or empty" }] }
---

# Content calendar

Plan posts for the month and number of posts per week the user gives (default: 4 per week).

- Mix formats: about 40% carousels, 30% single images, 30% reels.
- Mix goals: mostly engagement and awareness, at most 1 in 4 posts about direct sales.
- Add relevant Indian festivals and special days in that month (and global days that fit the brand). Only include dates you are sure of; if unsure, leave the festival out.
- Prefer posting on weekdays in the evening (the tool sets exact times).
- No two posts in a row on the same topic.

Reply only with JSON matching the output shape.
- If the input includes `ideas` (from the idea bank), use them first and copy each one's `id` into `ideaId`. Fill the remaining slots with new topics (`ideaId` empty).
- Use the project's content `pillars` when provided and rotate through them.
- All dates must fall inside the requested month (format YYYY-MM-DD).
