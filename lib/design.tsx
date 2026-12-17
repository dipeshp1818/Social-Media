import { ImageResponse } from "next/og";
import fs from "node:fs/promises";
import path from "node:path";
import { THEMES, ThemeId } from "./themes";

// Free fonts (SIL Open Font License) bundled in /assets/fonts.
const FONT_DIR = path.join(process.cwd(), "assets", "fonts");
let fontsP: Promise<{ name: string; data: ArrayBuffer; weight: 400 | 800 | 700; style: "normal" }[]> | null = null;
function loadFonts() {
  fontsP ??= Promise.all(
    [
      ["Poppins", "poppins-latin-400-normal.woff", 400],
      ["Poppins", "poppins-latin-800-normal.woff", 800],
      ["Noto Devanagari", "noto-sans-devanagari-devanagari-400-normal.woff", 400],
      ["Noto Devanagari", "noto-sans-devanagari-devanagari-700-normal.woff", 700],
    ].map(async ([name, file, weight]) => {
      const buf = await fs.readFile(path.join(FONT_DIR, file as string));
      return { name: name as string, data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, weight: weight as 400 | 800 | 700, style: "normal" as const };
    })
  );
  return fontsP;
}

export type RenderInput = {
  title: string;
  body?: string;
  n: number;
  total: number;
  theme: string;
  handle?: string;
  bg?: string;
  layout?: "overlay" | "split";
};

/** Images should carry a headline, not an article: keep the first sentence(s) up to ~120 characters. */
function shortBody(body: string, max = 120) {
  const b = body.trim();
  if (b.length <= max) return b;
  const sentences = b.match(/[^.!?]+[.!?]+/g) ?? [];
  let out = "";
  for (const sen of sentences) {
    if ((out + sen).trim().length > max) break;
    out += sen;
  }
  if (out.trim()) return out.trim();
  return b.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

/** Draws one 1080×1080 post image. Free, no external service. */
export async function renderSlide(input: RenderInput) {
  if (input.bg) return input.layout === "split" ? renderSplitSlide(input) : renderPhotoSlide(input);
  const { title, n, total, theme, handle } = input;
  const body = shortBody(input.body ?? "");
  const t = THEMES[(theme as ThemeId) in THEMES ? (theme as ThemeId) : "brand"];
  const cover = n === 1;
  const len = title.length;
  const titleSize = cover ? (len > 60 ? 74 : len > 35 ? 92 : 112) : len > 50 ? 62 : 76;
  const bodySize = body.length > 160 ? 34 : body.length > 90 ? 40 : 46;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 90,
          background: t.bg,
          color: t.text,
          fontFamily: "Poppins, 'Noto Devanagari'",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: t.sub }}>
          <span>{handle ? `@${handle}` : ""}</span>
          <span>{total > 1 ? `${n}/${total}` : ""}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <div style={{ width: 120, height: 10, borderRadius: 6, background: t.accent }} />
          <div style={{ fontSize: titleSize, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1 }}>{title}</div>
          {body ? <div style={{ fontSize: bodySize, lineHeight: 1.35, color: t.sub }}>{body}</div> : null}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 30, color: t.accent, fontWeight: 700 }}>
          {total > 1 && n < total ? "Swipe for more" : total > 1 ? "Save this post" : ""}
        </div>
      </div>
    ),
    { width: 1080, height: 1080, fonts: await loadFonts() }
  );
}

/** Photo layout: full-bleed photo, dark fade at the bottom, headline on top. */
async function renderPhotoSlide({ title, body: rawBody = "", n, total, theme, handle, bg }: RenderInput) {
  const body = shortBody(rawBody, 110);
  const t = THEMES[(theme as ThemeId) in THEMES ? (theme as ThemeId) : "brand"];
  const len = title.length;
  const titleSize = len > 60 ? 62 : len > 35 ? 74 : 88;
  const bodySize = body.length > 140 ? 30 : 36;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Poppins, 'Noto Devanagari'", color: "#fff" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} width={1080} height={1080} style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 1080, objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1080,
            height: 1080,
            background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.82) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 1080, padding: 80, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "rgba(255,255,255,0.92)" }}>
            <span>{handle ? `@${handle}` : ""}</span>
            <span>{total > 1 ? `${n}/${total}` : ""}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ width: 110, height: 10, borderRadius: 6, background: t.accent }} />
            <div style={{ fontSize: titleSize, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{title}</div>
            {body ? <div style={{ fontSize: bodySize, lineHeight: 1.35, color: "rgba(255,255,255,0.9)" }}>{body}</div> : null}
            <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 28, fontWeight: 800, color: t.accent }}>
              {total > 1 && n < total ? "Swipe for more" : total > 1 ? "Save this post" : ""}
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1080, fonts: await loadFonts() }
  );
}

/** Split layout: photo on top, headline in a solid brand-colour band below. Best for food and products. */
async function renderSplitSlide({ title, body: rawBody = "", n, total, theme, handle, bg }: RenderInput) {
  const body = shortBody(rawBody, 100);
  const t = THEMES[(theme as ThemeId) in THEMES ? (theme as ThemeId) : "brand"];
  const len = title.length;
  const titleSize = len > 55 ? 50 : len > 32 ? 58 : 68;
  const photoH = body ? 650 : 720;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", fontFamily: "Poppins, 'Noto Devanagari'", background: t.bg }}>
        <div style={{ display: "flex", position: "relative", width: 1080, height: photoH, overflow: "hidden", flexShrink: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bg} width={1080} height={1080} style={{ position: "absolute", top: (photoH - 1080) / 2, left: 0, width: 1080, height: 1080, objectFit: "cover" }} />
          {total > 1 ? (
            <div style={{ position: "absolute", top: 36, right: 40, display: "flex", padding: "8px 18px", borderRadius: 40, background: "rgba(0,0,0,0.45)", color: "#fff", fontSize: 26 }}>
              {`${n}/${total}`}
            </div>
          ) : null}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "36px 70px", color: t.text, gap: 14 }}>
          <div style={{ fontSize: titleSize, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{title}</div>
          {body ? <div style={{ fontSize: 30, lineHeight: 1.35, color: t.sub }}>{body}</div> : null}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, marginTop: 6 }}>
            <span style={{ color: t.sub }}>{handle ? `@${handle}` : ""}</span>
            <span style={{ color: t.accent, fontWeight: 800 }}>{total > 1 && n < total ? "Swipe for more" : total > 1 ? "Save this post" : ""}</span>
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1080, fonts: await loadFonts() }
  );
}
