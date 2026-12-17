"use client";
import { useMemo, useState } from "react";
import { api } from "./api";
import ProjectPicker from "./ProjectPicker";
import { Idea, Project, projectContext, uid } from "./projects";

export type PostSeed = { topic: string; format?: string; nonce: number; draft?: { caption: string; slides: { title: string; body: string }[]; hashtags: string[] } };

type Props = {
  projects: Project[];
  projectId: string;
  onProjectChange: (id: string) => void;
  save: (p: Project) => Promise<Project>;
  onCreatePost: (seed: Omit<PostSeed, "nonce">) => void;
};

const FORMAT_ICON: Record<string, string> = { reel: "🎬", carousel: "🖼️", image: "📷", story: "⏱️" };

export default function Ideas({ projects, projectId, onProjectChange, save, onCreatePost }: Props) {
  const project = projects.find((p) => p.id === projectId) ?? null;
  const [count, setCount] = useState(20);
  const [focus, setFocus] = useState("");
  const [fFormat, setFFormat] = useState("");
  const [fPillar, setFPillar] = useState("");
  const [onlyStar, setOnlyStar] = useState(false);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<{ idea: Idea; kind: "reel" | "repurpose" } | null>(null);

  const ideas = project?.ideas ?? [];
  const pillars = useMemo(() => Array.from(new Set(ideas.map((i) => i.pillar).filter(Boolean))), [ideas]);
  const shown = ideas.filter(
    (i) => (!fFormat || i.format === fFormat) && (!fPillar || i.pillar === fPillar) && (!onlyStar || i.starred)
  );

  const update = (fn: (list: Idea[]) => Idea[]) => project && save({ ...project, ideas: fn(project.ideas) });

  async function generate() {
    if (!project) return;
    setBusy("gen");
    setErr("");
    try {
      const r = await api("/api/skills/idea-generator", {
        count,
        focus: focus || undefined,
        pillars: project.review?.contentPillars,
        competitorIdeas: project.competitor_report?.insights?.ideaSeeds,
        existing: ideas.slice(0, 60).map((i) => i.title),
        project: projectContext(project),
      });
      const now = new Date().toISOString();
      const fresh: Idea[] = (r.ideas ?? []).map((i: any) => ({
        id: uid(),
        title: i.title ?? "",
        hook: i.hook ?? "",
        format: (i.format ?? "carousel").toLowerCase(),
        pillar: i.pillar ?? "",
        goal: (i.goal ?? "engagement").toLowerCase(),
        why: i.why ?? "",
        createdAt: now,
      }));
      await save({ ...project, ideas: [...fresh, ...project.ideas] });
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy("");
  }

  async function runTool(idea: Idea, kind: "reel" | "repurpose") {
    if (!project) return;
    const cached = kind === "reel" ? idea.reelScript : idea.repurposed;
    setOpen({ idea, kind });
    if (cached) return;
    setBusy(idea.id + kind);
    setErr("");
    try {
      const r = await api(`/api/skills/${kind === "reel" ? "reel-script" : "repurpose"}`, {
        idea: { title: idea.title, hook: idea.hook, pillar: idea.pillar, goal: idea.goal },
        project: projectContext(project),
      });
      const updated = { ...idea, [kind === "reel" ? "reelScript" : "repurposed"]: r };
      await save({ ...project, ideas: project.ideas.map((x) => (x.id === idea.id ? updated : x)) });
      setOpen({ idea: updated, kind });
    } catch (e: any) {
      setErr(e.message);
      setOpen(null);
    }
    setBusy("");
  }

  return (
    <>
      <div className="page-head">
        <h1>Idea bank</h1>
        <p>Fresh post ideas for each project — based on its brief, review pillars and competitor gaps. Star the best ones; the calendar uses starred ideas first.</p>
      </div>

      <div className="card">
        <div className="row" style={{ alignItems: "end", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 260px" }}>
            <ProjectPicker projects={projects} value={projectId} onChange={onProjectChange} />
          </div>
          <div className="field" style={{ flex: "2 1 260px" }}>
            <label>Focus (optional)</label>
            <input className="input" placeholder="e.g. Diwali offers, new service, beard care" value={focus} onChange={(e) => setFocus(e.target.value)} />
          </div>
          <div className="field" style={{ flex: "0 0 110px" }}>
            <label>How many</label>
            <select className="select" value={count} onChange={(e) => setCount(+e.target.value)}>
              {[10, 20, 30].map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div className="field" style={{ flex: "0 0 auto" }}>
            <button className="btn primary" onClick={generate} disabled={!project || !!busy}>
              {busy === "gen" && <span className="spinner" />} 💡 Generate ideas
            </button>
          </div>
        </div>
        {!project && <div className="notice info" style={{ margin: 0 }}>Create a project first (Projects tab) — ideas are written for its brief.</div>}
      </div>

      {err && <div className="notice err">{err}</div>}

      {project && (
        <div className="card">
          <div className="row" style={{ alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
            <b style={{ flex: "0 0 auto" }}>{shown.length} of {ideas.length} ideas</b>
            <select className="select" style={{ flex: "0 0 150px" }} value={fFormat} onChange={(e) => setFFormat(e.target.value)}>
              <option value="">All formats</option>
              {["reel", "carousel", "image", "story"].map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <select className="select" style={{ flex: "0 0 190px" }} value={fPillar} onChange={(e) => setFPillar(e.target.value)}>
              <option value="">All pillars</option>
              {pillars.map((p) => <option key={p}>{p}</option>)}
            </select>
            <label style={{ flex: "0 0 auto", display: "flex", gap: 6, alignItems: "center", fontSize: 14 }}>
              <input type="checkbox" checked={onlyStar} onChange={(e) => setOnlyStar(e.target.checked)} /> Starred only
            </label>
          </div>

          {!shown.length ? (
            <div className="empty"><div className="big">💡</div>{ideas.length ? "No ideas match these filters." : "Click “Generate ideas” to fill the idea bank."}</div>
          ) : (
            <div className="idea-grid">
              {shown.map((i) => (
                <div className={`idea ${i.starred ? "starred" : ""}`} key={i.id}>
                  <div className="idea-top">
                    <span className="badge">{FORMAT_ICON[i.format] ?? "•"} {i.format}</span>
                    {i.pillar && <span className="badge">{i.pillar}</span>}
                    <span className={`badge ${i.goal === "sales" ? "warn" : "ok"}`}>{i.goal}</span>
                    <button
                      className="star"
                      title={i.starred ? "Unstar" : "Star"}
                      onClick={() => update((l) => l.map((x) => (x.id === i.id ? { ...x, starred: !x.starred } : x)))}
                    >
                      {i.starred ? "★" : "☆"}
                    </button>
                  </div>
                  <div className="idea-title">{i.title}</div>
                  {i.hook && <div className="idea-hook">“{i.hook}”</div>}
                  {i.why && <div className="muted" style={{ fontSize: 12 }}>{i.why}</div>}
                  <div className="idea-actions">
                    <button className="btn sm primary" onClick={() => onCreatePost({ topic: i.hook ? `${i.title} — hook: ${i.hook}` : i.title, format: i.format })}>
                      Create post
                    </button>
                    <button className="btn sm" onClick={() => runTool(i, "reel")} disabled={!!busy}>
                      {busy === i.id + "reel" && <span className="spinner" />} 🎬 Reel script
                    </button>
                    <button className="btn sm" onClick={() => runTool(i, "repurpose")} disabled={!!busy}>
                      {busy === i.id + "repurpose" && <span className="spinner" />} 🔁 All platforms
                    </button>
                    <button
                      className="btn sm"
                      style={{ marginLeft: "auto", color: "var(--err)" }}
                      onClick={() => update((l) => l.filter((x) => x.id !== i.id))}
                      title="Delete idea"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {open && (
        <div className="modal-bg" onClick={() => setOpen(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <h2 style={{ margin: 0, flex: 1 }}>{open.kind === "reel" ? "🎬 Reel script" : "🔁 One idea, every platform"}</h2>
              <button className="btn sm" onClick={() => setOpen(null)}>Close</button>
            </div>
            <div className="muted" style={{ marginBottom: 12 }}>{open.idea.title}</div>
            {busy ? (
              <div className="empty"><span className="spinner" style={{ display: "inline-block", borderColor: "#ccc", borderTopColor: "#333" }} /> Writing…</div>
            ) : open.kind === "reel" ? (
              <ReelView r={open.idea.reelScript} />
            ) : (
              <RepurposeView r={open.idea.repurposed} />
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Copy({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="btn sm"
      onClick={() => {
        navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1400);
      }}
    >
      {ok ? "Copied ✓" : "Copy"}
    </button>
  );
}

function ReelView({ r }: { r: any }) {
  if (!r) return null;
  const text = [
    `HOOK: ${r.hook}`,
    ...(r.scenes ?? []).map((s: any) => `${s.time} | ${s.shot} | Text: ${s.onScreenText} | VO: ${s.voiceover}`),
    `CAPTION: ${r.caption}`,
    `CTA: ${r.cta}`,
  ].join("\n");
  return (
    <>
      <div className="row" style={{ marginBottom: 10 }}>
        <div><div className="chip-group-label">Length</div><b>{r.durationSec}s</b></div>
        <div style={{ flex: 3 }}><div className="chip-group-label">Hook</div><b>{r.hook}</b></div>
      </div>
      <table className="table">
        <thead><tr><th>Time</th><th>Shot</th><th>On-screen text</th><th>Voiceover</th></tr></thead>
        <tbody>
          {(r.scenes ?? []).map((s: any, i: number) => (
            <tr key={i}><td style={{ whiteSpace: "nowrap" }}>{s.time}</td><td>{s.shot}</td><td>{s.onScreenText}</td><td>{s.voiceover}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="chip-group-label">Caption</div>
      <div className="improved-brief">{r.caption}</div>
      <div className="row" style={{ marginTop: 10 }}>
        <div><div className="chip-group-label">Call to action</div>{r.cta}</div>
        <div><div className="chip-group-label">Audio</div>{r.audioIdea}</div>
      </div>
      {!!r.filmingTips?.length && (
        <>
          <div className="chip-group-label">Filming tips</div>
          <ul className="review-list">{r.filmingTips.map((t: string, i: number) => <li key={i}>{t}</li>)}</ul>
        </>
      )}
      <div className="actions"><Copy text={text} /></div>
    </>
  );
}

function RepurposeView({ r }: { r: any }) {
  if (!r) return null;
  const block = (label: string, text?: string) =>
    text ? (
      <div className="variant" key={label}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
          <b style={{ flex: 1 }}>{label}</b>
          <Copy text={text} />
        </div>
        <div style={{ whiteSpace: "pre-wrap", fontSize: 14 }}>{text}</div>
      </div>
    ) : null;
  const ig = r.instagram ?? {};
  const igText = [ig.caption, "", ...(ig.slides ?? []).map((s: any, i: number) => `Slide ${i + 1}: ${s.title} — ${s.body}`)].join("\n");
  return (
    <>
      {block("Instagram carousel", igText)}
      {block("Facebook", r.facebook)}
      {block("LinkedIn", r.linkedin)}
      {block("Threads", r.threads)}
      {block("X (Twitter)", r.x)}
      {block("Story frames", (r.story ?? []).map((s: string, i: number) => `${i + 1}. ${s}`).join("\n"))}
    </>
  );
}
