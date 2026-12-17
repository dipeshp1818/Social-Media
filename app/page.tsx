"use client";
import { useState } from "react";

export default function Home() {
  const [topic, setTopic] = useState("");
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  async function call(path: string, body: unknown) {
    const r = await fetch(path, { method: "POST", body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error ?? "Request failed");
    return j;
  }

  async function generate() {
    setBusy("Writing caption & hashtags…");
    setMsg("");
    try {
      const [c, h] = await Promise.all([
        call("/api/caption", { topic }),
        call("/api/hashtags", { topic }),
      ]);
      setCaption(c.caption ?? "");
      setTags([...(h.broad ?? []), ...(h.medium ?? []), ...(h.niche ?? []), ...(h.local ?? [])].slice(0, 30));
      setBusy("Designing in Canva…");
      const d = await call("/api/canva/autofill", {
        data: { title: c.slides?.[0]?.title ?? topic, body: c.slides?.[0]?.body ?? "" },
      });
      setImages(d.urls);
    } catch (e: any) {
      setMsg(e.message);
    }
    setBusy("");
  }

  async function publish() {
    setBusy("Publishing to Instagram…");
    try {
      const r = await call("/api/instagram/publish", { imageUrls: images, caption, hashtags: tags });
      setMsg(`Published! Media ID ${r.id}`);
    } catch (e: any) {
      setMsg(e.message);
    }
    setBusy("");
  }

  const box = { width: "100%", padding: 10, fontSize: 15, boxSizing: "border-box" as const };

  return (
    <main style={{ maxWidth: 720, margin: "40px auto", padding: 20 }}>
      <h1>Social Media Manager</h1>
      <input style={box} placeholder="What's the post about?" value={topic} onChange={(e) => setTopic(e.target.value)} />
      <button onClick={generate} disabled={!topic || !!busy} style={{ marginTop: 10, padding: "10px 18px" }}>
        Generate post
      </button>

      {images.length > 0 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 20 }}>
          {images.map((u) => <img key={u} src={u} alt="" style={{ height: 220, borderRadius: 8 }} />)}
        </div>
      )}
      {caption && (
        <>
          <h3>Caption</h3>
          <textarea style={{ ...box, height: 160 }} value={caption} onChange={(e) => setCaption(e.target.value)} />
          <h3>Hashtags ({tags.length})</h3>
          <textarea style={{ ...box, height: 80 }} value={tags.join(" ")} onChange={(e) => setTags(e.target.value.split(/\s+/).filter(Boolean))} />
          <button onClick={publish} disabled={!images.length || !!busy} style={{ marginTop: 10, padding: "10px 18px" }}>
            Approve & publish
          </button>
        </>
      )}
      {busy && <p>{busy}</p>}
      {msg && <p>{msg}</p>}
    </main>
  );
}
