"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

type SkillInfo = { name: string; description: string };

export default function Skills() {
  const [skills, setSkills] = useState<SkillInfo[]>([]);
  const [sel, setSel] = useState("");
  const [input, setInput] = useState('{ "topic": "monsoon skincare tips" }');
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<SkillInfo[]>("/api/skills")
      .then((s) => {
        setSkills(s);
        setSel(s.find((x) => x.name !== "brand-voice")?.name ?? s[0]?.name ?? "");
      })
      .catch((e) => setErr(e.message));
  }, []);

  async function run() {
    setBusy(true);
    setErr("");
    setOut("");
    try {
      let body: unknown;
      try {
        body = JSON.parse(input);
      } catch {
        body = { request: input };
      }
      setOut(JSON.stringify(await api(`/api/skills/${sel}`, body), null, 2));
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy(false);
  }

  return (
    <>
      <div className="page-head">
        <h1>Skills</h1>
        <p>
          Each skill is an instruction file in the <code>skills/</code> folder on GitHub. Edit a <code>SKILL.md</code> to change how the AI writes,
          or add a new folder to add a skill. <b>brand-voice</b> is added to every skill automatically.
        </p>
      </div>
      <div className="grid-2">
        <div className="card">
          <h2>Installed skills ({skills.length})</h2>
          {skills.map((s) => (
            <div
              key={s.name}
              className="status-item"
              style={{ marginBottom: 8, cursor: "pointer", borderColor: sel === s.name ? "var(--brand)" : undefined }}
              onClick={() => setSel(s.name)}
            >
              <div>
                <b>{s.name}</b>
                <small>{s.description}</small>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <h2>Test a skill{sel ? `: ${sel}` : ""}</h2>
          <div className="field">
            <label>Input</label>
            <textarea className="textarea" style={{ fontFamily: "ui-monospace, monospace", fontSize: 13 }} value={input} onChange={(e) => setInput(e.target.value)} />
            <span className="hint">JSON or plain text.</span>
          </div>
          <button className="btn primary" disabled={!sel || busy} onClick={run}>
            {busy && <span className="spinner" />} Run skill
          </button>
          {err && <div className="notice err" style={{ marginTop: 14 }}>{err}</div>}
          {out && <pre className="code" style={{ marginTop: 14 }}>{out}</pre>}
        </div>
      </div>
    </>
  );
}
