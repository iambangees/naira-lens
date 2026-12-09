# Naira Lens FX relay

A tiny Cloudflare Worker that gives the Naira Lens page its parallel-market
rate.

## Why it exists

The parallel panel reads the street cost of a dollar from **Luno's public
USDT/NGN spot ticker** (`GET https://api.luno.com/api/1/ticker?pair=USDTNGN`).
Luno sends no CORS headers, so a browser cannot call that API directly. This
relay fetches the ticker server-side and re-serves it with
`Access-Control-Allow-Origin: *`. It holds no secrets, needs no API key, and
stores nothing.

(The panel originally used Binance P2P ads; Binance removed NGN P2P in 2024,
so that feed can never return data. Luno's spot ticker is the replacement.)

## What it does

On `GET /`:

1. Fetches the Luno ticker.
2. Validates it — pair must be `USDTNGN`, status `ACTIVE`, and bid / ask /
   last_trade must be positive numbers.
3. Responds with the mid-price:

```json
{ "pair": "USDTNGN", "bid": 1487.05, "ask": 1487.06, "last": 1487.05,
  "mid": 1487.055, "timestamp": 1796853298099, "source": "Luno" }
```

with `Cache-Control: public, max-age=60`, so Cloudflare's edge absorbs most
traffic and Luno sees at most ~1 request a minute per location.

On any failure — network error, non-200, inactive market, unusable numbers —
it responds **502** with `{ "error": "luno ticker unavailable", "source":
"Luno" }`. It never invents or carries forward a price; the site treats any
non-200 or malformed body as "parallel rate unavailable".

`OPTIONS` preflight is answered with the CORS headers; other methods get 405.

## Deployment

Deployed in Abubakar's Cloudflare account as the Worker **`naira-lens-fx`**:

**https://naira-lens-fx.iambangees.workers.dev/**

To redeploy after editing `worker.js`: Cloudflare dashboard → Workers &
Pages → `naira-lens-fx` → Edit code → paste the whole file → Deploy. No
environment variables or secrets are needed.

Tests: `node worker/test-worker.js` (loads the worker with a mocked Luno
fetch — success/mid maths, CORS + cache headers, and every failure shape).
