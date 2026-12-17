"use client";
import { useState } from "react";
import { api } from "./api";
import ProjectPicker from "./ProjectPicker";
import { Project, projectContext } from "./projects";

type Variant = { primaryText: string; headline: string; description: string; cta: string };

type Props = { projects: Project[]; projectId: string; onProjectChange: (id: string) => void };

export default function AdCopy({ projects, projectId, onProjectChange }: Props) {
  const project = projects.find((p) => p.id === projectId) ?? null;
  const [product, setProduct] = useState("");
  const [offer, setOffer] = useState("");
  const [audience, setAudience] = useState("");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(-1);

  async function write() {
    setBusy(true);
    setErr("");
    try {
      const r = await api("/api/skills/ad-copy-writer", { product, offer: offer || undefined, audience: audience || undefined, project: projectContext(project) });
      setVariants(r.variants ?? []);
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy(false);
  }

  function copy(v: Variant, i: number) {
    navigator.clipboard.writeText(`${v.primaryText}\n\nHeadline: ${v.headline}\nDescription: ${v.description}\nButton: ${v.cta}`);
    setCopied(i);
    setTimeout(() => setCopied(-1), 1500);
  }

  return (
    <>
      <div className="page-head">
        <h1>Meta ads</h1>
        <p>Write three ad variations to A/B test on Facebook and Instagram. Campaign creation and reports come next, once your ad account is connected.</p>
      </div>
      <div className="grid-2">
        <div className="card">
          <ProjectPicker projects={projects} value={projectId} onChange={onProjectChange} />
          <div className="field">
            <label>Product or service</label>
            <textarea className="textarea" style={{ minHeight: 80 }} placeholder="e.g. Vitamin C face serum, 30 ml" value={product} onChange={(e) => setProduct(e.target.value)} />
          </div>
          <div className="field">
            <label>Offer (optional)</label>
            <input className="input" placeholder="e.g. 20% off this week" value={offer} onChange={(e) => setOffer(e.target.value)} />
            <span className="hint">Only real offers — the AI never invents discounts or deadlines.</span>
          </div>
          <div className="field">
            <label>Audience (optional)</label>
            <input className="input" placeholder="e.g. women 22–35 in metro cities" value={audience} onChange={(e) => setAudience(e.target.value)} />
          </div>
          <button className="btn primary block" disabled={!product.trim() || busy} onClick={write}>
            {busy && <span className="spinner" />} Write ad copy
          </button>
        </div>
        <div className="card">
          {err && <div className="notice err">{err}</div>}
          {!variants.length ? (
            <div className="empty"><div className="big">📣</div>Ad variations will appear here.</div>
          ) : (
            variants.map((v, i) => (
              <div className="variant" key={i}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Variation {i + 1}</div>
                <div style={{ marginBottom: 8 }}>{v.primaryText}</div>
                <div className="h">{v.headline}</div>
                <div className="muted" style={{ fontSize: 13 }}>{v.description}</div>
                <div className="actions">
                  <span className="badge">{v.cta.replace(/_/g, " ")}</span>
                  <button className="btn" style={{ padding: "4px 10px", fontSize: 13 }} onClick={() => copy(v, i)}>
                    {copied === i ? "Copied ✓" : "Copy"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
