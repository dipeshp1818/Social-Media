import { NextResponse } from "next/server";
import { listSkills } from "@/lib/skills";

// GET /api/skills -> list available skills
export async function GET() {
  const skills = await listSkills();
  return NextResponse.json(skills.map(({ name, description }) => ({ name, description })));
}
