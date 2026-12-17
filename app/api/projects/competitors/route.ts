import { NextResponse } from "next/server";
import { runSkill } from "@/lib/skills";
import { publicProfile } from "@/lib/instagram";
import { adLibraryUrl, computeMetrics, Metrics } from "@/lib/metrics";

export const maxDuration = 60;

type Handle = { platform: string; username: string };

// POST /api/projects/competitors  body: { name, brief, handles, competitors }
export async function POST(req: Request) {
  try {
    const { name, brief, handles = [], competitors = [] } = (await req.json()) as {
      name: string;
      brief: string;
      handles: Handle[];
      competitors: Handle[];
    };
    if (!competitors.length) return NextResponse.json({ error: "Add at least one competitor first." }, { status: 400 });

    const igConnected = !!process.env.IG_USER_ID && !!process.env.IG_ACCESS_TOKEN;
    const lookup = async (h: Handle): Promise<Metrics | null> => {
      if (h.platform !== "instagram" || !igConnected) return null;
      const p = await publicProfile(h.username);
      return p ? computeMetrics(p) : null;
    };

    const ownIg = handles.find((h) => h.platform === "instagram");
    const [you, ...theirs] = await Promise.all([ownIg ? lookup(ownIg) : Promise.resolve(null), ...competitors.map(lookup)]);

    const rows = competitors.map((c, i) => ({
      platform: c.platform,
      username: c.username,
      metrics: theirs[i],
      adLibraryUrl: adLibraryUrl(theirs[i]?.name || c.username),
      reason: theirs[i]
        ? null
        : c.platform !== "instagram"
          ? "Only Instagram profiles can be read automatically."
          : !igConnected
            ? "Connect your Instagram Business account to read public data."
            : "Couldn't read — the account may be personal, private or the username is wrong.",
    }));

    const insights = await runSkill(
      "competitor-analysis",
      {
        you: you ?? "not available",
        competitors: rows.map((r) => ({ platform: r.platform, username: r.username, metrics: r.metrics })),
      },
      { name, brief, handles }
    );

    return NextResponse.json({
      you,
      ownUsername: ownIg?.username ?? null,
      rows,
      insights,
      live: rows.some((r) => r.metrics) || !!you,
      igConnected,
      analysedAt: new Date().toISOString(),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
