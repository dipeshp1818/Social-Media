// Colour themes for the free built-in post designer.
export const THEMES = {
  brand: { label: "Pink & purple", bg: "linear-gradient(135deg, #d6286e 0%, #7b3fe4 100%)", text: "#ffffff", accent: "#ffe27a", sub: "rgba(255,255,255,0.85)" },
  midnight: { label: "Midnight", bg: "linear-gradient(160deg, #0f172a 0%, #1e3a8a 100%)", text: "#ffffff", accent: "#7dd3fc", sub: "rgba(255,255,255,0.8)" },
  sunset: { label: "Sunset", bg: "linear-gradient(135deg, #f97316 0%, #db2777 100%)", text: "#ffffff", accent: "#fff3c4", sub: "rgba(255,255,255,0.88)" },
  forest: { label: "Forest", bg: "linear-gradient(160deg, #064e3b 0%, #10b981 100%)", text: "#ffffff", accent: "#d9f99d", sub: "rgba(255,255,255,0.85)" },
  cream: { label: "Cream", bg: "linear-gradient(160deg, #fdf6ec 0%, #f5e6d0 100%)", text: "#2b2118", accent: "#c2410c", sub: "#5b4a3a" },
  mono: { label: "Black & white", bg: "linear-gradient(160deg, #111111 0%, #2a2a2a 100%)", text: "#ffffff", accent: "#facc15", sub: "rgba(255,255,255,0.78)" },
} as const;

export type ThemeId = keyof typeof THEMES;

export type DesignSlide = { title: string; body?: string };

export function designUrl(s: DesignSlide, i: number, total: number, theme: string, handle?: string) {
  const q = new URLSearchParams({
    title: s.title ?? "",
    body: s.body ?? "",
    n: String(i + 1),
    total: String(total),
    theme,
    handle: handle ?? "",
  });
  return `/api/design?${q}`;
}
