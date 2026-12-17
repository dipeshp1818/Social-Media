import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { publishImage, publishCarousel } from "@/lib/instagram";

export const maxDuration = 300;

// Runs daily at 09:00 IST (vercel.json; Hobby plan allows one cron run per day). Publishes approved posts whose scheduled time has passed.
export async function GET(req: Request) {
  const db = getDb();
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: due, error } = await db
    .from("posts")
    .select("*")
    .eq("status", "approved")
    .lte("scheduled_at", new Date().toISOString())
    .limit(5);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results = [];
  for (const p of due ?? []) {
    const caption = [p.caption, (p.hashtags ?? []).map((t: string) => `#${t}`).join(" ")]
      .filter(Boolean)
      .join("\n\n");
    try {
      const r =
        p.image_urls.length === 1
          ? await publishImage(p.image_urls[0], caption)
          : await publishCarousel(p.image_urls, caption);
      await db.from("posts").update({ status: "published", ig_media_id: r.id }).eq("id", p.id);
      results.push({ id: p.id, ok: true });
    } catch (e: any) {
      await db.from("posts").update({ status: "failed", error: e.message }).eq("id", p.id);
      results.push({ id: p.id, ok: false, error: e.message });
    }
  }
  return NextResponse.json({ processed: results.length, results });
}
