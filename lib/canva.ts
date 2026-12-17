// Canva Connect API: fill a brand template, then export as PNG.
// Docs: https://www.canva.dev/docs/connect/

const BASE = "https://api.canva.com/rest/v1";
const headers = () => ({
  Authorization: `Bearer ${process.env.CANVA_ACCESS_TOKEN}`,
  "Content-Type": "application/json",
});

async function poll<T>(url: string, pick: (j: any) => { status: string; result?: T }) {
  for (let i = 0; i < 30; i++) {
    const j = await (await fetch(url, { headers: headers() })).json();
    const { status, result } = pick(j);
    if (status === "success") return result as T;
    if (status === "failed") throw new Error(JSON.stringify(j));
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Canva job timed out");
}

/** data keys must match the data-field labels in your Canva brand template. */
export async function autofillTemplate(
  data: Record<string, string>,
  templateId = process.env.CANVA_BRAND_TEMPLATE_ID!
) {
  const fields = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, { type: "text", text: v }])
  );
  const res = await fetch(`${BASE}/autofills`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ brand_template_id: templateId, data: fields }),
  });
  const { job } = await res.json();
  const result = await poll<any>(`${BASE}/autofills/${job.id}`, (j) => ({
    status: j.job.status,
    result: j.job.result,
  }));
  return result.design.id as string;
}

/** Export a design to PNG; returns one URL per page (carousel slides). */
export async function exportPng(designId: string) {
  const res = await fetch(`${BASE}/exports`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ design_id: designId, format: { type: "png" } }),
  });
  const { job } = await res.json();
  return poll<string[]>(`${BASE}/exports/${job.id}`, (j) => ({
    status: j.job.status,
    result: j.job.urls,
  }));
}
