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

export async function publishingQuota() {
  return get(`${IG_USER_ID}/content_publishing_limit`, {
    fields: "quota_usage,config",
  });
}
