import { renderSlide } from "@/lib/design";

// GET /api/design?title=&body=&n=1&total=6&theme=brand&handle=  -> 1080×1080 PNG
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  return renderSlide({
    title: (q.get("title") ?? "").slice(0, 160),
    body: (q.get("body") ?? "").slice(0, 400),
    n: Number(q.get("n") ?? 1),
    total: Number(q.get("total") ?? 1),
    theme: q.get("theme") ?? "brand",
    handle: (q.get("handle") ?? "").slice(0, 40),
  });
}

// POST /api/design  body: { title, body, n, total, theme, handle, bg } -> PNG (used when a photo is attached)
export async function POST(req: Request) {
  const b = await req.json();
  return renderSlide({
    title: String(b.title ?? "").slice(0, 160),
    body: String(b.body ?? "").slice(0, 400),
    n: Number(b.n ?? 1),
    total: Number(b.total ?? 1),
    theme: b.theme ?? "brand",
    handle: String(b.handle ?? "").slice(0, 40),
    bg: typeof b.bg === "string" && b.bg.startsWith("data:image/") ? b.bg : undefined,
    layout: b.layout === "split" ? "split" : "overlay",
  });
}
