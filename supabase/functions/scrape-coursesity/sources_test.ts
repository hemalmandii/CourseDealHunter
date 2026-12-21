import { collect, coupon, parseListing } from "./sources.ts";

function assert(ok: unknown) { if (!ok) throw new Error("Unexpected result"); }
const card = '<section class="card"><a class="card-header" href="https://www.discudemy.com/web/intro-js">JS &amp; HTML</a>' +
  '<div class="meta"><div>Today</div><span>$</span>29-&gt;<span>$</span>0</div><div class="image"></div></section>';
const link = "https://www.udemy.com/course/intro-js/?couponCode=FREE01";
Deno.test("only zero-price recent offers are accepted", () => {
  assert(parseListing(card, "test").get("intro-js")?.title === "JS & HTML");
  assert(parseListing(card.replace("Today", "Yesterday."), "test").size === 1);
  for (const other of [card.replace("Today", "Expired"), card.replace(">0<", ">10<"),
    card.replace("discudemy.com", "example.org"), "<html>not a listing</html>"]) {
    assert(parseListing(other, "test").size === 0);
  }
});
Deno.test("coupon URLs keep the code and discard tracking", () => {
  assert(coupon(link + "&amp;tracking=123", "intro-js") === link);
  assert(!coupon(link, "intro-java"));
  assert(!coupon(link.replace("udemy.com","udemy.com.evil")));
  assert(!coupon(link.replace("FREE01","")));
  assert(!coupon("https://www.udemy.com/courses/search/?q=test"));
});
Deno.test("a failed external API does not block the direct source or duplicate listings", async () => {
  const rows = await collect("test", async url => {
    if (String(url).includes("api.firecrawl.dev")) {
      assert(String(url).endsWith("/v2/scrape"));
      return new Response(null, { status: 410 });
    }
    return new Response(String(url).includes("/go/") ? '<a href="' + link + '">Get coupon</a>' : card);
  });
  assert(rows.length === 1 && rows[0].udemy_url === link);
});
Deno.test("an empty import fails", async () => {
  let failed = false;
  try { await collect("", async () => new Response("empty")); } catch { failed = true; }
  assert(failed);
});
