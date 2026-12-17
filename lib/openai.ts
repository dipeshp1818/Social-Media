// Thin wrappers that run skills from /skills. Edit the SKILL.md files to change behaviour.
import { runSkill } from "@/lib/skills";

export type CaptionInput = {
  topic: string;
  language?: "English" | "Hindi" | "Hinglish";
  slides?: number;
};

export async function generateCaption(input: CaptionInput) {
  const [caption, carousel] = await Promise.all([
    runSkill("caption-writer", input),
    runSkill("carousel-planner", { topic: input.topic, slides: input.slides ?? 1, language: input.language }),
  ]);
  return { ...caption, slides: carousel.slides ?? [] };
}

export async function suggestHashtags(topic: string, niche?: string) {
  return runSkill("hashtag-researcher", { topic, niche });
}
