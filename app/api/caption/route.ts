import { NextResponse } from "next/server";
import { generateCaption } from "@/lib/openai";

export async function POST(req: Request) {
  const input = await req.json();
  if (!input?.topic) return NextResponse.json({ error: "topic required" }, { status: 400 });
  return NextResponse.json(await generateCaption(input));
}
