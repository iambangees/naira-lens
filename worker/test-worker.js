/* Naira Lens FX relay — Node tests for worker/worker.js.
   The worker is loaded into a vm with a mocked global fetch standing in for
   api.luno.com, so the tests assert on exactly what the relay would answer:
   mid-price maths, CORS + cache headers, and every failure shape -> 502.
   No network. */
const fs = require("fs");
const vm = require("vm");
const path = require("path");

let src = fs.readFileSync(path.join(__dirname, "worker.js"), "utf8");
if (!src.includes("export default worker;")) { console.error("worker.js export line not found"); process.exit(2); }
src = src.replace("export default worker;", "module.exports = worker;");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  cond ? pass++ : fail++;
  console.log((cond ? "PASS" : "FAIL") + " — " + name + (cond ? "" : " :: " + (extra || "")));
}
function eq(name, got, want) { ok(name, got === want, `got ${got}, want ${want}`); }

const LUNO_OK = {
  pair: "USDTNGN", timestamp: 1796853298099,
  bid: "1487.05", ask: "1487.06", last_trade: "1487.05",
  rolling_24_hour_volume: "195235.551", status: "ACTIVE"
};

let lunoBehaviour = () => Promise.resolve(new Response(JSON.stringify(LUNO_OK), { status: 200, headers: { "Content-Type": "application/json" } }));
let lastUpstreamUrl = null;

const sandbox = {
  module: { exports: {} },
  console,
  Response, Request, Headers, URL,
  fetch: (url, opts) => { lastUpstreamUrl = String(url); return lunoBehaviour(url, opts); }
};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const worker = sandbox.module.exports;

const get = () => worker.fetch(new Request("https://naira-lens-fx.iambangees.workers.dev/"));

(async () => {
  /* --- success path --- */
  const r = await get();
  eq("success status 200", r.status, 200);
  eq("CORS open", r.headers.get("Access-Control-Allow-Origin"), "*");
  eq("cache 60s", r.headers.get("Cache-Control"), "public, max-age=60");
  eq("upstream is the Luno USDTNGN ticker", lastUpstreamUrl, "https://api.luno.com/api/1/ticker?pair=USDTNGN");
  const body = await r.json();
  eq("pair", body.pair, "USDTNGN");
  eq("bid parsed to number", body.bid, 1487.05);
  eq("ask parsed to number", body.ask, 1487.06);
  eq("last parsed to number", body.last, 1487.05);
  eq("mid = (bid + ask) / 2", body.mid, (1487.05 + 1487.06) / 2);
  eq("timestamp passed through", body.timestamp, 1796853298099);
  eq("source labelled Luno", body.source, "Luno");

  /* --- OPTIONS preflight --- */
  const pre = await worker.fetch(new Request("https://naira-lens-fx.iambangees.workers.dev/", { method: "OPTIONS" }));
  eq("OPTIONS -> 204", pre.status, 204);
  eq("OPTIONS carries CORS", pre.headers.get("Access-Control-Allow-Origin"), "*");

  /* --- non-GET --- */
  const post = await worker.fetch(new Request("https://naira-lens-fx.iambangees.workers.dev/", { method: "POST" }));
  eq("POST -> 405", post.status, 405);

  /* --- failure shapes: all 502, never a fabricated price --- */
  const shapes = [
    ["upstream HTTP 500", () => Promise.resolve(new Response("err", { status: 500 }))],
    ["network throw", () => Promise.reject(new Error("boom"))],
    ["market not ACTIVE", () => Promise.resolve(new Response(JSON.stringify({ ...LUNO_OK, status: "POSTONLY" }), { status: 200 }))],
    ["wrong pair", () => Promise.resolve(new Response(JSON.stringify({ ...LUNO_OK, pair: "BTCNGN" }), { status: 200 }))],
    ["zero bid", () => Promise.resolve(new Response(JSON.stringify({ ...LUNO_OK, bid: "0" }), { status: 200 }))],
    ["non-numeric ask", () => Promise.resolve(new Response(JSON.stringify({ ...LUNO_OK, ask: "soon" }), { status: 200 }))],
    ["missing last_trade", () => Promise.resolve(new Response(JSON.stringify({ pair: "USDTNGN", bid: "1", ask: "2", status: "ACTIVE" }), { status: 200 }))],
    ["not JSON", () => Promise.resolve(new Response("<html>nope</html>", { status: 200 }))]
  ];
  for (const [name, behave] of shapes) {
    lunoBehaviour = behave;
    const fr = await get();
    const fb = await fr.json();
    ok("failure (" + name + ") -> 502 with error, no price",
      fr.status === 502 && typeof fb.error === "string" && !("mid" in fb),
      `status ${fr.status}, body ${JSON.stringify(fb)}`);
    eq("failure (" + name + ") not cached", fr.headers.get("Cache-Control"), "no-store");
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("HARNESS ERROR", e); process.exit(2); });
