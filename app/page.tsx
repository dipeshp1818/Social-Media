"use client";
import { useState } from "react";
import CreatePost from "@/components/CreatePost";
import Calendar from "@/components/Calendar";
import AdCopy from "@/components/AdCopy";
import Skills from "@/components/Skills";
import Posts from "@/components/Posts";
import Settings from "@/components/Settings";

const tabs = [
  { id: "create", label: "Create post", icon: "✨" },
  { id: "calendar", label: "Calendar", icon: "📅" },
  { id: "posts", label: "Posts", icon: "🗂️" },
  { id: "ads", label: "Meta ads", icon: "📣" },
  { id: "skills", label: "Skills", icon: "🧠" },
  { id: "settings", label: "Connections", icon: "🔌" },
] as const;

type Tab = (typeof tabs)[number]["id"];

export default function Home() {
  const [tab, setTab] = useState<Tab>("create");
  const [seedTopic, setSeedTopic] = useState("");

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
        {/* Create stays mounted so a draft isn't lost when switching tabs */}
        <div style={{ display: tab === "create" ? "block" : "none" }}>
          <CreatePost initialTopic={seedTopic} />
        </div>
        {tab === "calendar" && (
          <Calendar
            onCreate={(topic) => {
              setSeedTopic(topic);
              setTab("create");
            }}
          />
        )}
        {tab === "posts" && <Posts />}
        {tab === "ads" && <AdCopy />}
        {tab === "skills" && <Skills />}
        {tab === "settings" && <Settings />}
      </main>
    </div>
  );
}
