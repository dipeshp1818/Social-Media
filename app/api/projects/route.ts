import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const configured = () => !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
const noDb = () => NextResponse.json({ error: "NO_DB" }, { status: 503 });

// GET /api/projects -> all projects
export async function GET() {
  if (!configured()) return noDb();
  const { data, error } = await getDb().from("projects").select("*").order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// POST /api/projects -> create or update a whole project
export async function POST(req: Request) {
  if (!configured()) return noDb();
  const b = await req.json();
  const row = {
    ...(b.id ? { id: b.id } : {}),
    name: b.name,
    brief: b.brief ?? "",
    handles: b.handles ?? [],
    competitors: b.competitors ?? [],
    review: b.review ?? null,
    reviewed_at: b.reviewed_at ?? null,
    competitor_report: b.competitor_report ?? null,
    ideas: b.ideas ?? [],
    calendars: b.calendars ?? {},
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await getDb().from("projects").upsert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// DELETE /api/projects?id=...
export async function DELETE(req: Request) {
  if (!configured()) return noDb();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const { error } = await getDb().from("projects").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
