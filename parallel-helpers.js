/* Naira Lens — parallel-market helpers.
   Pure, testable functions for the Luno-based parallel-rate estimate.
   Loaded by index.html in the browser; required by test-unit.js in Node.

   The browser cannot call api.luno.com directly (Luno sends no CORS
   headers), so the page reads Luno's USDT/NGN mid-price through the tiny
   Naira Lens relay Worker (see worker/ in this repo), which fetches the
   Luno ticker server-side and re-serves it with CORS open. */
(function (global) {
  "use strict";

  var RELAY_URL = "https://naira-lens-fx.iambangees.workers.dev/";

  /* Parse a relay payload into { rate, bid, ask, last } where rate is the
     mid-price. Returns null for anything malformed — wrong pair, missing
     or unusable mid — never guesses. */
  function parseRelayPayload(payload) {
    if (!payload || typeof payload !== "object") return null;
    if (payload.pair !== "USDTNGN") return null;
    var mid = Number(payload.mid);
    if (!isFinite(mid) || mid <= 0) return null;
    function pos(v) { var n = Number(v); return isFinite(n) && n > 0 ? n : null; }
    return { rate: mid, bid: pos(payload.bid), ask: pos(payload.ask), last: pos(payload.last) };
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

  /* Fetch the parallel USD rate: Luno's USDT/NGN mid-price, read through
     the Naira Lens relay (USDT trades within a whisker of $1, so its naira
     mid-price is the street cost of a dollar). Resolves to { rate, at }
     on success, or null on ANY failure: network error, bad status, or an
     unusable payload. Never fabricates a number. */
  function fetchParallelUSD(fetchImpl) {
    return fetchImpl(RELAY_URL).then(function (r) {
      if (!r || !r.ok) return null;
      return r.json();
    }).then(function (payload) {
      var parsed = parseRelayPayload(payload);
      return parsed === null ? null : { rate: parsed.rate, at: new Date() };
    }).catch(function () { return null; });
  }

  var api = {
    RELAY_URL: RELAY_URL,
    parseRelayPayload: parseRelayPayload,
    premiumPct: premiumPct,
    deriveParallel: deriveParallel,
    fetchParallelUSD: fetchParallelUSD
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.NLParallel = api;
})(typeof window !== "undefined" ? window : globalThis);
