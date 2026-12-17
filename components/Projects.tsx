"use client";
import { useEffect, useState } from "react";
import { api } from "./api";
import { cleanHandle, CompetitorReport, Handle, PLATFORMS, Project, Review, uid } from "./projects";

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
  const [compPlatform, setCompPlatform] = useState("instagram");
  const [compInput, setCompInput] = useState("");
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

  function addTo(field: "handles" | "competitors") {
    if (!draft) return;
    const raw = field === "handles" ? handleInput : compInput;
    const plat = field === "handles" ? platform : compPlatform;
    const username = cleanHandle(raw);
    if (!username) return;
    if (draft[field].some((h) => h.platform === plat && h.username.toLowerCase() === username.toLowerCase())) {
      setMsg({ kind: "info", text: "That handle is already added." });
      return;
    }
    setDraft({ ...draft, [field]: [...draft[field], { id: newHandleId(), platform: plat, username }] });
    field === "handles" ? setHandleInput("") : setCompInput("");
  }
  const addHandle = () => addTo("handles");

  /** Latest saved project + the fields edited in this form (so ideas/calendars saved elsewhere are kept). */
  const merged = (extra: Partial<Project> = {}): Project => ({
    ...(selected as Project),
    name: draft!.name,
    brief: draft!.brief,
    handles: draft!.handles,
    competitors: draft!.competitors,
    ...extra,
  });

  async function saveDraft(silent = false) {
    if (!draft) return null;
    setBusy("save");
    try {
      const p = await save(merged());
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
        competitors: draft.competitors.map(({ platform, username }) => ({ platform, username })),
        competitorSummary: selected?.competitor_report?.insights?.summary,
      });
      await save(merged({ review: r.review, reviewed_at: r.reviewedAt }));
      setFetched(r.fetched);
      setMsg({ kind: "ok", text: "Review ready." });
    } catch (e: any) {
      setMsg({ kind: "err", text: e.message });
    }
    setBusy("");
  }

  async function analyse() {
    if (!draft) return;
    setBusy("competitors");
    setMsg(null);
    try {
      const r = await api<CompetitorReport>("/api/projects/competitors", {
        name: draft.name,
        brief: draft.brief,
        handles: draft.handles.map(({ platform, username }) => ({ platform, username })),
        competitors: draft.competitors.map(({ platform, username }) => ({ platform, username })),
      });
      await save(merged({ competitor_report: r }));
      setMsg({ kind: "ok", text: r.live ? "Competitor analysis ready." : "Analysis ready — based on your brief only, because no public profile data could be read." });
    } catch (e: any) {
      setMsg({ kind: "err", text: e.message });
    }
    setBusy("");
  }

  async function seedsToIdeas(seeds: string[]) {
    if (!selected) return;
    const now = new Date().toISOString();
    const existing = new Set(selected.ideas.map((i) => i.title.toLowerCase()));
    const add = seeds
      .filter((t) => !existing.has(t.toLowerCase()))
      .map((t) => ({ id: uid(), title: t, hook: "", format: "carousel", pillar: "Competitor gap", goal: "engagement", createdAt: now }));
    await save({ ...selected, ideas: [...add, ...selected.ideas] });
    setMsg({ kind: "ok", text: `Added ${add.length} idea${add.length === 1 ? "" : "s"} to the idea bank.` });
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

            <div className="card">
              <h2>Competitors</h2>
              <p className="muted" style={{ fontSize: 13, marginTop: -6 }}>
                Add 2–5 competitors. Instagram Business/Creator profiles are read automatically (followers, posting rate, formats, engagement) once your Instagram is connected.
              </p>
              <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                {draft.competitors.map((h) => (
                  <div className="status-item" key={h.id} style={{ padding: "8px 12px" }}>
                    <div>
                      <span className="badge" style={{ marginRight: 8 }}>{platformLabel(h.platform)}</span>
                      <a href={platformUrl(h.platform, h.username)} target="_blank" rel="noreferrer">@{h.username}</a>
                    </div>
                    <button
                      className="btn"
                      style={{ padding: "4px 10px", fontSize: 13 }}
                      onClick={() => setDraft({ ...draft, competitors: draft.competitors.filter((x) => x.id !== h.id) })}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <div className="row" style={{ alignItems: "center" }}>
                <select className="select" style={{ flex: "0 0 150px" }} value={compPlatform} onChange={(e) => setCompPlatform(e.target.value)}>
                  {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
                <input
                  className="input"
                  placeholder="Competitor @username or link"
                  value={compInput}
                  onChange={(e) => setCompInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTo("competitors")}
                />
                <button className="btn" style={{ flex: "0 0 auto" }} onClick={() => addTo("competitors")} disabled={!compInput.trim()}>Add</button>
              </div>
              <div className="actions" style={{ marginTop: 14 }}>
                <button className="btn primary" onClick={analyse} disabled={!!busy || !draft.competitors.length}>
                  {spin("competitors")} 🏁 {selected?.competitor_report ? "Analyse again" : "Analyse competitors"}
                </button>
                {dirty && <span className="muted" style={{ fontSize: 12, alignSelf: "center" }}>Unsaved changes are included in the analysis.</span>}
              </div>
            </div>

            {selected?.competitor_report && <CompetitorView r={selected.competitor_report} onSeeds={seedsToIdeas} />}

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
  return { name: p.name, brief: p.brief, handles: p.handles, competitors: p.competitors };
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


const fmt = (n: number | null | undefined) =>
  n == null ? "—" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "K" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(n);

function MetricRow({ label, m, you, link, reason }: { label: string; m: any; you?: boolean; link?: string; reason?: string | null }) {
  return (
    <tr style={you ? { background: "#fbf3f7" } : undefined}>
      <td>
        <b>{label}</b>
        {you && <span className="badge" style={{ marginLeft: 6 }}>you</span>}
        {!m && reason && <div className="muted" style={{ fontSize: 12 }}>{reason}</div>}
      </td>
      <td>{fmt(m?.followers)}</td>
      <td>{m?.postsPerWeek ?? "—"}</td>
      <td>{m?.engagementRate != null ? m.engagementRate + "%" : "—"}</td>
      <td>{m ? fmt(m.avgLikes) + " / " + fmt(m.avgComments) : "—"}</td>
      <td style={{ whiteSpace: "nowrap" }}>{m ? `${m.formatMix.reel}% · ${m.formatMix.carousel}% · ${m.formatMix.image}%` : "—"}</td>
      <td>{link ? <a href={link} target="_blank" rel="noreferrer">Ads ↗</a> : ""}</td>
    </tr>
  );
}

function CompetitorView({ r, onSeeds }: { r: CompetitorReport; onSeeds: (s: string[]) => void }) {
  const ins = r.insights ?? {};
  return (
    <div className="card">
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <h2 style={{ margin: 0 }}>Competitor analysis</h2>
        <span className="muted" style={{ fontSize: 12 }}>{new Date(r.analysedAt).toLocaleString("en-IN")}</span>
      </div>
      {!r.live && (
        <div className="notice info" style={{ marginTop: 10 }}>
          {r.igConnected
            ? "No public profile data could be read, so this analysis is based on your brief only."
            : "Live numbers need your Instagram Business account connected (Connections). For now this is based on your brief only."}
        </div>
      )}
      <div style={{ overflowX: "auto", marginTop: 10 }}>
        <table className="table">
          <thead>
            <tr><th>Account</th><th>Followers</th><th>Posts/wk</th><th>Engagement</th><th>Avg likes / comments</th><th>Reel · Carousel · Image</th><th /></tr>
          </thead>
          <tbody>
            {r.ownUsername && <MetricRow label={"@" + r.ownUsername} m={r.you} you />}
            {r.rows.map((row) => (
              <MetricRow key={row.platform + row.username} label={"@" + row.username} m={row.metrics} link={row.adLibraryUrl} reason={row.reason} />
            ))}
          </tbody>
        </table>
      </div>
      {ins.summary && <p style={{ marginBottom: 4 }}>{ins.summary}</p>}
      {ins.positioning && <p className="muted" style={{ marginTop: 0 }}><b>Positioning:</b> {ins.positioning}</p>}
      <div className="row">
        <List title="What works for them" items={ins.whatWorks} tone="ok" />
        <List title="Your opportunities" items={ins.opportunities} tone="ok" />
      </div>
      <div className="row">
        <List title="Borrow" items={ins.borrow} />
        <List title="Avoid" items={ins.avoid} tone="err" />
      </div>
      {!!ins.competitors?.length && (
        <>
          <div className="chip-group-label">Per competitor</div>
          <div style={{ display: "grid", gap: 6 }}>
            {ins.competitors.map((c: any) => (
              <div key={c.username} style={{ fontSize: 14 }}>
                <b>@{c.username}:</b> {c.takeaway}
                {c.bestPost && <div className="muted" style={{ fontSize: 13 }}>Best post: “{c.bestPost}”</div>}
              </div>
            ))}
          </div>
        </>
      )}
      {!!ins.ideaSeeds?.length && (
        <>
          <div className="chip-group-label">Ideas from this analysis</div>
          <ul className="review-list">{ins.ideaSeeds.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
          <button className="btn" style={{ marginTop: 10 }} onClick={() => onSeeds(ins.ideaSeeds)}>💡 Add these to the idea bank</button>
        </>
      )}
    </div>
  );
}
