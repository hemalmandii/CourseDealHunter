import { collect, type Deal } from "./sources.ts";

const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const headers = { "Content-Type": "application/json", apikey: service, Authorization: "Bearer " + service };

async function database(path: string, body: unknown, method = "POST") {
  const response = await fetch(base + "/rest/v1/" + path, {
    method, redirect: "error", signal: AbortSignal.timeout(10000),
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error("Database HTTP " + response.status + " " + (error.code || ""));
  }
  return response.json();
}

type Saved = { id: string; title: string; last_notified_at: string | null; thumbnail_url: string | null; };
const fields = "id,title,last_notified_at,thumbnail_url";
const path = "deals?on_conflict=coursesity_detail_url&select=" + fields;

async function save(deals: Deal[]): Promise<Saved[]> {
  const rows = deals.map(deal => ({
    ...deal, is_active: true, last_seen_at: new Date().toISOString(),
  }));
  try {
    return await database(path, rows);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("23505")) throw error;
  }
  // A previous source may already own the identical coupon. Keep that ID,
  // votes and bookmarks. Never count an ignored insert as a successful write.
  const saved: Saved[] = [];
  for (let i = 0; i < rows.length; i += 4) {
    const chunk = await Promise.all(rows.slice(i, i + 4).map(async row => {
      try {
        return await database(path, row);
      } catch (error) {
        if (!(error instanceof Error) || !error.message.includes("23505")) throw error;
        return await database("deals?udemy_url=eq." + encodeURIComponent(row.udemy_url) + "&select=" + fields,
          { is_active: true, last_seen_at: row.last_seen_at }, "PATCH");
      }
    }));
    saved.push(...chunk.flat());
  }
  return saved;
}

// Preserve the existing scheduled alert cadence. Manual refreshes are silent.
async function notify(rows: Saved[]) {
  const candidates = rows.filter(row => !row.last_notified_at ||
    Date.now() - Date.parse(row.last_notified_at) > 86400000).slice(0, 3);
  let sent = 0;
  for (const row of candidates) {
    try {
      const when = new Date(Date.now() + sent * 7200000);
      const response = await fetch(base + "/functions/v1/send-push", {
        method: "POST", headers, signal: AbortSignal.timeout(6000), redirect: "error",
        body: JSON.stringify({
          deal_id: row.id, title: "🔥 Free Course Alert!", message: row.title, image_url: row.thumbnail_url,
          send_after: sent ? when.toISOString().replace("T", " ").replace(/\.[0-9]{3}Z$/, " GMT+0000") : undefined,
        }),
      });
      await response.body?.cancel();
      if (response.ok) {
        sent++;
        await database("deals?id=eq." + row.id + "&select=id",
          { last_notified_at: new Date().toISOString() }, "PATCH");
      } else console.warn("Notification HTTP", response.status);
    } catch { console.warn("Notification unavailable"); }
  }
  return sent;
}

Deno.serve(async req => {
  if (req.method !== "POST") return new Response("POST required", { status: 405 });
  try {
    const token = req.headers.get("x-import-token");
    const internal = req.headers.get("Authorization") === "Bearer " + service;
    if (!internal && (!token || !(await database("rpc/skillloot_import_allowed", { p_token: token })))) {
      return Response.json({ error: "Unauthorized" }, { status: 403 });
    }
    const options = await req.json().catch(() => ({}));
    const rows = await collect(Deno.env.get("FIRECRAWL_API_KEY") || "");
    const saved = await save(rows);
    if (!saved.length || saved.length !== rows.length) throw new Error("Incomplete course import");
    const visible = await database("rpc/get_home_feed", { p_limit: 10, p_offset: 0, p_device_id: null });
    if (!visible.length) throw new Error("Empty home feed after import");
    const scheduled = options?.notify === true ? await notify(saved) : 0;
    const sources: Record<string, number> = {};
    for (const row of rows) sources[row.source] = (sources[row.source] || 0) + 1;
    const result = { success: true, count: saved.length, scheduled, sources };
    console.log("Course import", result);
    return Response.json(result);
  } catch (error) {
    console.error("Import failed", error instanceof Error ? error.message : "unknown error");
    return Response.json({ success: false, error: "Course import failed" }, { status: 502 });
  }
});
