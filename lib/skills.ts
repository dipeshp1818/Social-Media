// Skills: reusable instruction files in /skills/<name>/SKILL.md.
// Each file has a small header (name, description, include, output) and the instructions below it.
// Add a new skill by adding a new folder with a SKILL.md — no code changes needed.

import fs from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";

const SKILLS_DIR = path.join(process.cwd(), "skills");

export type Skill = {
  name: string;
  description: string;
  include: string[];
  output?: string;
  model?: string;
  instructions: string;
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
    model: meta.model,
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

let client: OpenAI | null = null;
const ai = () => (client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY }));

/** Run a skill on some input and return its JSON result. */
export async function runSkill(name: string, input: unknown) {
  const skill = await getSkill(name);
  const included = await Promise.all(skill.include.map(getSkill));

  const system = [
    ...included.map((s) => s.instructions),
    skill.instructions,
    skill.output ? `Output JSON shape: ${skill.output}` : "",
  ]
    .filter(Boolean)
    .join("\n\n---\n\n");

  const res = await ai().chat.completions.create({
    model: skill.model || process.env.OPENAI_MODEL || "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: typeof input === "string" ? input : JSON.stringify(input) },
    ],
  });
  return JSON.parse(res.choices[0].message.content ?? "{}");
}
