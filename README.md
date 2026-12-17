# Social Media

AI-powered tool to create and publish Instagram posts and manage Meta Ads.

**Flow:** topic → AI caption + hashtags (OpenAI) → design from Canva brand template → preview & edit → publish to Instagram (now or scheduled).

## Screens
- **Projects** – one per brand/client: add Instagram and other handles, write a brief, get an AI review (score, audience, voice, content pillars, per-handle tips, improved brief). Every post, calendar and ad is written in the chosen project's voice.
  - **Competitors**: add competitor handles → table of followers, posts/week, engagement rate, format mix (live for Instagram Business/Creator accounts once your IG is connected), Ad Library links, and AI insights (what works, opportunities, borrow/avoid, idea seeds).
- **Ideas** – idea bank per project (10–30 at a time, by pillar/format/goal); star, filter, turn into a post, a **Reel script**, or **posts for every platform** (Instagram, Facebook, LinkedIn, Threads, X, Stories).
- **Create post** – brief → AI caption, slide text, hashtags → **free built-in designer** (6 themes, English + Hindi fonts; add your own photo to any slide and the headline is placed on top) or Canva; optional 🍌 Gemini/Nano Banana AI photos (needs billing on the Google AI Studio project) → publish or schedule
- **Calendar** – saved per project and month; uses starred ideas first; edit dates/formats/topics; **Create all drafts** writes caption, slides and hashtags for every post; export CSV
- **Posts** – drafts, scheduled and published
- **Meta ads** – 3 ad copy variations for A/B tests
- **Skills** – see and test every skill
- **Connections** – which keys are set

## Stack
- Next.js (App Router) on **Vercel**
- **Google Gemini** (default, free tier) – captions, carousel text, hashtags, reviews
- **OpenAI API** (optional, paid backup)
- **Canva Connect API** – autofill brand templates, export PNG
- **Instagram Graph API** – publish single images & carousels (2–10 slides)
- **Supabase** – posts & schedule
- **Vercel Blob** – public image hosting (Instagram needs public URLs)
- **Vercel Cron** – daily scheduled publishing (09:00 IST; hourly needs Vercel Pro)

## Skills
Skills are instruction files in `skills/<name>/SKILL.md`. The AI follows them for one job each, so you can change how the tool writes without touching code.

| Skill | What it does |
| --- | --- |
| `brand-voice` | Your brand rules; automatically added to every other skill |
| `caption-writer` | Hook + body + call to action |
| `hashtag-researcher` | Broad / medium / niche / local hashtag set |
| `carousel-planner` | Text for each carousel slide (2–10) |
| `ad-copy-writer` | 3 Meta ad variations for A/B testing |
| `content-calendar` | A month of post ideas with Indian festivals |

- List skills: `GET /api/skills`
- Run a skill: `POST /api/skills/<name>` with JSON input, e.g. `{"topic": "monsoon skincare", "slides": 6}`
- Add a skill: create `skills/my-skill/SKILL.md` with a header (`name`, `description`, optional `include: brand-voice`, `output`, `model`) and the instructions below it. No code changes needed.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in keys (never commit them).
3. (Optional) Run `supabase/schema.sql` in Supabase to store projects and posts. Without it, projects are kept in the browser.
4. In Canva, make a brand template with data fields labelled `title` and `body`.
5. `npm run dev`

## Deploy
Import this repo in Vercel, add the same environment variables, and deploy.

## Requirements / notes
- A free **Gemini API key** from aistudio.google.com (OpenAI API key optional).
- Instagram **Business or Creator** account linked to a Facebook Page; Meta app with `instagram_content_publish` permission.
- Canva Autofill needs a plan with brand templates/autofill.
- Instagram limits API publishing per account per 24h; hashtag search is limited to 30 unique tags per 7 days.

## Roadmap
- [ ] Content calendar & scheduling UI
- [ ] Brand kit (tone, colours, banned words)
- [ ] Post analytics & learning loop
- [ ] Meta Ads: boost posts, campaign reports, budget alerts
- [ ] Hindi / Hinglish captions
- [ ] Approval flow for team/clients
