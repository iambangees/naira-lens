/* Naira Lens — parallel-market helpers.
   Pure, testable functions for the Binance P2P parallel-rate estimate.
   Loaded by index.html in the browser; required by test-unit.js in Node. */
(function (global) {
  "use strict";

  var P2P_URL = "https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search";

  /* Median of the usable numbers in `values` (finite and > 0). null if none. */
  function median(values) {
    if (!Array.isArray(values)) return null;
    var nums = values.map(Number).filter(function (v) { return isFinite(v) && v > 0; });
    if (!nums.length) return null;
    nums.sort(function (a, b) { return a - b; });
    var mid = Math.floor(nums.length / 2);
    return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
  }

  /* Extract numeric prices from a Binance P2P adv/search payload.
     Returns [] for anything malformed — never guesses. */
  function extractAdPrices(payload) {
    if (!payload || !Array.isArray(payload.data)) return [];
    var out = [];
    payload.data.forEach(function (row) {
      var p = row && row.adv ? Number(row.adv.price) : NaN;
      if (isFinite(p) && p > 0) out.push(p);
    });
    return out;
  }

  /* Premium of the parallel rate over the official rate, in percent.
     null when either input is unusable. */
  function premiumPct(parallel, official) {
    parallel = Number(parallel); official = Number(official);
    if (!isFinite(parallel) || !isFinite(official) || parallel <= 0 || official <= 0) return null;
    return ((parallel - official) / official) * 100;
  }

  /* Derive a currency's parallel estimate from the USD parallel premium:
     the same proportional gap is applied to that currency's official rate.
     officialPerUnit = official NGN price of 1 unit of the currency;
     parallelUSD / officialUSD are the NGN prices of $1. null if unusable. */
  function deriveParallel(officialPerUnit, parallelUSD, officialUSD) {
    officialPerUnit = Number(officialPerUnit); parallelUSD = Number(parallelUSD); officialUSD = Number(officialUSD);
    if (!isFinite(officialPerUnit) || !isFinite(parallelUSD) || !isFinite(officialUSD)) return null;
    if (officialPerUnit <= 0 || parallelUSD <= 0 || officialUSD <= 0) return null;
    return officialPerUnit * (parallelUSD / officialUSD);
  }

  /* Fetch the parallel USD rate: the median NGN price across the top
     Binance P2P USDT ads on the BUY side (buyers paying NGN per USDT —
     the street cost of a dollar). Resolves to { rate, at } on success,
     or null on ANY failure: network error, bad status, zero ads, or
     unusable prices. Never fabricates a number. */
  function fetchParallelUSD(fetchImpl) {
    var body = {
      asset: "USDT", fiat: "NGN", merchantCheck: false,
      page: 1, rows: 10, payTypes: [], publisherType: null,
      tradeType: "BUY"
    };
    return fetchImpl(P2P_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r || !r.ok) return null;
      return r.json();
    }).then(function (payload) {
      var rate = median(extractAdPrices(payload));
      return rate === null ? null : { rate: rate, at: new Date() };
    }).catch(function () { return null; });
  }

  var api = {
    P2P_URL: P2P_URL,
    median: median,
    extractAdPrices: extractAdPrices,
    premiumPct: premiumPct,
    deriveParallel: deriveParallel,
    fetchParallelUSD: fetchParallelUSD
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.NLParallel = api;
})(typeof window !== "undefined" ? window : globalThis);
