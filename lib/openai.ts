import OpenAI from "openai";

let client: OpenAI | null = null;
const openaiClient = () => (client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY }));


export type CaptionInput = {
  topic: string;
  brand?: string;
  tone?: string;
  language?: "English" | "Hindi" | "Hinglish";
  slides?: number;
};

export async function generateCaption(input: CaptionInput) {
  const res = await openaiClient().chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are an Instagram content strategist. Reply in JSON with keys: caption (max 2000 chars, hook in first line, clear CTA), slides (array of {title, body} for carousel text), altText.",
      },
      {
        role: "user",
        content: JSON.stringify({
          topic: input.topic,
          brand: input.brand ?? "",
          tone: input.tone ?? "friendly, professional",
          language: input.language ?? "English",
          slides: input.slides ?? 1,
        }),
      },
    ],
  });
  return JSON.parse(res.choices[0].message.content ?? "{}");
}

export async function suggestHashtags(topic: string, niche?: string) {
  const res = await openaiClient().chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "Suggest Instagram hashtags. Reply in JSON: {broad: string[], medium: string[], niche: string[]} with 5-8 tags each, no # symbol, no banned or spammy tags.",
      },
      { role: "user", content: `Topic: ${topic}. Niche: ${niche ?? "general"}.` },
    ],
  });
  return JSON.parse(res.choices[0].message.content ?? "{}");
}
