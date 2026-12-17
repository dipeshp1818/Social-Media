import { NextResponse } from "next/server";
import { runSkill } from "@/lib/skills";

export const maxDuration = 60;

// POST /api/skills/<name>  body: { ...input, project?: { name, brief, handles } }
export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  try {
    const { project, ...input } = await req.json();
    return NextResponse.json(await runSkill(name, input, project));
  } catch (e: any) {
    const status = e.code === "ENOENT" ? 404 : 500;
    return NextResponse.json({ error: status === 404 ? `No skill named ${name}` : e.message }, { status });
  }
}
