import { NextResponse } from "next/server";
import { suggestHashtags } from "@/lib/openai";

export async function POST(req: Request) {
  const { topic, niche } = await req.json();
  if (!topic) return NextResponse.json({ error: "topic required" }, { status: 400 });
  return NextResponse.json(await suggestHashtags(topic, niche));
}
