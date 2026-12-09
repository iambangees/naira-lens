/* Naira Lens FX relay
   A single-file Cloudflare Worker (no build step): paste this whole file
   into the Cloudflare dashboard editor and deploy. See worker/README.md.

   Why this exists: Naira Lens shows a parallel-market estimate from Luno's
   public USDT/NGN spot ticker, but Luno sends no CORS headers, so a browser
   cannot call api.luno.com directly. This relay fetches the ticker
   server-side and re-serves the mid-price with CORS open. It holds no
   secrets and stores nothing.

   Deployed as the Worker "naira-lens-fx":
     https://naira-lens-fx.iambangees.workers.dev/

   On any upstream problem it answers 502 with a JSON error — it never
   invents or carries forward a price. */

"use strict";

var LUNO_TICKER_URL = "https://api.luno.com/api/1/ticker?pair=USDTNGN";

var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function jsonResponse(status, obj, extraHeaders) {
  var headers = { "Content-Type": "application/json" };
  var k;
  for (k in CORS_HEADERS) headers[k] = CORS_HEADERS[k];
  if (extraHeaders) for (k in extraHeaders) headers[k] = extraHeaders[k];
  return new Response(JSON.stringify(obj), { status: status, headers: headers });
}

function positiveNumber(v) {
  var n = Number(v);
  return isFinite(n) && n > 0 ? n : null;
}

/* Validate a Luno ticker payload and shape the relay response body.
   Returns null for anything unusable: wrong pair, market not ACTIVE,
   or bid/ask/last_trade not positive numbers. Never guesses. */
function parseTicker(payload) {
  if (!payload || typeof payload !== "object") return null;
  if (payload.pair !== "USDTNGN") return null;
  if (payload.status !== "ACTIVE") return null;
  var bid = positiveNumber(payload.bid);
  var ask = positiveNumber(payload.ask);
  var last = positiveNumber(payload.last_trade);
  if (bid === null || ask === null || last === null) return null;
  return {
    pair: "USDTNGN",
    bid: bid,
    ask: ask,
    last: last,
    mid: (bid + ask) / 2,
    timestamp: Number(payload.timestamp) || null,
    source: "Luno"
  };
}

var worker = {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== "GET") {
      return jsonResponse(405, { error: "method not allowed", source: "Luno" }, { "Cache-Control": "no-store" });
    }
    try {
      var upstream = await fetch(LUNO_TICKER_URL, { headers: { "Accept": "application/json" } });
      if (!upstream.ok) throw new Error("luno http " + upstream.status);
      var parsed = parseTicker(await upstream.json());
      if (!parsed) throw new Error("luno payload unusable");
      return jsonResponse(200, parsed, { "Cache-Control": "public, max-age=60" });
    } catch (e) {
      return jsonResponse(502, { error: "luno ticker unavailable", source: "Luno" }, { "Cache-Control": "no-store" });
    }
  }
};

export default worker;
