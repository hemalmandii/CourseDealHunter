export type Listing = {
  source: string;
  coursesity_list_url: string;
  coursesity_detail_url: string;
  title: string;
  thumbnail_url: string | null;
  description_snippet: string | null;
};
export type Deal = Listing & { udemy_url: string };
type Fetcher = typeof fetch;
const origin = "https://www.discudemy.com";
const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", ndash: "–" };

function plain(html = "") {
  return html.replace(/<[^>]*>/g, " ").replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, key) => {
    if (key[0] !== "#") return entities[key] ?? match;
    const n = key[1] === "x" ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  }).replace(/\s+/g, " ").trim();
}

export function parseListing(html: string, listUrl: string) {
  const rows = new Map<string, Listing>();
  for (const [,card] of html.matchAll(/<section\s+class="card"[^>]*>([\s\S]*?)<\/section>/gi)) {
    const header = card.match(/<a\s+class="card-header"\s+href="(https:\/\/www\.discudemy\.com\/[\w-]+\/([\w-]+))"[^>]*>([\s\S]*?)<\/a>/i);
    const meta = plain(card.match(/<div class="meta">([\s\S]*?)<div class="image">/)?.[1]);
    if (!header || !/^(Today|Yesterday)\.?\s/i.test(meta) || !/\$\s*0(?:\.00)?$/.test(meta)) continue;
    const [, detail, slug, label] = header;
    const title = plain(label).slice(0, 200);
    if (!title || slug.length > 220) continue;
    rows.set(slug, {
      source: "discudemy.com", title,
      coursesity_list_url: listUrl, coursesity_detail_url: detail,
      thumbnail_url: card.match(/src="(https:\/\/img-[a-z]\.udemycdn\.com\/course\/[\w./-]+)"/i)?.[1] ?? null,
      description_snippet: plain(card.match(/<div class="description">([\s\S]*?)<\/div>/)?.[1]).slice(0, 400) || null,
    });
  }
  return rows;
}

// Only accept a real Udemy course URL with a coupon. Search results are not deals.
export function coupon(url: string, slug?: string) {
  try {
    const parsed = new URL(url.replaceAll("&amp;", "&"));
    const course = parsed.pathname.match(/^\/course\/([\w-]+)\/?$/)?.[1];
    const code = parsed.searchParams.get("couponCode");
    if (parsed.protocol !== "https:" || !["www.udemy.com", "udemy.com"].includes(parsed.host) ||
        !course || (slug && course !== slug) || !code || !/^[\w-]{1,100}$/.test(code)) return null;
    return "https://www.udemy.com/course/" + course + "/?couponCode=" + code;
  } catch { return null; }
}

function findCoupon(html: string, slug?: string) {
  for (const [, href] of html.matchAll(/href=["'](https:\/\/(?:www\.)?udemy\.com\/course\/[^"']+)["']/gi)) {
    const match = coupon(href, slug);
    if (match) return match;
  }
  return null;
}

async function getHtml(url: string, request: Fetcher) {
  const response = await request(url, { redirect: "error", signal: AbortSignal.timeout(6500) });
  if (!response.ok) throw new Error("Source HTTP " + response.status);
  return response.text();
}

async function firecrawl(url: string, key: string, request: Fetcher) {
  if (!key) throw new Error("Firecrawl unavailable");
  const response = await request("https://api.firecrawl.dev/v2/scrape", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(20000),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ url, formats: ["rawHtml", "links"], onlyMainContent: false, maxAge: 1800000, timeout: 17000 }),
  });
  if (!response.ok) throw new Error("Firecrawl HTTP " + response.status);
  const result = await response.json();
  if (!result.success || !result.data?.rawHtml) throw new Error("Empty Firecrawl response");
  return String(result.data.rawHtml);
}

async function mapLimited<T>(items: T[], worker: (item: T) => Promise<Deal | null>) {
  const results: Deal[] = [];
  const deadline = Date.now() + 38000;
  for (let i = 0; i < items.length && Date.now() < deadline; i += 4) {
    const chunk = await Promise.allSettled(items.slice(i, i + 4).map(worker));
    for (const result of chunk) {
      if (result.status === "fulfilled" && result.value) results.push(result.value);
      if (result.status === "rejected") console.warn("Skipping unavailable coupon:", result.reason.message);
    }
    if (i + 4 < items.length) await new Promise(resolve => setTimeout(resolve, 250));
  }
  return results;
}

async function discUdemy(key: string, request: Fetcher) {
  const listings = new Map<string, Listing>();
  const pages = await Promise.allSettled(["/all", "/all/2", "/all/3"].map(async path => {
    const url = origin + path;
    return parseListing(await getHtml(url, request), url);
  }));
  for (const page of pages) {
    if (page.status === "fulfilled") for (const [slug, row] of page.value) listings.set(slug, row);
  }
  if (!listings.size && key) {
    const url = origin + "/all";
    for (const [slug, row] of parseListing(await firecrawl(url, key, request), url)) listings.set(slug, row);
  }
  return mapLimited([...listings].slice(0, 45), async ([slug, row]) => {
    const link = findCoupon(await getHtml(origin + "/go/" + slug, request), slug);
    return link ? { ...row, udemy_url: link } : null;
  });
}

// Render JS-heavy aggregator listings with Firecrawl v2. Resolve only links on
// the source's host and never send API keys or user-provided URLs to publishers.
async function aggregator(source: "www.real.discount" | "coursevania.com", key: string, request: Fetcher) {
  const real = source === "www.real.discount";
  const base = "https://" + source;
  const list = base + (real ? "/udemy-coupon-code/" : "/courses/");
  const html = await firecrawl(list, key, request);
  const links = new Set<string>();
  for (const [, href] of html.matchAll(/href=["']([^"']+)["']/gi)) {
    let url: URL;
    try { url = new URL(href, base); } catch { continue; }
    if (url.origin !== base || !(real ? /^\/offer\/[\w-]+\/?$/ : /^\/courses\/[\w-]+\/?$/).test(url.pathname)) continue;
    links.add(base + url.pathname);
    if (links.size === 12) break;
  }
  return mapLimited([...links], async detail => {
    const page = await getHtml(detail, request);
    const title = plain(page.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
    const link = findCoupon(page);
    if (!link || !title || /coupon (?:has )?expired|deal expired/i.test(plain(page))) return null;
    return {
      source: source.replace(/^www\./, ""), coursesity_list_url: list, coursesity_detail_url: detail,
      title: title.slice(0, 200), thumbnail_url: page.match(/src="(https:\/\/img-[a-z]\.udemycdn\.com\/course\/[\w./-]+)"/i)?.[1] ?? null,
      description_snippet: null, udemy_url: link,
    };
  });
}

export async function collect(key = "", request: Fetcher = fetch) {
  const batches = await Promise.allSettled([
    discUdemy(key, request),
    ...(key ? [aggregator("www.real.discount", key, request), aggregator("coursevania.com", key, request)] : []),
  ]);
  const deals = new Map<string, Deal>();
  for (const result of batches) {
    if (result.status === "rejected") { console.warn("Source failed:", result.reason.message); continue; }
    for (const deal of result.value) {
      const course = deal.udemy_url.split("?")[0];
      if (!deals.has(course)) deals.set(course, deal);
    }
  }
  if (!deals.size) throw new Error("No usable course coupons returned by any source");
  return [...deals.values()];
}
