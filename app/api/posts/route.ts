import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/posts -> latest 50 posts
export async function GET() {
  try {
    const { data, error } = await getDb()
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Database not configured" }, { status: 500 });
  }
}

// POST /api/posts -> save a draft or scheduled post
// body: { topic, caption, hashtags, image_urls, scheduled_at?, status? }
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const { data, error } = await getDb()
      .from("posts")
      .insert({
        ...(b.project_id ? { project_id: b.project_id } : {}),
        topic: b.topic,
        caption: b.caption,
        hashtags: b.hashtags ?? [],
        image_urls: b.image_urls ?? [],
        scheduled_at: b.scheduled_at ?? null,
        status: b.status ?? (b.scheduled_at ? "approved" : "draft"),
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Database not configured" }, { status: 500 });
  }
}
