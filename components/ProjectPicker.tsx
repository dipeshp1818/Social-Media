"use client";
import { Project } from "./projects";

export default function ProjectPicker({
  projects,
  value,
  onChange,
}: {
  projects: Project[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="field">
      <label>Project</label>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— No project (generic brand voice) —</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
            {p.handles[0] ? ` · @${p.handles[0].username}` : ""}
          </option>
        ))}
      </select>
      {!projects.length && <span className="hint">Add a project in Projects to write in its voice.</span>}
    </div>
  );
}
