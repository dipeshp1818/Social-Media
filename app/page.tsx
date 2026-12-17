"use client";
import { useEffect, useState } from "react";
import Projects from "@/components/Projects";
import CreatePost from "@/components/CreatePost";
import Calendar from "@/components/Calendar";
import Ideas, { PostSeed } from "@/components/Ideas";
import AdCopy from "@/components/AdCopy";
import Skills from "@/components/Skills";
import Posts from "@/components/Posts";
import Settings from "@/components/Settings";
import { useProjects } from "@/components/projects";

const tabs = [
  { id: "projects", label: "Projects", icon: "📁" },
  { id: "ideas", label: "Ideas", icon: "💡" },
  { id: "create", label: "Create post", icon: "✨" },
  { id: "calendar", label: "Calendar", icon: "📅" },
  { id: "posts", label: "Posts", icon: "🗂️" },
  { id: "ads", label: "Meta ads", icon: "📣" },
  { id: "skills", label: "Skills", icon: "🧠" },
  { id: "settings", label: "Connections", icon: "🔌" },
] as const;

type Tab = (typeof tabs)[number]["id"];

export default function Home() {
  const store = useProjects();
  const [tab, setTab] = useState<Tab>("projects");
  const [seed, setSeed] = useState<PostSeed | null>(null);
  const [projectId, setProjectId] = useState("");

  // Default to the first project once projects load.
  useEffect(() => {
    if (!projectId && store.projects.length) setProjectId(store.projects[0].id);
    if (projectId && !store.projects.some((p) => p.id === projectId)) setProjectId(store.projects[0]?.id ?? "");
  }, [store.projects, projectId]);

  const pick = { projects: store.projects, projectId, onProjectChange: setProjectId };
  const openInCreate = (s: Omit<PostSeed, "nonce">) => {
    setSeed({ ...s, nonce: Date.now() });
    setTab("create");
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-mark">S</div>
          Social Media
        </div>
        {tabs.map((t) => (
          <button key={t.id} className={`nav-btn ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
        <div className="sidebar-foot">Instagram & Meta Ads, powered by AI</div>
      </aside>

      <main className="main">
        {tab === "projects" && (
          <Projects
            store={store}
            onUse={(id) => {
              setProjectId(id);
              setTab("create");
            }}
          />
        )}
        {/* Create stays mounted so a draft isn't lost when switching tabs */}
        <div style={{ display: tab === "create" ? "block" : "none" }}>
          <CreatePost seed={seed} {...pick} />
        </div>
        {tab === "ideas" && <Ideas {...pick} save={store.save} onCreatePost={openInCreate} />}
        {tab === "calendar" && <Calendar {...pick} save={store.save} onCreatePost={openInCreate} />}
        {tab === "posts" && <Posts />}
        {tab === "ads" && <AdCopy {...pick} />}
        {tab === "skills" && <Skills />}
        {tab === "settings" && <Settings />}
      </main>
    </div>
  );
}
