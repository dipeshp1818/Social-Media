// Instagram Graph API content publishing helpers.
// Requires an Instagram Business/Creator account linked to a Facebook Page.

const V = process.env.GRAPH_API_VERSION ?? "v23.0";
const BASE = `https://graph.facebook.com/${V}`;
const IG_USER_ID = process.env.IG_USER_ID!;
const TOKEN = process.env.IG_ACCESS_TOKEN!;

async function post(path: string, params: Record<string, string>) {
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const res = await fetch(`${BASE}/${path}`, { method: "POST", body });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json.error ?? json));
  return json;
}

async function get(path: string, params: Record<string, string> = {}) {
  const qs = new URLSearchParams({ ...params, access_token: TOKEN });
  const res = await fetch(`${BASE}/${path}?${qs}`);
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json.error ?? json));
  return json;
}

async function waitUntilReady(containerId: string, tries = 10) {
  for (let i = 0; i < tries; i++) {
    const { status_code } = await get(containerId, { fields: "status_code" });
    if (status_code === "FINISHED") return;
    if (status_code === "ERROR" || status_code === "EXPIRED")
      throw new Error(`Container ${containerId} ${status_code}`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`Container ${containerId} not ready`);
}

/** Publish a single image. imageUrl must be publicly reachable (e.g. Vercel Blob). */
export async function publishImage(imageUrl: string, caption: string) {
  const { id } = await post(`${IG_USER_ID}/media`, { image_url: imageUrl, caption });
  await waitUntilReady(id);
  return post(`${IG_USER_ID}/media_publish`, { creation_id: id });
}

/** Publish a carousel of 2-10 images. */
export async function publishCarousel(imageUrls: string[], caption: string) {
  if (imageUrls.length < 2 || imageUrls.length > 10)
    throw new Error("Carousel needs 2-10 images");
  const children: string[] = [];
  for (const url of imageUrls) {
    const { id } = await post(`${IG_USER_ID}/media`, {
      image_url: url,
      is_carousel_item: "true",
    });
    children.push(id);
  }
  const { id } = await post(`${IG_USER_ID}/media`, {
    media_type: "CAROUSEL",
    children: children.join(","),
    caption,
  });
  await waitUntilReady(id);
  return post(`${IG_USER_ID}/media_publish`, { creation_id: id });
}

/** Look up a hashtag's ID and its top media count (limited to 30 unique hashtags / 7 days). */
export async function hashtagInfo(tag: string) {
  const { data } = await get("ig_hashtag_search", { user_id: IG_USER_ID, q: tag });
  return data?.[0]?.id as string | undefined;
}

/**
 * Public data for any Instagram Business or Creator account (Business Discovery API, free).
 * Needs your own connected account (IG_USER_ID + IG_ACCESS_TOKEN). Returns null if not available.
 */
export async function publicProfile(username: string) {
  if (!IG_USER_ID || !TOKEN) return null;
  const u = username.replace(/^@/, "");
  const fields = `business_discovery.username(${u}){username,name,biography,website,followers_count,follows_count,media_count,media.limit(12){caption,media_type,like_count,comments_count,timestamp,permalink}}`;
  try {
    const r = await get(IG_USER_ID, { fields });
    const d = r.business_discovery;
    return {
      username: d.username,
      name: d.name,
      bio: d.biography,
      website: d.website,
      followers: d.followers_count,
      following: d.follows_count,
      posts: d.media_count,
      recent: (d.media?.data ?? []).map((m: any) => ({
        caption: (m.caption ?? "").slice(0, 160),
        type: m.media_type,
        likes: m.like_count,
        comments: m.comments_count,
        date: m.timestamp?.slice(0, 10),
      })),
    };
  } catch {
    return null; // personal accounts or unknown usernames can't be looked up
  }
}

export async function publishingQuota() {
  return get(`${IG_USER_ID}/content_publishing_limit`, {
    fields: "quota_usage,config",
  });
}
