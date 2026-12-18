"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

const services = [
  { key: "gemini", name: "Google Gemini (free)", what: "Default AI: captions, hashtags, reviews, ad copy. Free key from aistudio.google.com", vars: "GEMINI_API_KEY" },
  { key: "cloudflare", name: "AI photos — Cloudflare (free)", what: "Creates the post photo automatically (FLUX). Free daily allowance, no card. dash.cloudflare.com → AI → Workers AI", vars: "CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN" },
  { key: "openai", name: "ChatGPT / OpenAI (optional, paid)", what: "Backup AI, used only if Gemini isn't set or AI_PROVIDER=openai", vars: "OPENAI_API_KEY" },
  { key: "canva", name: "Canva", what: "Designs images from your brand template", vars: "CANVA_ACCESS_TOKEN, CANVA_BRAND_TEMPLATE_ID" },
  { key: "instagram", name: "Instagram", what: "Publishes posts; also lets project reviews read public profile data", vars: "IG_USER_ID, IG_ACCESS_TOKEN" },
  { key: "metaAds", name: "Meta Ads", what: "Campaigns and ad reports (coming next)", vars: "META_AD_ACCOUNT_ID" },
  { key: "supabase", name: "Supabase", what: "Saves projects, drafts and scheduled posts (run supabase/schema.sql once)", vars: "SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY" },
  { key: "blob", name: "Vercel Blob", what: "Hosts images so Instagram can fetch them", vars: "BLOB_READ_WRITE_TOKEN" },
  { key: "cron", name: "Scheduler", what: "Daily publishing at 9:00 AM IST", vars: "CRON_SECRET" },
];

export default function Settings() {
  const [status, setStatus] = useState<Record<string, boolean> | null>(null);
  const [test, setTest] = useState<{ busy?: boolean; ok?: boolean; text?: string }>({});

  async function testAI() {
    setTest({ busy: true });
    try {
      const r = await fetch("/api/status?test=ai");
      const j = await r.json();
      setTest(j.ok ? { ok: true, text: `Working ✓ — ${j.provider} (${j.model}) answered in ${(j.ms / 1000).toFixed(1)}s` } : { ok: false, text: j.error });
    } catch (e: any) {
      setTest({ ok: false, text: e.message });
    }
  }

  useEffect(() => {
    api("/api/status").then(setStatus).catch(() => setStatus({}));
  }, []);

  const connected = status ? services.filter((s) => status[s.key]).length : 0;

  return (
    <>
      <div className="page-head">
        <h1>Connections</h1>
        <p>
          Keys are stored safely in Vercel, never in the code. Add them in Vercel → your project → Settings → Environment Variables,
          then redeploy.
        </p>
      </div>
      <div className="card">
        <h2>{status ? `${connected} of ${services.length} connected` : "Checking…"}</h2>
        {test.text && <div className={`notice ${test.ok ? "ok" : "err"}`}>{test.text}</div>}
        <div className="status-list">
          {services.map((s) => (
            <div className="status-item" key={s.key}>
              <div>
                <b>{s.name}</b>
                <small>{s.what}</small>
                <small style={{ fontFamily: "ui-monospace, monospace", fontSize: 11 }}>{s.vars}</small>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {(s.key === "gemini" || s.key === "openai") && status?.[s.key] && (
                  <button className="btn sm" onClick={testAI} disabled={test.busy}>
                    {test.busy && <span className="spinner" />} Test
                  </button>
                )}
                {status && (
                  <span className={`badge ${status[s.key] ? "ok" : "err"}`}>{status[s.key] ? "Connected" : "Not set"}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
