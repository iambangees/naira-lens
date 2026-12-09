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

(async () => {
  /* median */
  eq("median odd count", H.median([1480, 1485, 1490]), 1485);
  eq("median even count", H.median([1400, 1500]), 1450);
  eq("median single", H.median([1478]), 1478);
  eq("median filters junk", H.median([0, -5, "x", null, 1485, NaN]), 1485);
  eq("median empty -> null", H.median([]), null);
  eq("median non-array -> null", H.median("1485"), null);
  eq("median unsorted", H.median([1490, 1480, 1485]), 1485);

  /* premium */
  eq("premium exact 50%", H.premiumPct(1500, 1000), 50);
  eq("premium zero gap", H.premiumPct(1000, 1000), 0);
  near("premium realistic", H.premiumPct(1485, 1364.29), ((1485 - 1364.29) / 1364.29) * 100);
  eq("premium bad official -> null", H.premiumPct(1485, 0), null);
  eq("premium bad parallel -> null", H.premiumPct("x", 1000), null);

  /* cross-currency derivation (exact arithmetic) */
  eq("derive USD identity", H.deriveParallel(1000, 1485, 1000), 1485);
  eq("derive exact double", H.deriveParallel(2000, 1500, 1000), 3000);
  // GBP: official £1 = ₦1750, USD parallel premium ratio 1485/1364.29
  near("derive GBP from USD premium", H.deriveParallel(1750, 1485, 1364.29), 1750 * (1485 / 1364.29));
  eq("derive bad input -> null", H.deriveParallel(1750, 1485, 0), null);

  /* extractAdPrices */
  const payload = { data: [
    { adv: { price: "1480.00" } }, { adv: { price: "1490" } },
    { adv: { price: "oops" } }, { adv: {} }, {}, { adv: { price: "1485.5" } }
  ]};
  eq("extract keeps valid prices", JSON.stringify(H.extractAdPrices(payload)), JSON.stringify([1480, 1490, 1485.5]));
  eq("extract empty payload -> []", JSON.stringify(H.extractAdPrices({ data: [] })), "[]");
  eq("extract garbage -> []", JSON.stringify(H.extractAdPrices(null)), "[]");

  /* fetchParallelUSD with a mock fetch */
  let seen = null;
  const mockFetch = (url, opts) => {
    seen = { url, opts };
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: [
      { adv: { price: "1490" } }, { adv: { price: "1480" } }, { adv: { price: "1485" } }
    ]})});
  };
  const res = await H.fetchParallelUSD(mockFetch);
  eq("fetchParallelUSD median of ads", res && res.rate, 1485);
  ok("fetchParallelUSD stamps a Date", res && res.at instanceof Date);
  eq("fetchParallelUSD hits the P2P endpoint", seen.url, H.P2P_URL);
  eq("fetchParallelUSD uses POST", seen.opts.method, "POST");
  const body = JSON.parse(seen.opts.body);
  eq("P2P body asset", body.asset, "USDT");
  eq("P2P body fiat", body.fiat, "NGN");
  eq("P2P body tradeType BUY", body.tradeType, "BUY");
  eq("P2P body rows 10", body.rows, 10);
  eq("P2P body page 1", body.page, 1);

  const zeroAds = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ code: "000000", data: [], total: 0, success: true }) });
  eq("zero ads -> null (never fabricated)", await H.fetchParallelUSD(zeroAds), null);
  const notOk = () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) });
  eq("HTTP failure -> null", await H.fetchParallelUSD(notOk), null);
  const boom = () => Promise.reject(new Error("network"));
  eq("network throw -> null", await H.fetchParallelUSD(boom), null);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
