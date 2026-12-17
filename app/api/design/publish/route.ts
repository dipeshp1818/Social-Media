import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { renderSlide } from "@/lib/design";

export const maxDuration = 60;

// POST /api/design/publish  body: { slides: [{title, body}], theme, handle }
// Renders each slide and uploads it to Vercel Blob so Instagram can fetch a public URL.
export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return NextResponse.json(
      { error: "To publish free designs, connect Vercel Blob (free): Vercel → Storage → Create Blob store → connect it to this project." },
      { status: 400 }
    );
  try {
    const { slides = [], theme = "brand", handle = "", layout = "overlay" } = await req.json();
    const stamp = Date.now();
    const urls: string[] = [];
    for (const [i, s] of (slides as { title: string; body?: string; bg?: string }[]).entries()) {
      const bg = typeof s.bg === "string" && s.bg.startsWith("data:image/") ? s.bg : undefined;
      const img = await renderSlide({ title: s.title ?? "", body: s.body ?? "", n: i + 1, total: slides.length, theme, handle, bg, layout });
      const blob = await put(`designs/${stamp}-${i + 1}.png`, await img.arrayBuffer(), {
        access: "public",
        contentType: "image/png",
      });
      urls.push(blob.url);
    }
    return NextResponse.json({ urls });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
