// Turns public Instagram profile data into comparable numbers.
// All maths is done here (not by the AI) so the figures are exact.

type Recent = { caption: string; type: string; likes?: number; comments?: number; date?: string };
export type PublicProfile = {
  username: string;
  name?: string;
  bio?: string;
  followers?: number;
  posts?: number;
  recent: Recent[];
};

export type Metrics = {
  username: string;
  name?: string;
  bio?: string;
  followers: number;
  totalPosts: number;
  postsPerWeek: number | null;
  avgLikes: number;
  avgComments: number;
  engagementRate: number | null; // % of followers engaging per post
  formatMix: { reel: number; carousel: number; image: number };
  topPosts: { caption: string; type: string; likes: number; comments: number; date?: string }[];
  sample: number;
};

const typeName = (t: string) => (t === "CAROUSEL_ALBUM" ? "carousel" : t === "VIDEO" ? "reel" : "image");

export function computeMetrics(p: PublicProfile): Metrics {
  const recent = p.recent ?? [];
  const n = recent.length || 1;
  const likes = recent.reduce((a, r) => a + (r.likes ?? 0), 0);
  const comments = recent.reduce((a, r) => a + (r.comments ?? 0), 0);
  const followers = p.followers ?? 0;

  const dates = recent.map((r) => (r.date ? Date.parse(r.date) : NaN)).filter((d) => !isNaN(d)).sort((a, b) => a - b);
  let postsPerWeek: number | null = null;
  if (dates.length >= 2) {
    const weeks = Math.max((dates[dates.length - 1] - dates[0]) / (7 * 864e5), 1 / 7);
    postsPerWeek = Math.round(((dates.length - 1) / weeks) * 10) / 10;
  }

  const mix = { reel: 0, carousel: 0, image: 0 };
  recent.forEach((r) => (mix[typeName(r.type) as keyof typeof mix] += 1));
  const pct = (x: number) => Math.round((x / n) * 100);

  return {
    username: p.username,
    name: p.name,
    bio: p.bio,
    followers,
    totalPosts: p.posts ?? 0,
    postsPerWeek,
    avgLikes: Math.round(likes / n),
    avgComments: Math.round(comments / n),
    engagementRate: followers ? Math.round(((likes + comments) / n / followers) * 10000) / 100 : null,
    formatMix: { reel: pct(mix.reel), carousel: pct(mix.carousel), image: pct(mix.image) },
    topPosts: [...recent]
      .sort((a, b) => (b.likes ?? 0) + (b.comments ?? 0) - ((a.likes ?? 0) + (a.comments ?? 0)))
      .slice(0, 3)
      .map((r) => ({ caption: r.caption.slice(0, 90), type: typeName(r.type), likes: r.likes ?? 0, comments: r.comments ?? 0, date: r.date })),
    sample: recent.length,
  };
}

export function adLibraryUrl(query: string) {
  const q = encodeURIComponent(query);
  return `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=IN&q=${q}&search_type=keyword_unordered`;
}
