import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { autofillTemplate, exportPng } from "@/lib/canva";

export const maxDuration = 60;

// Body: { data: { title: "...", body: "..." }, templateId?: "..." }
// Returns public image URLs (hosted on Vercel Blob) ready for Instagram.
export async function POST(req: Request) {
  const { data, templateId } = await req.json();
  const designId = await autofillTemplate(data, templateId);
  const canvaUrls = await exportPng(designId);

  const urls: string[] = [];
  for (const [i, url] of canvaUrls.entries()) {
    const img = await fetch(url);
    const blob = await put(`posts/${designId}-${i + 1}.png`, await img.arrayBuffer(), {
      access: "public",
      contentType: "image/png",
    });
    urls.push(blob.url);
  }
  return NextResponse.json({ designId, urls });
}
