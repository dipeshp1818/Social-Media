"use client";
import { useState } from "react";
import { api } from "./api";
import ProjectPicker from "./ProjectPicker";
import { Project, projectContext } from "./projects";

type Item = { date: string; format: string; topic: string; goal: string };

type Props = {
  onCreate: (topic: string) => void;
  projects: Project[];
  projectId: string;
  onProjectChange: (id: string) => void;
};

export default function Calendar({ onCreate, projects, projectId, onProjectChange }: Props) {
  const project = projects.find((p) => p.id === projectId) ?? null;
  const next = new Date();
  next.setDate(1);
  next.setMonth(next.getMonth() + 1);
  const [month, setMonth] = useState(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  const [perWeek, setPerWeek] = useState(4);
  const [about, setAbout] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function plan() {
    setBusy(true);
    setErr("");
    try {
      const r = await api("/api/skills/content-calendar", { month, postsPerWeek: perWeek, business: about || undefined, project: projectContext(project) });
      setItems((r.posts ?? []).sort((a: Item, b: Item) => a.date.localeCompare(b.date)));
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy(false);
  }

  return (
    <>
      <div className="page-head">
        <h1>Content calendar</h1>
        <p>Plan a month of posts with a mix of formats, goals and festivals. Click “Create” to turn an idea into a post.</p>
      </div>
      <div className="card">
        <div style={{ maxWidth: 420 }}>
          <ProjectPicker projects={projects} value={projectId} onChange={onProjectChange} />
        </div>
        <div className="row" style={{ alignItems: "end" }}>
          <div className="field">
            <label>Month</label>
            <input className="input" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <div className="field">
            <label>Posts per week</label>
            <select className="select" value={perWeek} onChange={(e) => setPerWeek(+e.target.value)}>
              {[2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div className="field" style={{ flex: 2 }}>
            <label>Business / theme (optional)</label>
            <input className="input" placeholder="e.g. organic skincare brand in Pune" value={about} onChange={(e) => setAbout(e.target.value)} />
          </div>
          <div className="field" style={{ flex: "0 0 auto" }}>
            <button className="btn primary" onClick={plan} disabled={busy}>
              {busy && <span className="spinner" />} Plan month
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        {err && <div className="notice err">{err}</div>}
        {!items.length ? (
          <div className="empty"><div className="big">📅</div>Your monthly plan will appear here.</div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Format</th><th>Topic</th><th>Goal</th><th /></tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i}>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {new Date(it.date + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                  </td>
                  <td><span className="badge">{it.format}</span></td>
                  <td>{it.topic}</td>
                  <td><span className={`badge ${it.goal === "sales" ? "warn" : "ok"}`}>{it.goal}</span></td>
                  <td><button className="btn" onClick={() => onCreate(it.topic)}>Create</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
