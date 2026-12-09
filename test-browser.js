/* Naira Lens — headless browser tests.
   All external APIs are intercepted and mocked:
   - official feed (open.er-api.com): $1 = ₦1,000 exactly, for clean maths
   - Binance P2P: pass 1 returns ads 1480/1485/1490 (median 1485, premium +48.5%);
                   pass 2 returns zero ads (the geo-filtered reality) -> unavailable state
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

async function newMockedPage(browser, p2pPayload) {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
  page.on("request", (req) => {
    const url = req.url();
    if (req.method() === "OPTIONS") {
      req.respond({ status: 204, headers: CORS, body: "" });
    } else if (url.includes("open.er-api.com")) {
      req.respond({ status: 200, contentType: "application/json", headers: CORS, body: OFFICIAL });
    } else if (url.includes("p2p.binance.com")) {
      req.respond({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(p2pPayload) });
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

  /* ---------- pass 1: ads present ---------- */
  const errors = [];
  let page = await newMockedPage(browser, { code: "000000", success: true, total: 3, data: [
    { adv: { price: "1480" } }, { adv: { price: "1490" } }, { adv: { price: "1485" } }
  ]});
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  await page.goto("http://127.0.0.1:8911/", { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForFunction(() => document.getElementById("parLine").textContent.includes("1,485"), { timeout: 15000 }).catch(() => {});
  const par = await page.evaluate(() => document.getElementById("parLine").textContent);
  const parSub = await page.evaluate(() => document.getElementById("parSub").textContent);
  log("panel renders median ₦1,485", par.includes("₦1,485"), par);
  log("panel shows premium +48.5% vs official", par.includes("+48.5%"), par);
  log("panel labels the source", parSub.includes("Binance P2P USDT ads"), parSub);
  log("panel shows an updated time", /updated \d{2}:\d{2}/.test(parSub), parSub);
  log("panel carries the not-a-CBN-rate note", await page.evaluate(() => document.getElementById("parPanel").textContent.includes("not") && document.getElementById("parPanel").textContent.includes("CBN")));

  /* conversion smoke check: default 100 USD at official ₦1,000 = ₦100,000 */
  const result = await page.evaluate(() => document.getElementById("result").textContent);
  log("conversion uses official rate (100 USD -> ₦100,000)", result.includes("₦100,000"), result);
  log("converter note says conversions use the official rate",
    await page.evaluate(() => document.body.textContent.includes("Conversions on this page use the official rate")));

  /* derived estimate for GBP: official £1 = 1000/0.8 = ₦1,250; parallel = 1250 x 1.485 = ₦1,856 */
  await page.select("#cur", "GBP");
  await sleep(300);
  const gbp = await page.evaluate(() => document.getElementById("parLine").textContent);
  const gbpSub = await page.evaluate(() => document.getElementById("parSub").textContent);
  log("GBP parallel derived from USD premium (₦1,856)", gbp.includes("₦1,856"), gbp);
  log("GBP figure labelled as estimated from the premium", gbpSub.includes("Estimated from the USD parallel premium"), gbpSub);
  log("no page errors (pass 1)", errors.length === 0, errors.join(" | "));
  await page.close();

  /* ---------- pass 2: zero ads (geo-filtered reality) ---------- */
  page = await newMockedPage(browser, { code: "000000", success: true, total: 0, data: [] });
  await page.goto("http://127.0.0.1:8911/", { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForFunction(() => document.getElementById("parLine").textContent.includes("unavailable"), { timeout: 15000 }).catch(() => {});
  const par2 = await page.evaluate(() => document.getElementById("parLine").textContent);
  const parPanel2 = await page.evaluate(() => document.getElementById("parPanel").textContent);
  log("zero ads -> 'Parallel rate unavailable right now'", par2.includes("Parallel rate unavailable right now"), par2);
  log("zero ads -> no fabricated number in panel", !/₦\d/.test(parPanel2), parPanel2.slice(0, 120));
  log("zero ads -> premium hidden", !parPanel2.includes("% vs official"), parPanel2.slice(0, 120));
  const result2 = await page.evaluate(() => document.getElementById("result").textContent);
  log("official conversion still works when P2P is empty", result2.includes("₦100,000"), result2);
  await page.close();

  await browser.close();
  server.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} browser checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("HARNESS ERROR", e); process.exit(2); });
