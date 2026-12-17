import { NextResponse } from "next/server";
import { runSkill } from "@/lib/skills";

export const maxDuration = 60;

// POST /api/skills/<name>  body: { ...input }  -> runs that skill
export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  try {
    const input = await req.json();
    return NextResponse.json(await runSkill(name, input));
  } catch (e: any) {
    const status = e.code === "ENOENT" ? 404 : 500;
    return NextResponse.json({ error: status === 404 ? `No skill named ${name}` : e.message }, { status });
  }
}
