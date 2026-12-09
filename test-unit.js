/* Naira Lens — unit tests for the parallel-market helpers. */
const H = require("./site/parallel-helpers.js");
let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = got === want;
  ok ? pass++ : fail++;
  console.log((ok ? "PASS" : "FAIL") + " — " + name + (ok ? "" : ` :: got ${got}, want ${want}`));
}
function near(name, got, want, tol = 1e-9) {
  const ok = typeof got === "number" && Math.abs(got - want) <= tol;
  ok ? pass++ : fail++;
  console.log((ok ? "PASS" : "FAIL") + " — " + name + (ok ? "" : ` :: got ${got}, want ~${want}`));
}
function ok(name, cond, extra) {
  cond ? pass++ : fail++;
  console.log((cond ? "PASS" : "FAIL") + " — " + name + (cond ? "" : " :: " + (extra || "")));
}

/* A relay payload in the exact shape worker/worker.js serves:
   mid is computed relay-side as (bid + ask) / 2 = (1487.05 + 1487.06) / 2. */
const RELAY_OK = {
  pair: "USDTNGN", bid: 1487.05, ask: 1487.06, last: 1487.05,
  mid: (1487.05 + 1487.06) / 2, timestamp: 1796853298099, source: "Luno"
};

(async () => {
  /* parseRelayPayload */
  const parsed = H.parseRelayPayload(RELAY_OK);
  eq("parse takes mid as the rate", parsed && parsed.rate, (1487.05 + 1487.06) / 2);
  eq("parse keeps bid", parsed && parsed.bid, 1487.05);
  eq("parse keeps ask", parsed && parsed.ask, 1487.06);
  eq("parse keeps last", parsed && parsed.last, 1487.05);
  eq("parse accepts string numbers", (H.parseRelayPayload({ ...RELAY_OK, mid: "1487.055" }) || {}).rate, 1487.055);
  eq("parse wrong pair -> null", H.parseRelayPayload({ ...RELAY_OK, pair: "BTCNGN" }), null);
  eq("parse missing mid -> null", H.parseRelayPayload({ pair: "USDTNGN", bid: 1, ask: 2 }), null);
  eq("parse zero mid -> null", H.parseRelayPayload({ ...RELAY_OK, mid: 0 }), null);
  eq("parse negative mid -> null", H.parseRelayPayload({ ...RELAY_OK, mid: -5 }), null);
  eq("parse non-numeric mid -> null", H.parseRelayPayload({ ...RELAY_OK, mid: "soon" }), null);
  eq("parse relay error body -> null", H.parseRelayPayload({ error: "luno ticker unavailable", source: "Luno" }), null);
  eq("parse null -> null", H.parseRelayPayload(null), null);
  eq("parse non-object -> null", H.parseRelayPayload("1487"), null);

  /* premium */
  eq("premium exact 50%", H.premiumPct(1500, 1000), 50);
  eq("premium zero gap", H.premiumPct(1000, 1000), 0);
  near("premium realistic", H.premiumPct(1487.055, 1364.29), ((1487.055 - 1364.29) / 1364.29) * 100);
  eq("premium bad official -> null", H.premiumPct(1487.055, 0), null);
  eq("premium bad parallel -> null", H.premiumPct("x", 1000), null);

  /* cross-currency derivation (exact arithmetic) */
  eq("derive USD identity", H.deriveParallel(1000, 1487.055, 1000), 1487.055);
  eq("derive exact double", H.deriveParallel(2000, 1500, 1000), 3000);
  // GBP: official £1 = ₦1750, USD parallel premium ratio 1487.055/1364.29
  near("derive GBP from USD premium", H.deriveParallel(1750, 1487.055, 1364.29), 1750 * (1487.055 / 1364.29));
  eq("derive bad input -> null", H.deriveParallel(1750, 1487.055, 0), null);

  /* fetchParallelUSD with a mock fetch */
  let seen = null;
  const mockFetch = (url, opts) => {
    seen = { url, opts };
    return Promise.resolve({ ok: true, json: () => Promise.resolve(RELAY_OK) });
  };
  const res = await H.fetchParallelUSD(mockFetch);
  eq("fetchParallelUSD returns the relay mid", res && res.rate, (1487.05 + 1487.06) / 2);
  ok("fetchParallelUSD stamps a Date", res && res.at instanceof Date);
  eq("fetchParallelUSD hits the relay URL", seen.url, H.RELAY_URL);
  eq("relay URL is the naira-lens-fx worker", H.RELAY_URL, "https://naira-lens-fx.iambangees.workers.dev/");
  ok("fetchParallelUSD is a plain GET (no POST body)", !seen.opts || !seen.opts.method || seen.opts.method === "GET");

  const relayDown = () => Promise.resolve({ ok: false, status: 502, json: () => Promise.resolve({ error: "luno ticker unavailable", source: "Luno" }) });
  eq("relay 502 -> null (never fabricated)", await H.fetchParallelUSD(relayDown), null);
  const relayGarbage = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ error: "luno ticker unavailable", source: "Luno" }) });
  eq("relay 200 with error body -> null", await H.fetchParallelUSD(relayGarbage), null);
  const badMid = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ...RELAY_OK, mid: "soon" }) });
  eq("relay 200 with unusable mid -> null", await H.fetchParallelUSD(badMid), null);
  const boom = () => Promise.reject(new Error("network"));
  eq("network throw -> null", await H.fetchParallelUSD(boom), null);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
