"use client";
import { useEffect, useState } from "react";
import { api } from "./api";
import { cleanHandle, Handle, PLATFORMS, Project, Review } from "./projects";

type Store = {
  projects: Project[];
  mode: "db" | "local" | "loading";
  save: (p: Partial<Project> & { name: string }) => Promise<Project>;
  remove: (id: string) => Promise<void>;
  newHandleId: () => string;
};

const BRIEF_HINT = `Write in your own words, for example:
• What the business is and what you sell
• Who the customers are (age, city, interests)
• Price range and any current offer
• Tone: friendly, premium, funny…
• Goals: more followers, enquiries, sales, footfall
• Competitors or accounts you like
• Things to avoid`;

const platformLabel = (id: string) => PLATFORMS.find((p) => p.id === id)?.label ?? id;
const platformUrl = (id: string, u: string) => PLATFORMS.find((p) => p.id === id)?.url(u) ?? "#";

export default function Projects({ store, onUse }: { store: Store; onUse: (id: string) => void }) {
  const { projects, mode, save, remove, newHandleId } = store;
  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Project | null>(null);
  const [platform, setPlatform] = useState("instagram");
  const [handleInput, setHandleInput] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err" | "info"; text: string } | null>(null);
  const [fetched, setFetched] = useState<string[]>([]);

  const selected = projects.find((p) => p.id === selId) ?? null;
  const dirty = !!draft && JSON.stringify(stripReview(draft)) !== JSON.stringify(stripReview(selected));

  useEffect(() => {
    if (!selId && projects.length) setSelId(projects[0].id);
  }, [projects, selId]);

  useEffect(() => {
    setDraft(selected ? { ...selected, handles: [...selected.handles] } : null);
    setMsg(null);
    setFetched([]);
  }, [selId, selected?.id, selected?.reviewed_at]); // eslint-disable-line react-hooks/exhaustive-deps

  async function create() {
    const name = prompt("Project name (e.g. your brand or client name)");
    if (!name?.trim()) return;
    const p = await save({ name: name.trim() });
    setSelId(p.id);
  }

  function addHandle() {
    if (!draft) return;
    const username = cleanHandle(handleInput);
    if (!username) return;
    if (draft.handles.some((h) => h.platform === platform && h.username.toLowerCase() === username.toLowerCase())) {
      setMsg({ kind: "info", text: "That handle is already added." });
      return;
    }
    setDraft({ ...draft, handles: [...draft.handles, { id: newHandleId(), platform, username }] });
    setHandleInput("");
  }

  async function saveDraft(silent = false) {
    if (!draft) return null;
    setBusy("save");
    try {
      const p = await save(draft);
      if (!silent) setMsg({ kind: "ok", text: "Project saved." });
      return p;
    } catch (e: any) {
      setMsg({ kind: "err", text: e.message });
      return null;
    } finally {
      setBusy("");
    }
  }

  async function review() {
    if (!draft) return;
    setBusy("review");
    setMsg(null);
    try {
      const r = await api<{ review: Review; fetched: string[]; reviewedAt: string }>("/api/projects/review", {
        name: draft.name,
        brief: draft.brief,
        handles: draft.handles.map(({ platform, username }) => ({ platform, username })),
      });
      await save({ ...draft, review: r.review, reviewed_at: r.reviewedAt });
      setFetched(r.fetched);
      setMsg({ kind: "ok", text: "Review ready." });
    } catch (e: any) {
      setMsg({ kind: "err", text: e.message });
    }
    setBusy("");
  }

  async function del() {
    if (!selected || !confirm(`Delete project “${selected.name}”? This can't be undone.`)) return;
    await remove(selected.id);
    setSelId(null);
  }

  const rv = selected?.review;
  const spin = (k: string) => (busy === k ? <span className="spinner" /> : null);

  return (
    <>
      <div className="page-head">
        <h1>Projects</h1>
        <p>One project per brand or client. Add its social handles and a brief — the AI reviews them and writes every post in that project's voice.</p>
      </div>

      {mode === "local" && (
        <div className="notice info">
          Projects are saved in this browser for now. Connect Supabase (free) in Connections to keep them safe and use them on any device.
        </div>
      )}

      <div className="grid-2" style={{ gridTemplateColumns: "280px 1fr" }}>
        <div className="card" style={{ padding: 14 }}>
          <button className="btn primary block" onClick={create}>+ New project</button>
          <div style={{ marginTop: 12, display: "grid", gap: 6 }}>
            {projects.map((p) => (
              <button
                key={p.id}
                className={`project-item ${p.id === selId ? "on" : ""}`}
                onClick={() => {
                  if (dirty && !confirm("You have unsaved changes. Leave without saving?")) return;
                  setSelId(p.id);
                }}
              >
                <div className="project-avatar">{p.name.slice(0, 1).toUpperCase()}</div>
                <div style={{ minWidth: 0 }}>
                  <div className="project-name">{p.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {p.handles.length} handle{p.handles.length === 1 ? "" : "s"}
                    {p.review?.score != null ? ` · score ${p.review.score}` : ""}
                  </div>
                </div>
              </button>
            ))}
            {!projects.length && mode !== "loading" && <p className="muted" style={{ fontSize: 13, textAlign: "center" }}>No projects yet.</p>}
          </div>
        </div>

        {!draft ? (
          <div className="card empty">
            <div className="big">📁</div>
            Create a project to add social handles and a brief.
          </div>
        ) : (
          <div>
            {msg && <div className={`notice ${msg.kind}`}>{msg.text}</div>}

            <div className="card">
              <div className="row" style={{ alignItems: "end" }}>
                <div className="field" style={{ flex: 2 }}>
                  <label>Project name</label>
                  <input className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </div>
                <div className="field" style={{ flex: "0 0 auto" }}>
                  <button className="btn" onClick={() => onUse(draft.id)} disabled={dirty} title={dirty ? "Save first" : ""}>
                    ✨ Create post for this project
                  </button>
                </div>
              </div>

              <h2 style={{ marginTop: 6 }}>Social handles</h2>
              <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                {draft.handles.map((h) => (
                  <div className="status-item" key={h.id} style={{ padding: "8px 12px" }}>
                    <div>
                      <span className="badge" style={{ marginRight: 8 }}>{platformLabel(h.platform)}</span>
                      <a href={platformUrl(h.platform, h.username)} target="_blank" rel="noreferrer">@{h.username}</a>
                    </div>
                    <button
                      className="btn"
                      style={{ padding: "4px 10px", fontSize: 13 }}
                      onClick={() => setDraft({ ...draft, handles: draft.handles.filter((x) => x.id !== h.id) })}
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {!draft.handles.length && <p className="muted" style={{ fontSize: 13, margin: 0 }}>No handles yet. Add your Instagram first.</p>}
              </div>
              <div className="row" style={{ alignItems: "center" }}>
                <select className="select" style={{ flex: "0 0 150px" }} value={platform} onChange={(e) => setPlatform(e.target.value)}>
                  {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
                <input
                  className="input"
                  placeholder="@username or profile link"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addHandle()}
                />
                <button className="btn" style={{ flex: "0 0 auto" }} onClick={addHandle} disabled={!handleInput.trim()}>Add</button>
              </div>

              <h2 style={{ marginTop: 22 }}>Project brief</h2>
              <textarea
                className="textarea"
                style={{ minHeight: 190 }}
                placeholder={BRIEF_HINT}
                value={draft.brief}
                onChange={(e) => setDraft({ ...draft, brief: e.target.value })}
              />
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{draft.brief.trim().split(/\s+/).filter(Boolean).length} words</div>

              <div className="actions" style={{ marginTop: 14 }}>
                <button className="btn" onClick={() => saveDraft()} disabled={!!busy || !dirty || !draft.name.trim()}>
                  {spin("save")} Save
                </button>
                <button className="btn primary" onClick={review} disabled={!!busy || (!draft.brief.trim() && !draft.handles.length)}>
                  {spin("review")} 🔍 {rv ? "Review again" : "Review project"}
                </button>
                <button className="btn" style={{ marginLeft: "auto", color: "var(--err)" }} onClick={del} disabled={!!busy}>
                  Delete
                </button>
              </div>
              {busy === "review" && <p className="muted" style={{ fontSize: 13 }}>Reviewing the brief and handles… this takes about 10–20 seconds.</p>}
            </div>

            {rv && (
              <ReviewView
                rv={rv}
                at={selected?.reviewed_at}
                fetched={fetched}
                onUseBrief={(b) => {
                  setDraft({ ...draft, brief: b });
                  setMsg({ kind: "info", text: "Improved brief added. Fill in the [placeholders], then click Save." });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            )}
          </div>
        )}
      </div>
    </>
  );
}

function stripReview(p: Project | null) {
  if (!p) return null;
  return { name: p.name, brief: p.brief, handles: p.handles };
}

function ScoreRing({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const color = v >= 70 ? "var(--ok)" : v >= 45 ? "var(--warn)" : "var(--err)";
  return (
    <div className="score-ring" style={{ background: `conic-gradient(${color} ${v * 3.6}deg, var(--line) 0)` }}>
      <div><b>{v}</b><span>/100</span></div>
    </div>
  );
}

function List({ title, items, tone }: { title: string; items?: string[]; tone?: "ok" | "err" }) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="chip-group-label">{title}</div>
      <ul className={`review-list ${tone ?? ""}`}>
        {items.map((s, i) => <li key={i}>{s}</li>)}
      </ul>
    </div>
  );
}

function ReviewView({ rv, at, fetched, onUseBrief }: { rv: Review; at?: string | null; fetched: string[]; onUseBrief: (b: string) => void }) {
  return (
    <>
      <div className="card">
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          {rv.score != null && <ScoreRing value={rv.score} />}
          <div style={{ flex: 1 }}>
            <h2 style={{ margin: "0 0 4px" }}>Project review</h2>
            <div>{rv.summary}</div>
            {at && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Reviewed {new Date(at).toLocaleString("en-IN")}</div>}
          </div>
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          {rv.audience && <div><div className="chip-group-label">Audience</div><div>{rv.audience}</div></div>}
          {rv.brandVoice && <div><div className="chip-group-label">Brand voice</div><div>{rv.brandVoice}</div></div>}
        </div>
        {!!rv.contentPillars?.length && (
          <>
            <div className="chip-group-label">Content pillars</div>
            <div className="chips">{rv.contentPillars.map((c) => <span className="chip" key={c}>{c}</span>)}</div>
          </>
        )}
        <div className="row" style={{ marginTop: 6 }}>
          <List title="Strengths" items={rv.strengths} tone="ok" />
          <List title="Gaps" items={rv.gaps} tone="err" />
        </div>
      </div>

      {!!rv.handles?.length && (
        <div className="card">
          <h2>Handle review</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {rv.handles.map((h, i) => {
              const live = fetched.includes(h.username) || /public/i.test(h.dataUsed ?? "");
              return (
                <div className="variant" key={i}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span className="badge">{platformLabel(h.platform)}</span>
                    <b>@{h.username}</b>
                    {h.score != null && <span className={`badge ${h.score >= 70 ? "ok" : h.score >= 45 ? "warn" : "err"}`}>{h.score}/100</span>}
                    <span className="muted" style={{ fontSize: 12, marginLeft: "auto" }}>
                      {live ? "Based on live profile data" : "Based on your brief (profile not fetched)"}
                    </span>
                  </div>
                  {h.bio && <div style={{ fontSize: 14 }}><b>Bio:</b> {h.bio}</div>}
                  {h.content && <div style={{ fontSize: 14, marginTop: 4 }}><b>Content:</b> {h.content}</div>}
                  <List title="Suggestions" items={h.suggestions} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {rv.briefFeedback && (
        <div className="card">
          <h2>Brief feedback</h2>
          {!!rv.briefFeedback.missing?.length && (
            <>
              <div className="chip-group-label">Missing from your brief</div>
              <div className="chips">{rv.briefFeedback.missing.map((m) => <span className="chip" key={m}>{m}</span>)}</div>
            </>
          )}
          {rv.briefFeedback.improvedBrief && (
            <>
              <div className="chip-group-label">Suggested brief</div>
              <div className="improved-brief">{rv.briefFeedback.improvedBrief}</div>
              <button className="btn" style={{ marginTop: 10 }} onClick={() => onUseBrief(rv.briefFeedback!.improvedBrief!)}>
                Use this brief
              </button>
            </>
          )}
        </div>
      )}

      {(rv.postingPlan || rv.nextSteps?.length) && (
        <div className="card">
          <h2>Plan</h2>
          {rv.postingPlan && (
            <div className="row">
              {rv.postingPlan.postsPerWeek != null && <div><div className="chip-group-label">Posts per week</div><b style={{ fontSize: 22 }}>{rv.postingPlan.postsPerWeek}</b></div>}
              {rv.postingPlan.formatMix && <div><div className="chip-group-label">Format mix</div>{rv.postingPlan.formatMix}</div>}
              {rv.postingPlan.bestTimes && <div><div className="chip-group-label">Best times</div>{rv.postingPlan.bestTimes}</div>}
            </div>
          )}
          {!!rv.nextSteps?.length && (
            <>
              <div className="chip-group-label">Next steps</div>
              <ol className="review-list">{rv.nextSteps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            </>
          )}
        </div>
      )}
    </>
  );
}
