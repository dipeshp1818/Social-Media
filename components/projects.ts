"use client";
// Projects are saved in Supabase when it's connected; otherwise in this browser (localStorage),
// so the tool works from day one without a database.

import { useCallback, useEffect, useState } from "react";

export const PLATFORMS = [
  { id: "instagram", label: "Instagram", url: (u: string) => `https://instagram.com/${u}` },
  { id: "facebook", label: "Facebook", url: (u: string) => `https://facebook.com/${u}` },
  { id: "threads", label: "Threads", url: (u: string) => `https://threads.net/@${u}` },
  { id: "linkedin", label: "LinkedIn", url: (u: string) => `https://linkedin.com/in/${u}` },
  { id: "youtube", label: "YouTube", url: (u: string) => `https://youtube.com/@${u}` },
  { id: "x", label: "X (Twitter)", url: (u: string) => `https://x.com/${u}` },
  { id: "pinterest", label: "Pinterest", url: (u: string) => `https://pinterest.com/${u}` },
] as const;

export type Handle = { id: string; platform: string; username: string };

export type Review = {
  score?: number;
  summary?: string;
  audience?: string;
  brandVoice?: string;
  contentPillars?: string[];
  strengths?: string[];
  gaps?: string[];
  briefFeedback?: { missing?: string[]; improvedBrief?: string };
  handles?: { platform: string; username: string; score?: number; dataUsed?: string; bio?: string; content?: string; suggestions?: string[] }[];
  postingPlan?: { postsPerWeek?: number; formatMix?: string; bestTimes?: string };
  nextSteps?: string[];
};

export type Project = {
  id: string;
  name: string;
  brief: string;
  handles: Handle[];
  review: Review | null;
  reviewed_at: string | null;
  created_at?: string;
};

const KEY = "social-media.projects";
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

function readLocal(): Project[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
function writeLocal(list: Project[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}

/** Turn "@name", "instagram.com/name/" or a full URL into a plain username. */
export function cleanHandle(input: string) {
  let s = input.trim();
  try {
    if (/^https?:\/\//i.test(s) || /\.(com|net)\//i.test(s)) {
      const url = new URL(/^https?:/i.test(s) ? s : `https://${s}`);
      const parts = url.pathname.split("/").filter(Boolean);
      s = parts[0] === "in" || parts[0] === "company" ? parts[1] ?? "" : parts[0] ?? "";
    }
  } catch {
    /* not a URL */
  }
  return s.replace(/^@/, "").replace(/[/?#].*$/, "").trim();
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [mode, setMode] = useState<"db" | "local" | "loading">("loading");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/projects");
      if (r.status === 503) throw new Error("NO_DB");
      if (!r.ok) throw new Error((await r.json()).error);
      setProjects(await r.json());
      setMode("db");
    } catch {
      setProjects(readLocal());
      setMode("local");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(
    async (p: Partial<Project> & { name: string }): Promise<Project> => {
      const full: Project = {
        id: p.id ?? uid(),
        name: p.name,
        brief: p.brief ?? "",
        handles: p.handles ?? [],
        review: p.review ?? null,
        reviewed_at: p.reviewed_at ?? null,
        created_at: p.created_at ?? new Date().toISOString(),
      };
      if (mode === "db") {
        const r = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(full),
        });
        const saved = await r.json();
        if (!r.ok) throw new Error(saved.error);
        setProjects((list) => [...list.filter((x) => x.id !== saved.id), saved]);
        return saved;
      }
      const list = [...readLocal().filter((x) => x.id !== full.id), full];
      writeLocal(list);
      setProjects(list);
      return full;
    },
    [mode]
  );

  const remove = useCallback(
    async (id: string) => {
      if (mode === "db") await fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      else writeLocal(readLocal().filter((x) => x.id !== id));
      setProjects((list) => list.filter((x) => x.id !== id));
    },
    [mode]
  );

  return { projects, mode, save, remove, reload: load, newHandleId: uid };
}

/** What we send to the AI with every request for a project. */
export function projectContext(p?: Project | null) {
  if (!p) return undefined;
  return { name: p.name, brief: p.brief, handles: p.handles.map(({ platform, username }) => ({ platform, username })) };
}
