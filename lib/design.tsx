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

export type RenderInput = { title: string; body?: string; n: number; total: number; theme: string; handle?: string };

/** Draws one 1080×1080 post image. Free, no external service. */
export async function renderSlide({ title, body = "", n, total, theme, handle }: RenderInput) {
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
