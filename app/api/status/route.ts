import { NextResponse } from "next/server";
import { activeProvider, generateJSON } from "@/lib/ai";

export const dynamic = "force-dynamic";

// Shows which services are configured (true/false only — never the keys themselves).
export async function GET(req: Request) {
  // /api/status?test=ai -> sends one tiny request to check the AI key really works
  if (new URL(req.url).searchParams.get("test") === "ai") {
    const started = Date.now();
    try {
      const r = await generateJSON("Reply with JSON only.", 'Return {"ok": true, "word": "<one happy word>"}');
      return NextResponse.json({
        ok: true,
        provider: activeProvider(),
        model: activeProvider() === "gemini" ? process.env.GEMINI_MODEL || "gemini-3.5-flash" : process.env.OPENAI_MODEL || "gpt-4o-mini",
        reply: r,
        ms: Date.now() - started,
      });
    } catch (e: any) {
      return NextResponse.json({ ok: false, provider: activeProvider(), error: e.message }, { status: 500 });
    }
  }
  const has = (...keys: string[]) => keys.every((k) => !!process.env[k]);
  return NextResponse.json({
    gemini: has("GEMINI_API_KEY"),
    cloudflare: has("CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"),
    openai: has("OPENAI_API_KEY"),
    canva: has("CANVA_ACCESS_TOKEN", "CANVA_BRAND_TEMPLATE_ID"),
    instagram: has("IG_USER_ID", "IG_ACCESS_TOKEN"),
    metaAds: has("META_AD_ACCOUNT_ID", "IG_ACCESS_TOKEN"),
    supabase: has("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"),
    blob: has("BLOB_READ_WRITE_TOKEN"),
    cron: has("CRON_SECRET"),
  });
}
