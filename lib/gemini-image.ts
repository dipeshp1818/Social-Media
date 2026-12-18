// Image generation with Google's Gemini image models ("Nano Banana").
// Uses the same GEMINI_API_KEY. Tries the models in order until one works.

const DEFAULT_MODELS = ["gemini-3.1-flash-lite-image", "gemini-3.1-flash-image", "gemini-2.5-flash-image"];

export type GeneratedImage = { dataUrl: string; model: string };

export const cloudflareConnected = () => !!process.env.CLOUDFLARE_ACCOUNT_ID && !!process.env.CLOUDFLARE_API_TOKEN;

/** Free AI images: Cloudflare Workers AI (FLUX.1 schnell), 10,000 free neurons a day, no card needed. */
async function cloudflareImage(prompt: string): Promise<GeneratedImage> {
  const model = process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell";
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${model}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: prompt.slice(0, 2000), steps: 6 }),
  });
  const json: any = await res.json().catch(() => ({}));
  const img = json?.result?.image;
  if (!res.ok || !img) {
    const msg = json?.errors?.[0]?.message ?? `HTTP ${res.status}`;
    if (res.status === 429 || /neuron|limit|quota/i.test(msg)) throw new Error("Today's free Cloudflare image allowance is used up — it resets at 5:30 AM IST. Use 📋 Prompt + paste for now.");
    if (res.status === 401 || res.status === 403) throw new Error("Cloudflare rejected the token. Check CLOUDFLARE_API_TOKEN has the “Workers AI” permission.");
    throw new Error(`Cloudflare: ${msg}`);
  }
  return { dataUrl: `data:image/jpeg;base64,${img}`, model: "FLUX (Cloudflare, free)" };
}

export async function generateImage(prompt: string, aspectRatio = "1:1"): Promise<GeneratedImage> {
  if (cloudflareConnected() && process.env.IMAGE_PROVIDER !== "gemini") return cloudflareImage(prompt);
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Connect Cloudflare (free) in Connections to create AI photos.");

  const models = process.env.GEMINI_IMAGE_MODEL ? [process.env.GEMINI_IMAGE_MODEL, ...DEFAULT_MODELS] : DEFAULT_MODELS;
  const errors: string[] = [];
  let quotaBlocked = false;

  for (const model of Array.from(new Set(models))) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio } },
      }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = json?.error?.message ?? `HTTP ${res.status}`;
      if (res.status === 429 || /quota|limit/i.test(msg)) quotaBlocked = true;
      errors.push(`${model}: ${msg.slice(0, 160)}`);
      continue;
    }
    const part = (json?.candidates?.[0]?.content?.parts ?? []).find((p: any) => p.inlineData?.data);
    if (part) return { dataUrl: `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}`, model };
    errors.push(`${model}: no image returned${json?.candidates?.[0]?.finishReason ? ` (${json.candidates[0].finishReason})` : ""}`);
  }

  if (quotaBlocked)
    throw new Error(
      "Google's free tier has no image quota for this key. Connect Cloudflare (free, see Connections) for automatic AI photos — or use 📋 Prompt, make the image in the Gemini app and paste it here (Ctrl+V)."
    );
  throw new Error("Couldn't generate an image. " + errors.join(" | "));
}

export { photoPrompt } from "./prompts";
