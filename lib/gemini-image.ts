// Image generation with Google's Gemini image models ("Nano Banana").
// Uses the same GEMINI_API_KEY. Tries the models in order until one works.

const DEFAULT_MODELS = ["gemini-3.1-flash-lite-image", "gemini-3.1-flash-image", "gemini-2.5-flash-image"];

export type GeneratedImage = { dataUrl: string; model: string };

export async function generateImage(prompt: string, aspectRatio = "1:1"): Promise<GeneratedImage> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Add GEMINI_API_KEY first (Connections).");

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
      "Google's free tier doesn't include Gemini image generation for this key (quota is 0). Use “Upload photo” (free) — e.g. make the image in the Gemini app and upload it — or turn on billing in AI Studio to use Nano Banana here."
    );
  throw new Error("Couldn't generate an image. " + errors.join(" | "));
}

/** Turns a post into a photo prompt. The text is added by our designer, so the photo must have none. */
export function photoPrompt(opts: { topic: string; slideTitle?: string; brief?: string; style?: string }) {
  return [
    `Create a high-quality, realistic Instagram photo for this post: "${opts.slideTitle || opts.topic}".`,
    opts.topic && opts.slideTitle ? `Post topic: ${opts.topic}.` : "",
    opts.brief ? `About the business: ${opts.brief.slice(0, 600)}` : "",
    `Style: ${opts.style || "professional food/product photography, natural light, appetising, vibrant but realistic colours, shallow depth of field"}.`,
    "Square 1:1 composition with the main subject in the upper two-thirds and calmer space at the bottom for a headline.",
    "IMPORTANT: no text, no letters, no words, no logos, no watermarks anywhere in the image.",
  ]
    .filter(Boolean)
    .join("\n");
}
