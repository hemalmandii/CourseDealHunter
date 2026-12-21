// The primary scheduler is Supabase Cron. GitHub only retries missed imports.
// Run with node scripts/check-feed.mjs for a read-only health check.
import { readFileSync } from "node:fs";
const config = readFileSync(new URL("../app/src/utils/supabase.ts", import.meta.url), "utf8");
const url = config.match(/SUPABASE_URL = '([^']+)'/)?.[1];
const key = config.match(/SUPABASE_ANON_KEY = '([^']+)'/)?.[1];
if (url !== "https://edzquzoglijjxlslbyll.supabase.co" || !key) throw new Error("Check the public app configuration");
const headers = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };

async function healthy() {
  const latest = await fetch(url + "/rest/v1/deals?is_active=eq.true&select=last_seen_at&order=last_seen_at.desc.nullslast&limit=1",
    { headers, signal: AbortSignal.timeout(12000) });
  if (!latest.ok) throw new Error("Course data HTTP " + latest.status);
  const [row] = await latest.json();
  const feed = await fetch(url + "/rest/v1/rpc/get_home_feed", {
    method: "POST", headers, body: JSON.stringify({ p_limit: 10, p_offset: 0, p_device_id: null }),
    signal: AbortSignal.timeout(12000),
  });
  if (!feed.ok) throw new Error("Home feed HTTP " + feed.status);
  const deals = await feed.json();
  console.log("Home rows:", deals.length, "Last import:", row?.last_seen_at ?? "missing");
  return deals.length > 0 && Date.parse(row?.last_seen_at) > Date.now() - 6.5 * 3600000;
}

if (!(await healthy())) {
  const secret = process.env.SUPABASE_SERVICE_KEY;
  if (!process.argv.includes("--repair") || !secret) throw new Error("Stale or empty SkillLoot feed");
  const result = await fetch(url + "/functions/v1/scrape-coursesity", {
    method: "POST", headers: { Authorization: "Bearer " + secret, "Content-Type": "application/json" },
    body: JSON.stringify({ notify: false }), redirect: "error", signal: AbortSignal.timeout(105000),
  });
  if (!result.ok) throw new Error("Recovery HTTP " + result.status);
  const body = await result.json();
  if (!body.success || !body.count || !(await healthy())) throw new Error("Import did not restore the feed");
}
