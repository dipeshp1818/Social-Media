// One place that talks to the AI.
// Default: Google Gemini (free tier via a Google AI Studio key).
// Optional: OpenAI (ChatGPT API, paid) if only OPENAI_API_KEY is set, or AI_PROVIDER=openai.

import OpenAI from "openai";

export type Provider = "gemini" | "openai";

export function activeProvider(): Provider | null {
  const forced = process.env.AI_PROVIDER as Provider | undefined;
  if (forced === "openai" && process.env.OPENAI_API_KEY) return "openai";
  if (forced === "gemini" && process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.OPENAI_API_KEY) return "openai";
  return null;
}

/** Ask the AI for a JSON object. */
export async function generateJSON(system: string, user: string): Promise<any> {
  const provider = activeProvider();
  if (!provider)
    throw new Error("No AI connected. Add GEMINI_API_KEY (free from Google AI Studio) in Vercel → Settings → Environment Variables.");
  const text = provider === "gemini" ? await gemini(system, user) : await openai(system, user);
  return parseJSON(text);
}

async function gemini(system: string, user: string) {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.8 },
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    const msg = json?.error?.message ?? `Gemini error ${res.status}`;
    if (res.status === 429) throw new Error(`Gemini free limit reached for now — try again in a minute. (${msg})`);
    throw new Error(`Gemini: ${msg}`);
  }
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  return parts.map((p: any) => p.text ?? "").join("");
}

let oa: OpenAI | null = null;
async function openai(system: string, user: string) {
  oa ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const res = await oa.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  return res.choices[0].message.content ?? "{}";
}

function parseJSON(text: string) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error("The AI returned an unreadable answer. Please try again.");
  }
}
