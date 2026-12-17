import { NextResponse } from "next/server";
import { generateImage, photoPrompt } from "@/lib/gemini-image";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

// POST /api/image/generate  body: { topic, slideTitle?, brief?, style?, prompt? } -> { dataUrl, model, prompt }
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const prompt = b.prompt?.trim() || photoPrompt({ topic: b.topic ?? "", slideTitle: b.slideTitle, brief: b.brief, style: b.style });
    const img = await generateImage(prompt);
    return NextResponse.json({ ...img, prompt });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// GET /api/image/generate?check=1 -> tests whether this key can make images (returns size only)
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (!q.get("check")) return NextResponse.json({ error: "Use POST" }, { status: 405 });
  try {
    const img = await generateImage(photoPrompt({ topic: q.get("topic") || "A plate of soft South Indian thatte idly with ghee and podi" }));
    return NextResponse.json({ ok: true, model: img.model, bytes: Math.round((img.dataUrl.length * 3) / 4) });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
