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

// Free Gemini models to fall back to when one is busy or rate-limited.
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function gemini(system: string, user: string) {
  const preferred = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const models = Array.from(new Set([preferred, ...FALLBACK_MODELS]));
  const deadline = Date.now() + 45_000; // stay inside the 60s function limit
  let lastError = "";
  let sawLimit = false;

  for (const model of models) {
    // Up to 2 tries per model for temporary "high demand" errors.
    for (let attempt = 0; attempt < 2; attempt++) {
      if (Date.now() > deadline) break;
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.8 },
        }),
      });
      const json: any = await res.json().catch(() => ({}));
      if (res.ok) {
        const parts = json?.candidates?.[0]?.content?.parts ?? [];
        const text = parts.map((p: any) => p.text ?? "").join("");
        if (text) return text;
        lastError = `empty answer from ${model}`;
        break;
      }
      const msg: string = json?.error?.message ?? `HTTP ${res.status}`;
      lastError = msg;
      if (res.status === 400 && /api key/i.test(msg)) throw new Error(`Gemini: ${msg}`); // bad key: don't retry
      const busy = res.status === 503 || res.status === 500 || /high demand|overloaded|unavailable/i.test(msg);
      const limited = res.status === 429 || /quota|rate limit/i.test(msg);
      if (limited) sawLimit = true;
      if (busy && attempt === 0) {
        await sleep(1500);
        continue; // retry same model once
      }
      break; // try the next model (busy again, limited, or model not available)
    }
  }
  if (sawLimit) throw new Error("Gemini free limit reached for now — try again in a minute. (" + lastError + ")");
  throw new Error("Gemini is very busy right now — please try again in a minute. (" + lastError + ")");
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
