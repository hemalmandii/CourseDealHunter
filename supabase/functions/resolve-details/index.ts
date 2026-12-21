// Optional enrichment. The importer never waits on this function to publish a coupon.
const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const key = Deno.env.get("FIRECRAWL_API_KEY");
const headers = { apikey: service, Authorization: "Bearer " + service, "Content-Type": "application/json" };

function course(link: unknown): link is string {
  return typeof link === "string" && /^https:\/\/(?:www\.)?udemy\.com\/course\/[\w-]+\/?\?couponCode=[\w-]+(?:&[^#\s]*)?$/i.test(link);
}

async function scrape(url: string, formats: unknown[]) {
  const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
    method: "POST", signal: AbortSignal.timeout(18000), redirect: "error",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ url, formats, timeout: 15000, maxAge: 21600000 }),
  });
  if (!response.ok) throw new Error("Metadata HTTP " + response.status);
  return (await response.json()).data;
}

async function enrich(deal: { id: string; udemy_url?: string; coursesity_detail_url: string }) {
  let url = deal.udemy_url;
  if (!course(url)) {
    if (!/^https:\/\/(?:www\.)?(?:real\.discount|coursevania\.com|discudemy\.com|coursesity\.com)\//i.test(deal.coursesity_detail_url)) return false;
    const page = await scrape(deal.coursesity_detail_url, ["links"]);
    url = page?.links?.find(course);
  }
  if (!course(url)) return false;

  const patch: Record<string, string | number> = { udemy_url: url, last_crawled_at: new Date().toISOString() };
  try {
    const data = await scrape(url, [{
      type: "json",
      prompt: "Read the displayed rating, number of reviews, duration and course image. Omit missing values.",
      schema: {
        type: "object", properties: {
          rating: { type: "number" }, reviews: { type: "integer" },
          duration: { type: "string" }, thumbnail: { type: "string" },
        },
      },
    }]);
    const m = data?.json || {};
    if (typeof m.rating === "number" && m.rating > 0 && m.rating <= 5) {
      patch.rating_value = m.rating;
      patch.rating = String(m.rating);
    }
    if (Number.isInteger(m.reviews) && m.reviews >= 0) patch.review_count = m.reviews;
    if (typeof m.duration === "string" && m.duration) patch.duration_text = patch.duration = m.duration.slice(0, 80);
    if (typeof m.thumbnail === "string" && /^https:\/\/img-[a-z]\.udemycdn\.com\/course\//.test(m.thumbnail)) patch.thumbnail_url = m.thumbnail;
  } catch (error) {
    if (url === deal.udemy_url) throw error;
  }

  const response = await fetch(base + "/rest/v1/deals?id=eq." + deal.id + "&is_active=eq.true&select=id", {
    method: "PATCH", headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify(patch), signal: AbortSignal.timeout(8000), redirect: "error",
  });
  return response.ok && (await response.json()).length === 1;
}

Deno.serve(async req => {
  if (req.method !== "POST" || req.headers.get("Authorization") !== "Bearer " + service) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!key) return Response.json({ error: "Metadata provider unavailable" }, { status: 503 });
  const response = await fetch(base + "/rest/v1/deals?select=id,udemy_url,coursesity_detail_url&is_active=eq.true&or=(udemy_url.is.null,rating_value.is.null)&order=last_crawled_at.asc.nullsfirst,last_seen_at.desc&limit=4", {
    headers, redirect: "error", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return Response.json({ error: "Course read failed" }, { status: 502 });
  const deals = await response.json();
  const results = await Promise.allSettled(deals.map(enrich));
  const resolved = results.filter(result => result.status === "fulfilled" && result.value).length;
  const success = !deals.length || resolved > 0;
  return Response.json({ success, resolved, attempted: deals.length }, { status: success ? 200 : 502 });
});
