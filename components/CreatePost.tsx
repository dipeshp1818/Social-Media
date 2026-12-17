"use client";
import { useEffect, useMemo, useState } from "react";
import { api, Hashtags, Slide } from "./api";
import ProjectPicker from "./ProjectPicker";
import { Project, projectContext } from "./projects";
import type { PostSeed } from "./Ideas";
import { designUrl, THEMES } from "@/lib/themes";

type Props = {
  seed?: PostSeed | null;
  projects: Project[];
  projectId: string;
  onProjectChange: (id: string) => void;
};

export default function CreatePost({ seed, projects, projectId, onProjectChange }: Props) {
  const project = projects.find((p) => p.id === projectId) ?? null;
  const ctx = projectContext(project);
  const [topic, setTopic] = useState(seed?.topic ?? "");
  const [format, setFormat] = useState<"single" | "carousel">("carousel");
  const [slideCount, setSlideCount] = useState(6);
  const [language, setLanguage] = useState("English");
  const [niche, setNiche] = useState("");

  const [caption, setCaption] = useState("");
  const [slides, setSlides] = useState<Slide[]>([]);
  const [tags, setTags] = useState<Hashtags>({});
  const [off, setOff] = useState<Set<string>>(new Set());
  const [canvaImages, setCanvaImages] = useState<string[]>([]);
  const [designMode, setDesignMode] = useState<"none" | "free" | "canva">("none");
  const [theme, setTheme] = useState("brand");
  const [when, setWhen] = useState("");

  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err" | "info"; text: string } | null>(null);

  // Load an idea or calendar draft sent from another screen.
  useEffect(() => {
    if (!seed) return;
    setTopic(seed.topic);
    setFormat(seed.format === "carousel" ? "carousel" : "single");
    setDesignMode("none");
    setCanvaImages([]);
    setMsg(null);
    if (seed.draft) {
      setCaption(seed.draft.caption);
      setSlides(seed.draft.slides.length ? seed.draft.slides : [{ title: seed.topic, body: "" }]);
      setTags({ broad: seed.draft.hashtags });
      setOff(new Set());
    } else {
      setCaption("");
      setSlides([]);
      setTags({});
    }
  }, [seed?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeTags = useMemo(
    () =>
      [...(tags.broad ?? []), ...(tags.medium ?? []), ...(tags.niche ?? []), ...(tags.local ?? [])]
        .filter((t) => !off.has(t))
        .slice(0, 30),
    [tags, off]
  );

  async function run<T>(label: string, fn: () => Promise<T>) {
    setBusy(label);
    setMsg(null);
    try {
      return await fn();
    } catch (e: any) {
      setMsg({ kind: "err", text: e.message });
    } finally {
      setBusy("");
    }
  }

  const generate = () =>
    run("generate", async () => {
      const n = format === "single" ? 1 : slideCount;
      const [c, s, h] = await Promise.all([
        api("/api/skills/caption-writer", { topic, language, slides: n, project: ctx }),
        api("/api/skills/carousel-planner", { topic, language, slides: n, project: ctx }),
        api("/api/skills/hashtag-researcher", { topic, niche: niche || undefined, project: ctx }),
      ]);
      setCaption(c.caption ?? "");
      setSlides((s.slides ?? []).slice(0, n));
      setTags(h);
      setOff(new Set());
      setCanvaImages([]);
      setDesignMode("none");
    });

  const igHandle = project?.handles.find((h) => h.platform === "instagram")?.username ?? "";
  const images =
    designMode === "free" ? slides.map((s, i) => designUrl(s, i, slides.length, theme, igHandle)) : designMode === "canva" ? canvaImages : [];

  /** Free designs are drawn on demand; before publishing they're uploaded so Instagram can fetch them. */
  async function ensurePublic(): Promise<string[]> {
    if (designMode !== "free") return canvaImages;
    const r = await api("/api/design/publish", { slides, theme, handle: igHandle });
    setCanvaImages(r.urls);
    setDesignMode("canva");
    return r.urls;
  }

  const designFree = () => {
    setDesignMode("free");
    setMsg({ kind: "ok", text: "Designed for free. Edit the slide text or theme and the images update." });
  };

  const design = () =>
    run("design", async () => {
      const urls: string[] = [];
      for (const sl of slides) {
        const d = await api("/api/canva/autofill", { data: { title: sl.title, body: sl.body } });
        urls.push(...d.urls);
      }
      setCanvaImages(urls);
      setDesignMode("canva");
      setMsg({ kind: "ok", text: `Designed ${urls.length} image${urls.length === 1 ? "" : "s"} in Canva.` });
    });

  const publish = () =>
    run("publish", async () => {
      if (!confirm("Publish this post to Instagram now?")) return;
      const urls = await ensurePublic();
      const r = await api("/api/instagram/publish", { imageUrls: urls, caption, hashtags: activeTags });
      setMsg({ kind: "ok", text: `Published to Instagram (media ID ${r.id}).` });
    });

  const save = (scheduled: boolean) =>
    run(scheduled ? "schedule" : "draft", async () => {
      const urls = images.length ? await ensurePublic() : [];
      await api("/api/posts", {
        project_id: project && /^[0-9a-f-]{36}$/i.test(project.id) ? project.id : null,
        topic,
        caption,
        hashtags: activeTags,
        image_urls: urls,
        scheduled_at: scheduled && when ? new Date(when).toISOString() : null,
      });
      setMsg({
        kind: "ok",
        text: scheduled
          ? `Scheduled for ${new Date(when).toLocaleString()}. It goes out at the next daily run (9:00 AM IST) after that time.`
          : "Saved as a draft.",
      });
    });

  const toggle = (t: string) =>
    setOff((prev) => {
      const next = new Set(prev);
      next.has(t) ? next.delete(t) : next.add(t);
      return next;
    });

  const igName = project?.handles.find((h) => h.platform === "instagram")?.username ?? "your_brand";
  const spin = (label: string) => (busy === label ? <span className="spinner" /> : null);
  const hasContent = !!caption;

  return (
    <>
      <div className="page-head">
        <h1>Create post</h1>
        <p>Describe the post. AI writes the caption, slide text and hashtags; Canva designs it; you approve and publish.</p>
      </div>

      <div className="grid-2">
        <div>
          <div className="card">
            <h2>1. Brief</h2>
            <ProjectPicker projects={projects} value={projectId} onChange={onProjectChange} />
            <div className="field">
              <label>What is the post about?</label>
              <textarea
                className="textarea"
                style={{ minHeight: 90 }}
                placeholder="e.g. 5 monsoon skincare tips for oily skin"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Format</label>
              <div className="seg">
                <button className={format === "single" ? "on" : ""} onClick={() => setFormat("single")}>Single image</button>
                <button className={format === "carousel" ? "on" : ""} onClick={() => setFormat("carousel")}>Carousel</button>
              </div>
            </div>
            <div className="row">
              {format === "carousel" && (
                <div className="field">
                  <label>Slides</label>
                  <select className="select" value={slideCount} onChange={(e) => setSlideCount(+e.target.value)}>
                    {Array.from({ length: 9 }, (_, i) => i + 2).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="field">
                <label>Language</label>
                <select className="select" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Hinglish</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label>Niche / city (optional)</label>
              <input className="input" placeholder="e.g. skincare, Mumbai" value={niche} onChange={(e) => setNiche(e.target.value)} />
              <span className="hint">Helps the hashtag skill pick niche and local tags.</span>
            </div>
            <button className="btn primary block" disabled={!topic.trim() || !!busy} onClick={generate}>
              {spin("generate")} {hasContent ? "Regenerate" : "Generate with AI"}
            </button>
          </div>

          {hasContent && (
            <div className="card">
              <h2>3. Publish</h2>
              <div className="field">
                <label>Design theme</label>
                <div className="swatches">
                  {Object.entries(THEMES).map(([id, t]) => (
                    <button
                      key={id}
                      title={t.label}
                      className={`swatch ${theme === id ? "on" : ""}`}
                      style={{ background: t.bg }}
                      onClick={() => setTheme(id)}
                    />
                  ))}
                </div>
              </div>
              <div className="actions" style={{ marginTop: 0, marginBottom: 14 }}>
                <button className="btn" style={{ flex: 1 }} disabled={!!busy || !slides.length} onClick={designFree}>
                  🖌️ Design (free)
                </button>
                <button className="btn" style={{ flex: 1 }} disabled={!!busy || !slides.length} onClick={design}>
                  {spin("design")} 🎨 Canva
                </button>
              </div>
              <button className="btn primary block" disabled={!!busy || !images.length} onClick={publish}>
                {spin("publish")} Publish to Instagram now
              </button>
              <div className="field" style={{ marginTop: 16 }}>
                <label>Or schedule</label>
                <input className="input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
              </div>
              <div className="actions">
                <button className="btn" disabled={!!busy || !when || !images.length} onClick={() => save(true)}>
                  {spin("schedule")} Schedule
                </button>
                <button className="btn" disabled={!!busy} onClick={() => save(false)}>
                  {spin("draft")} Save draft
                </button>
              </div>
              {!images.length && <p className="hint muted" style={{ fontSize: 12, marginBottom: 0 }}>Design the images first to publish or schedule.</p>}
            </div>
          )}
        </div>

        <div>
          {msg && <div className={`notice ${msg.kind}`}>{msg.text}</div>}

          {!hasContent ? (
            <div className="card empty">
              <div className="big">✨</div>
              Your caption, slides and hashtags will appear here.
            </div>
          ) : (
            <>
              <div className="card">
                <h2>2. Review & edit</h2>
                <div className="chip-group-label">{format === "single" ? "Image" : `Slides (${slides.length})`}</div>
                <div className="slides">
                  {images.length
                    ? images.map((u, i) => (
                        <div className="slide img" key={u}>
                          <img src={u} alt={`Slide ${i + 1}`} />
                        </div>
                      ))
                    : slides.map((s, i) => (
                        <div className="slide" key={i}>
                          <span className="n">{i + 1}/{slides.length}</span>
                          <div>
                            <input
                              className="input"
                              style={{ background: "rgba(255,255,255,.15)", border: 0, color: "#fff", fontWeight: 700, padding: "4px 6px", marginBottom: 6 }}
                              value={s.title}
                              onChange={(e) => setSlides(slides.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                            />
                            <textarea
                              className="textarea"
                              style={{ background: "rgba(255,255,255,.15)", border: 0, color: "#fff", minHeight: 70, padding: "4px 6px", fontSize: 12 }}
                              value={s.body}
                              onChange={(e) => setSlides(slides.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))}
                            />
                          </div>
                        </div>
                      ))}
                </div>

                <div className="field" style={{ marginTop: 18 }}>
                  <label>Caption <span className="muted" style={{ fontWeight: 400 }}>({caption.length} / 2,200)</span></label>
                  <textarea className="textarea" style={{ minHeight: 170 }} value={caption} onChange={(e) => setCaption(e.target.value)} />
                </div>

                <label style={{ fontSize: 13, fontWeight: 600 }}>
                  Hashtags <span className="muted" style={{ fontWeight: 400 }}>({activeTags.length} selected — tap to remove)</span>
                </label>
                {(["broad", "medium", "niche", "local"] as const).map((g) =>
                  tags[g]?.length ? (
                    <div key={g}>
                      <div className="chip-group-label">{g}</div>
                      <div className="chips">
                        {tags[g]!.map((t) => (
                          <span key={t} className={`chip ${off.has(t) ? "off" : ""}`} onClick={() => toggle(t)}>
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null
                )}
              </div>

              <div className="card">
                <h2>Instagram preview</h2>
                <div className="ig">
                  <div className="ig-head"><div className="ig-avatar" /> {igName}</div>
                  <div className="slide" style={{ borderRadius: 0, aspectRatio: "1", padding: images[0] ? 0 : 22 }}>
                    {images[0] ? (
                      <img src={images[0]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <>
                        <span className="n">{slides.length > 1 ? `1/${slides.length}` : ""}</span>
                        <div><b style={{ fontSize: 22 }}>{slides[0]?.title}</b><div style={{ marginTop: 8 }}>{slides[0]?.body}</div></div>
                      </>
                    )}
                  </div>
                  <div className="ig-body">
                    <b>{igName}</b> {caption}
                    {"\n\n"}
                    <span className="ig-tags">{activeTags.map((t) => `#${t}`).join(" ")}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
