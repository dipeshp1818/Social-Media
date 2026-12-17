---
name: hashtag-researcher
description: Suggests a balanced hashtag set (broad, medium, niche, local) for a post topic.
include: brand-voice
output: { "broad": ["string"], "medium": ["string"], "niche": ["string"], "local": ["string"] }
---

# Hashtag researcher

Pick hashtags that help the right people find the post.

- **broad:** 3–5 very popular tags in the category.
- **medium:** 6–8 tags with a clear topic focus.
- **niche:** 6–8 specific tags the target audience actually follows.
- **local:** 2–4 city or region tags if the audience is local, otherwise an empty list.
- No more than 25 tags in total. No `#` symbol. Lowercase, no spaces.
- Never use banned, spammy or unrelated trending tags (for example follow4follow, likeforlike).
- Do not repeat the same tag in two groups.

Reply only with JSON matching the output shape.
