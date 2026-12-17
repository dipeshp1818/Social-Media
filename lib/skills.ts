// Skills: reusable instruction files in /skills/<name>/SKILL.md.
// Each file has a small header (name, description, include, output) and the instructions below it.
// Add a new skill by adding a new folder with a SKILL.md — no code changes needed.

import fs from "node:fs/promises";
import path from "node:path";
import { generateJSON } from "@/lib/ai";

const SKILLS_DIR = path.join(process.cwd(), "skills");

export type Skill = {
  name: string;
  description: string;
  include: string[];
  output?: string;
  instructions: string;
};

/** A project's brief, passed into every skill so the AI writes for that brand. */
export type ProjectContext = {
  name?: string;
  brief?: string;
  handles?: { platform: string; username: string }[];
};

function parse(raw: string, folder: string): Skill {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  if (m) {
    for (const line of m[1].split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return {
    name: meta.name || folder,
    description: meta.description || "",
    include: meta.include ? meta.include.split(",").map((s) => s.trim()).filter(Boolean) : [],
    output: meta.output,
    instructions: (m ? m[2] : raw).trim(),
  };
}

export async function listSkills(): Promise<Skill[]> {
  const folders = await fs.readdir(SKILLS_DIR, { withFileTypes: true });
  const skills = await Promise.all(
    folders
      .filter((d) => d.isDirectory())
      .map(async (d) => parse(await fs.readFile(path.join(SKILLS_DIR, d.name, "SKILL.md"), "utf8"), d.name))
  );
  return skills.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getSkill(name: string): Promise<Skill> {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error("Invalid skill name");
  const raw = await fs.readFile(path.join(SKILLS_DIR, name, "SKILL.md"), "utf8");
  return parse(raw, name);
}

function projectSection(p?: ProjectContext) {
  if (!p?.brief && !p?.name) return "";
  const handles = (p.handles ?? []).map((h) => `${h.platform}: @${h.username}`).join(", ");
  return [
    "# Project brief (this overrides the generic brand voice where they differ)",
    p.name ? `Project: ${p.name}` : "",
    handles ? `Social handles: ${handles}` : "",
    p.brief ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Run a skill on some input and return its JSON result. */
export async function runSkill(name: string, input: unknown, project?: ProjectContext) {
  const skill = await getSkill(name);
  const included = await Promise.all(skill.include.map(getSkill));

  const system = [
    ...included.map((s) => s.instructions),
    projectSection(project),
    skill.instructions,
    skill.output ? `Reply ONLY with a JSON object of this shape: ${skill.output}` : "Reply ONLY with a JSON object.",
  ]
    .filter(Boolean)
    .join("\n\n---\n\n");

  return generateJSON(system, typeof input === "string" ? input : JSON.stringify(input));
}
