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
