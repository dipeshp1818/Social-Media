// Shared prompt builders (safe to use in the browser and on the server).

/** Turns a post into a photo prompt. The text is added by our designer, so the photo must have none. */
export function photoPrompt(opts: { topic: string; slideTitle?: string; brief?: string; style?: string }) {
  return [
    `Create a high-quality, realistic Instagram photo for this post: "${opts.slideTitle || opts.topic}".`,
    opts.topic && opts.slideTitle ? `Post topic: ${opts.topic}.` : "",
    opts.brief ? `About the business: ${opts.brief.slice(0, 600)}` : "",
    `Style: ${opts.style || "professional food/product photography, natural light, appetising, vibrant but realistic colours, shallow depth of field"}.`,
    "Square 1:1 composition with the main subject in the upper part of the frame and some calm, uncluttered space at the bottom.",
    "IMPORTANT: no text, no letters, no words, no logos, no watermarks anywhere in the image.",
  ]
    .filter(Boolean)
    .join("\n");
}
