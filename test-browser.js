/* Naira Lens — headless browser tests.
   All external APIs are intercepted and mocked:
   - official feed (open.er-api.com): $1 = ₦1,000 exactly, for clean maths
   - FX relay (naira-lens-fx worker): pass 1 returns a Luno-shaped payload with
     mid ₦1,485 (premium +48.5%); pass 2 returns 502 (relay failure shape)
     -> unavailable state
   - fawaz history feed: aborted (chart simply stays empty) */
const puppeteer = require("/home/hatch/workspace/demo-video/node_modules/puppeteer");
const http = require("http");
const fs = require("fs");
const path = require("path");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function log(name, ok, extra) {
  results.push([name, ok]);
  console.log((ok ? "PASS" : "FAIL") + " — " + name + (extra ? " :: " + extra : ""));
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  const file = path.join(__dirname, "site", p);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

const OFFICIAL = JSON.stringify({
  result: "success",
  time_last_update_utc: "Wed, 09 Dec 2026 00:02:32 UTC",
  rates: { USD: 1, NGN: 1000, EUR: 0.92, GBP: 0.8, AED: 3.6725, CAD: 1.4, CNY: 7.1 }
});

/* The relay's success shape (worker/worker.js): mid = (bid + ask) / 2. */
const RELAY_OK = JSON.stringify({
  pair: "USDTNGN", bid: 1484.99, ask: 1485.01, last: 1485.0,
  mid: 1485, timestamp: 1796853298099, source: "Luno"
});
const RELAY_DOWN = JSON.stringify({ error: "luno ticker unavailable", source: "Luno" });

async function newMockedPage(browser, relay) {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
  page.on("request", (req) => {
    const url = req.url();
    if (req.method() === "OPTIONS") {
      req.respond({ status: 204, headers: CORS, body: "" });
    } else if (url.includes("open.er-api.com")) {
      req.respond({ status: 200, contentType: "application/json", headers: CORS, body: OFFICIAL });
    } else if (url.includes("naira-lens-fx.iambangees.workers.dev")) {
      req.respond({ status: relay.status, contentType: "application/json", headers: CORS, body: relay.body });
    } else if (url.includes("jsdelivr.net")) {
      req.abort(); // history feed: page must cope without it
    } else {
      req.continue();
    }
  });
  return page;
}

(async () => {
  await new Promise((r) => server.listen(8911, r));
  const browser = await puppeteer.launch({
    headless: "new", protocolTimeout: 120000,
    args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });

  /* ---------- pass 1: relay returns a live mid price ---------- */
  const errors = [];
  let page = await newMockedPage(browser, { status: 200, body: RELAY_OK });
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  await page.goto("http://127.0.0.1:8911/", { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForFunction(() => document.getElementById("parLine").textContent.includes("1,485"), { timeout: 15000 }).catch(() => {});
  const par = await page.evaluate(() => document.getElementById("parLine").textContent);
  const parSub = await page.evaluate(() => document.getElementById("parSub").textContent);
  log("panel renders the relay mid ₦1,485", par.includes("₦1,485"), par);
  log("panel shows premium +48.5% vs official", par.includes("+48.5%"), par);
  log("panel labels the source (Luno via relay)", parSub.includes("Luno USDT/NGN (mid-price) via Naira Lens relay"), parSub);
  log("panel shows an updated time", /updated \d{2}:\d{2}/.test(parSub), parSub);
  log("panel note names Luno and the not-a-CBN-rate caveat", await page.evaluate(() => {
    const t = document.getElementById("parPanel").textContent;
    return t.includes("Luno") && t.includes("not") && t.includes("CBN");
  }));

  /* conversion smoke check: default 100 USD at official ₦1,000 = ₦100,000 */
  const result = await page.evaluate(() => document.getElementById("result").textContent);
  log("conversion uses official rate (100 USD -> ₦100,000)", result.includes("₦100,000"), result);
  log("converter note says conversions use the official rate",
    await page.evaluate(() => document.body.textContent.includes("Conversions on this page use the official rate")));

  const iconState = await page.evaluate(() => ({ svgs: document.querySelectorAll('svg.ic').length, text: document.body.innerText, overflow: document.documentElement.scrollWidth - innerWidth }));
  log("custom SVG icons rendered", iconState.svgs >= 23, String(iconState.svgs));
  log("zero emoji in DOM", !/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(iconState.text));
  log("no desktop horizontal overflow", iconState.overflow <= 1, String(iconState.overflow));
  await page.setViewport({ width: 1280, height: 900 });
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-desktop.png"), fullPage: true });
  await page.setViewport({ width: 360, height: 740 });
  await sleep(300);
  log("no mobile horizontal overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-mobile.png"), fullPage: true });
  /* derived estimate for GBP: official £1 = 1000/0.8 = ₦1,250; parallel = 1250 x 1.485 = ₦1,856 */
  await page.select("#cur", "GBP");
  await sleep(300);
  const gbp = await page.evaluate(() => document.getElementById("parLine").textContent);
  const gbpSub = await page.evaluate(() => document.getElementById("parSub").textContent);
  log("GBP parallel derived from USD premium (₦1,856)", gbp.includes("₦1,856"), gbp);
  log("GBP figure labelled as estimated from the premium", gbpSub.includes("Estimated from the USD parallel premium"), gbpSub);
  log("no page errors (pass 1)", errors.length === 0, errors.join(" | "));
  await page.close();

  /* ---------- pass 2: relay down (502) ---------- */
  page = await newMockedPage(browser, { status: 502, body: RELAY_DOWN });
  await page.goto("http://127.0.0.1:8911/", { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForFunction(() => document.getElementById("parLine").textContent.includes("unavailable"), { timeout: 15000 }).catch(() => {});
  const par2 = await page.evaluate(() => document.getElementById("parLine").textContent);
  const parPanel2 = await page.evaluate(() => document.getElementById("parPanel").textContent);
  log("relay down -> 'Parallel rate unavailable right now'", par2.includes("Parallel rate unavailable right now"), par2);
  log("relay down -> no fabricated number in panel", !/₦\d/.test(parPanel2), parPanel2.slice(0, 120));
  log("relay down -> premium hidden", !parPanel2.includes("% vs official"), parPanel2.slice(0, 120));
  const result2 = await page.evaluate(() => document.getElementById("result").textContent);
  log("official conversion still works when the relay is down", result2.includes("₦100,000"), result2);
  await page.close();

  await browser.close();
  server.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} browser checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("HARNESS ERROR", e); process.exit(2); });
