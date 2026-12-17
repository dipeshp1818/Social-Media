export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data: any;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Request failed (${res.status})`);
  }
  if (!res.ok) throw new Error(friendly(data?.error ?? `Request failed (${res.status})`));
  return data;
}

function friendly(msg: string) {
  if (/OPENAI_API_KEY|apiKey|Incorrect API key/i.test(msg))
    return "OpenAI isn't connected yet. Add OPENAI_API_KEY in Vercel → Settings → Environment Variables, then redeploy.";
  if (/supabase|SUPABASE_URL|supabaseUrl/i.test(msg))
    return "The database isn't connected yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.";
  if (/canva/i.test(msg) && /token|401|unauthor/i.test(msg))
    return "Canva isn't connected yet. Add CANVA_ACCESS_TOKEN and CANVA_BRAND_TEMPLATE_ID in Vercel.";
  return msg;
}

export type Hashtags = { broad?: string[]; medium?: string[]; niche?: string[]; local?: string[] };
export type Slide = { title: string; body: string };
