"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

type Post = {
  id: string;
  topic: string;
  caption: string;
  status: string;
  scheduled_at: string | null;
  image_urls: string[];
  error: string | null;
  created_at: string;
};

const badge: Record<string, string> = { published: "ok", approved: "warn", failed: "err" };
const label: Record<string, string> = { approved: "scheduled" };

export default function Posts() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Post[]>("/api/posts").then(setPosts).catch((e) => setErr(e.message));
  }, []);

  return (
    <>
      <div className="page-head">
        <h1>Posts</h1>
        <p>Drafts, scheduled and published posts. Scheduled posts go out at the daily run (9:00 AM IST).</p>
      </div>
      <div className="card">
        {err && <div className="notice err">{err}</div>}
        {!err && posts === null && <div className="empty">Loading…</div>}
        {posts && !posts.length && <div className="empty"><div className="big">🗂️</div>No posts yet. Create one to get started.</div>}
        {posts && posts.length > 0 && (
          <table className="table">
            <thead>
              <tr><th /><th>Post</th><th>Status</th><th>Scheduled</th></tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td style={{ width: 64 }}>
                    {p.image_urls?.[0] ? (
                      <img src={p.image_urls[0]} alt="" style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 8 }} />
                    ) : (
                      <div className="slide" style={{ width: 52, height: 52, padding: 0 }} />
                    )}
                  </td>
                  <td>
                    <b>{p.topic}</b>
                    <div className="muted" style={{ fontSize: 13 }}>{p.caption?.slice(0, 120)}{p.caption?.length > 120 ? "…" : ""}</div>
                    {p.error && <div style={{ color: "var(--err)", fontSize: 12 }}>{p.error}</div>}
                  </td>
                  <td><span className={`badge ${badge[p.status] ?? ""}`}>{label[p.status] ?? p.status}</span></td>
                  <td style={{ whiteSpace: "nowrap" }}>{p.scheduled_at ? new Date(p.scheduled_at).toLocaleString("en-IN") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
