import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Shows which services are configured (true/false only — never the keys themselves).
export async function GET() {
  const has = (...keys: string[]) => keys.every((k) => !!process.env[k]);
  return NextResponse.json({
    gemini: has("GEMINI_API_KEY"),
    openai: has("OPENAI_API_KEY"),
    canva: has("CANVA_ACCESS_TOKEN", "CANVA_BRAND_TEMPLATE_ID"),
    instagram: has("IG_USER_ID", "IG_ACCESS_TOKEN"),
    metaAds: has("META_AD_ACCOUNT_ID", "IG_ACCESS_TOKEN"),
    supabase: has("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"),
    blob: has("BLOB_READ_WRITE_TOKEN"),
    cron: has("CRON_SECRET"),
  });
}
