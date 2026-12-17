import { NextResponse } from "next/server";
import { publishImage, publishCarousel } from "@/lib/instagram";

export const maxDuration = 60;

// Body: { imageUrls: string[], caption: string, hashtags?: string[] }
export async function POST(req: Request) {
  const { imageUrls, caption, hashtags = [] } = await req.json();
  if (!imageUrls?.length) return NextResponse.json({ error: "imageUrls required" }, { status: 400 });

  const fullCaption = [caption, hashtags.slice(0, 30).map((t: string) => `#${t}`).join(" ")]
    .filter(Boolean)
    .join("\n\n");

  try {
    const result =
      imageUrls.length === 1
        ? await publishImage(imageUrls[0], fullCaption)
        : await publishCarousel(imageUrls, fullCaption);
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
