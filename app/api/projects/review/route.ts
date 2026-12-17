import { NextResponse } from "next/server";
import { runSkill } from "@/lib/skills";
import { publicProfile } from "@/lib/instagram";

export const maxDuration = 60;

type Handle = { platform: string; username: string };

// POST /api/projects/review  body: { name, brief, handles: [{ platform, username }] }
export async function POST(req: Request) {
  try {
    const { name, brief, handles = [], competitors = [], competitorSummary } = (await req.json()) as {
      name: string;
      brief: string;
      handles: Handle[];
      competitors?: Handle[];
      competitorSummary?: string;
    };
    if (!brief?.trim() && !handles.length)
      return NextResponse.json({ error: "Add a brief or at least one handle first." }, { status: 400 });

    // Fetch public Instagram data where possible (free, needs your own IG account connected).
    const profiles: Record<string, unknown> = {};
    await Promise.all(
      handles
        .filter((h) => h.platform === "instagram")
        .map(async (h) => {
          const p = await publicProfile(h.username);
          if (p) profiles[h.username] = p;
        })
    );

    const review = await runSkill("project-review", {
      project: name,
      brief,
      handles: handles.map((h) => ({
        ...h,
        profileData: profiles[h.username] ?? "not available — review from the brief only",
      })),
      competitors: competitors.map((c) => `${c.platform}: @${c.username}`),
      competitorFindings: competitorSummary ?? "no competitor analysis yet",
    });

    return NextResponse.json({
      review,
      fetched: Object.keys(profiles),
      reviewedAt: new Date().toISOString(),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
