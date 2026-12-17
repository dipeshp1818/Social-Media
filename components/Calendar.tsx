"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import ProjectPicker from "./ProjectPicker";
import { CalItem, Project, projectContext, uid } from "./projects";
import type { PostSeed } from "./Ideas";

type Props = {
  projects: Project[];
  projectId: string;
  onProjectChange: (id: string) => void;
  save: (p: Project) => Promise<Project>;
  onCreatePost: (seed: Omit<PostSeed, "nonce">) => void;
};

const FORMATS = ["reel", "carousel", "image", "story"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function nextMonth() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function Calendar({ projects, projectId, onProjectChange, save, onCreatePost }: Props) {
  const project = projects.find((p) => p.id === projectId) ?? null;
  const [month, setMonth] = useState(nextMonth);
  const [perWeek, setPerWeek] = useState(4);
  const [focus, setFocus] = useState("");
  const [useStarred, setUseStarred] = useState(true);
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState("");
  const [err, setErr] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const stopRef = useRef(false);
  // Always work on the latest saved project (drafting saves many times in a row).
  const latest = useRef<Project | null>(project);
  useEffect(() => {
    latest.current = project;
  }, [project]);

  const items = (project?.calendars?.[month] ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const drafted = items.filter((i) => i.draft).length;
  const starred = project?.ideas.filter((i) => i.starred) ?? [];

  async function setItems(next: CalItem[]) {
    const p = latest.current;
    if (!p) return;
    const saved = await save({ ...p, calendars: { ...p.calendars, [month]: next } });
    latest.current = saved;
  }

  async function plan() {
    if (!project) return;
    if (items.length && !confirm(`Replace the saved plan for ${month}? Drafts in it will be lost.`)) return;
    setBusy("plan");
    setErr("");
    try {
      const ideas = useStarred ? starred.slice(0, perWeek * 5).map((i) => ({ id: i.id, title: i.title, format: i.format, pillar: i.pillar })) : [];
      const r = await api("/api/skills/content-calendar", {
        month,
        postsPerWeek: perWeek,
        focus: focus || undefined,
        pillars: project.review?.contentPillars,
        ideas,
        project: projectContext(project),
      });
      const list: CalItem[] = (r.posts ?? [])
        .filter((p: any) => typeof p.date === "string" && p.date.startsWith(month))
        .map((p: any) => ({
          id: uid(),
          date: p.date,
          format: FORMATS.includes(p.format) ? p.format : "carousel",
          topic: p.topic ?? "",
          goal: p.goal ?? "engagement",
          pillar: p.pillar ?? "",
          ideaId: p.ideaId || undefined,
        }));
      await setItems(list);
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy("");
  }

  async function draftOne(item: CalItem): Promise<CalItem> {
    const p = latest.current!;
    const call = () =>
      api("/api/skills/post-drafter", {
        topic: item.topic,
        format: item.format,
        slides: item.format === "carousel" ? 6 : 1,
        goal: item.goal,
        date: item.date,
        project: projectContext(p),
      });
    let r: any;
    try {
      r = await call();
    } catch (e: any) {
      if (!/limit|429/i.test(e.message)) throw e;
      setProgress((s) => s + " — free limit hit, waiting 30s…");
      await sleep(30000);
      r = await call();
    }
    return {
      ...item,
      draft: {
        caption: r.caption ?? "",
        slides: r.slides ?? [],
        hashtags: (r.hashtags ?? []).map((t: string) => String(t).replace(/^#/, "")),
        altText: r.altText,
      },
    };
  }

  async function draftAll() {
    const todo = items.filter((i) => !i.draft);
    if (!todo.length) return;
    setBusy("all");
    setErr("");
    stopRef.current = false;
    let current = items;
    for (let k = 0; k < todo.length; k++) {
      if (stopRef.current) break;
      setProgress(`Drafting ${k + 1} of ${todo.length}: ${todo[k].topic}`);
      try {
        const done = await draftOne(todo[k]);
        current = current.map((x) => (x.id === done.id ? done : x));
        await setItems(current);
      } catch (e: any) {
        setErr(`Stopped at “${todo[k].topic}”: ${e.message}`);
        break;
      }
      await sleep(1500); // stay inside free-tier rate limits
    }
    setProgress("");
    setBusy("");
  }

  async function draftSingle(item: CalItem) {
    setBusy(item.id);
    setErr("");
    try {
      const done = await draftOne(item);
      await setItems(items.map((x) => (x.id === done.id ? done : x)));
      setOpenId(item.id);
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy("");
  }

  const edit = (id: string, patch: Partial<CalItem>) => setItems(items.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  function addRow() {
    setItems([...items, { id: uid(), date: `${month}-01`, format: "carousel", topic: "New post", goal: "engagement" }]);
  }

  function exportCsv() {
    const esc = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Date", "Format", "Topic", "Goal", "Pillar", "Caption", "Hashtags"]].concat(
      items.map((i) => [i.date, i.format, i.topic, i.goal, i.pillar ?? "", i.draft?.caption ?? "", (i.draft?.hashtags ?? []).map((t) => "#" + t).join(" ")])
    );
    const blob = new Blob(["\ufeff" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(project?.name ?? "calendar").replace(/[^\w-]+/g, "_")}_${month}.csv`;
    a.click();
  }

  return (
    <>
      <div className="page-head">
        <h1>Content calendar</h1>
        <p>One click plans the month for a project (using starred ideas first). Another click writes every post — caption, slides and hashtags — ready to review.</p>
      </div>

      <div className="card">
        <div className="row" style={{ alignItems: "end", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 240px" }}>
            <ProjectPicker projects={projects} value={projectId} onChange={onProjectChange} />
          </div>
          <div className="field" style={{ flex: "0 0 160px" }}>
            <label>Month</label>
            <input className="input" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <div className="field" style={{ flex: "0 0 120px" }}>
            <label>Posts / week</label>
            <select className="select" value={perWeek} onChange={(e) => setPerWeek(+e.target.value)}>
              {[2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div className="field" style={{ flex: "1 1 220px" }}>
            <label>Focus (optional)</label>
            <input className="input" placeholder="e.g. wedding season, new menu" value={focus} onChange={(e) => setFocus(e.target.value)} />
          </div>
        </div>
        <div className="actions" style={{ alignItems: "center" }}>
          <button className="btn primary" onClick={plan} disabled={!project || !!busy}>
            {busy === "plan" && <span className="spinner" />} 📅 {items.length ? "Re-plan month" : "Plan month"}
          </button>
          <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 14 }}>
            <input type="checkbox" checked={useStarred} onChange={(e) => setUseStarred(e.target.checked)} />
            Use my {starred.length} starred idea{starred.length === 1 ? "" : "s"} first
          </label>
        </div>
        {!project && <div className="notice info" style={{ margin: "12px 0 0" }}>Create a project first — the calendar is planned for its brief.</div>}
      </div>

      {err && <div className="notice err">{err}</div>}

      <div className="card">
        {!items.length ? (
          <div className="empty"><div className="big">📅</div>No plan for {month} yet. Click “Plan month”.</div>
        ) : (
          <>
            <div className="actions" style={{ marginTop: 0, marginBottom: 12, alignItems: "center" }}>
              <b>{items.length} posts · {drafted} drafted</b>
              {busy === "all" ? (
                <button className="btn" onClick={() => (stopRef.current = true)}>Stop</button>
              ) : (
                <button className="btn primary" onClick={draftAll} disabled={!!busy || drafted === items.length}>
                  ✍️ Create all drafts
                </button>
              )}
              <button className="btn" onClick={addRow} disabled={!!busy}>+ Add post</button>
              <button className="btn" onClick={exportCsv}>⬇ Export CSV</button>
            </div>
            {progress && <div className="notice info">{progress}</div>}
            <table className="table">
              <thead>
                <tr><th style={{ width: 150 }}>Date</th><th style={{ width: 120 }}>Format</th><th>Topic</th><th>Goal</th><th>Draft</th><th /></tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id}>
                    <td>
                      <input className="input" style={{ padding: "5px 6px" }} type="date" value={it.date} onChange={(e) => edit(it.id, { date: e.target.value })} />
                      <div className="muted" style={{ fontSize: 12 }}>
                        {new Date(it.date + "T00:00").toLocaleDateString("en-IN", { weekday: "long" })}
                      </div>
                    </td>
                    <td>
                      <select className="select" style={{ padding: "5px 6px" }} value={it.format} onChange={(e) => edit(it.id, { format: e.target.value })}>
                        {FORMATS.map((f) => <option key={f}>{f}</option>)}
                      </select>
                    </td>
                    <td>
                      <input
                        key={it.id + it.topic}
                        className="input"
                        style={{ padding: "5px 8px" }}
                        defaultValue={it.topic}
                        onBlur={(e) => e.target.value !== it.topic && edit(it.id, { topic: e.target.value })}
                      />
                      {it.pillar && <span className="muted" style={{ fontSize: 12 }}>{it.pillar}{it.ideaId ? " · from idea bank" : ""}</span>}
                      {openId === it.id && it.draft && (
                        <div className="cal-row-draft">
                          {it.draft.caption}
                          {"\n\n"}
                          <span className="ig-tags">{it.draft.hashtags.map((t) => "#" + t).join(" ")}</span>
                        </div>
                      )}
                    </td>
                    <td><span className={`badge ${it.goal === "sales" ? "warn" : "ok"}`}>{it.goal}</span></td>
                    <td>
                      {it.draft ? (
                        <button className="btn sm" onClick={() => setOpenId(openId === it.id ? null : it.id)}>{openId === it.id ? "Hide" : "View"}</button>
                      ) : (
                        <button className="btn sm" onClick={() => draftSingle(it)} disabled={!!busy}>
                          {busy === it.id && <span className="spinner" />} Draft
                        </button>
                      )}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button className="btn sm primary" onClick={() => onCreatePost({ topic: it.topic, format: it.format, draft: it.draft })}>
                        Open
                      </button>{" "}
                      <button className="btn sm" style={{ color: "var(--err)" }} onClick={() => setItems(items.filter((x) => x.id !== it.id))} disabled={!!busy}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </>
  );
}
