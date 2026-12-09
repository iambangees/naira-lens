# Naira Lens

**What a dollar is really worth in Lagos.**

A one-page lens on the naira:

- **Live official USD→NGN rate** (plus GBP, EUR, AED, CAD, CNY), from the ExchangeRate-API open feed with a second public feed as fallback and cross-check.
- **Parallel market panel (estimate)** beside the official rate: the street cost of a dollar, from **Luno's live USDT/NGN spot price** (the mid-price, read via `site/parallel-helpers.js` through the relay in `worker/`), with the premium % over the official rate, a source label and the fetch time. For GBP/EUR/AED/CAD/CNY the parallel figure is *derived* — the dollar's parallel premium applied to that currency's official rate — and the panel says so.
- **A 90-day chart** built from dated daily snapshots of a public currency API, with the period change spelled out (including the reminder that a rising ₦ number means a weaker naira).
- **"What that buys in Lagos"** — the converted amount translated into rough Lagos ballparks (minimum-wage months, bags of rice, litres of petrol, danfo rides…), clearly labelled as November 2026 ballparks, not a price list.
- **Two-way conversion** (foreign → ₦ and ₦ → foreign), quick-amount chips, and a copy-the-result button.

## Honesty rules baked in

- The headline rate is the **official mid-market rate**. The parallel/street rate is shown separately as a clearly labelled **estimate** from Luno's live USDT/NGN spot price (USDT trades within a whisker of $1) — never presented as a CBN rate, and never mixed into conversions (all conversions use the official rate).
- If the Luno feed or the relay fails or returns an unusable payload, the parallel panel shows **"Parallel rate unavailable right now"** and hides the premium. It never invents a number and never re-presents a stale figure as live; a value fetched successfully is kept only for the current session and always labelled with its fetch time. (The panel originally used Binance P2P ads; Binance removed NGN P2P in 2024, so that feed is dead — Luno's spot ticker replaced it.)
- Lagos prices are labelled ballparks with their month, because Nigerian prices move fast.

## How it works

One static page (`site/index.html` + `site/parallel-helpers.js`); the official rate is fetched in the visitor's browser against free, keyless public APIs. The parallel rate has one extra hop: Luno sends no CORS headers, so browsers can't call it directly — a tiny Cloudflare Worker (`worker/worker.js`, deployed as `naira-lens-fx`) fetches Luno's ticker server-side and re-serves the mid-price with CORS open and a 60-second cache. No tracking, no accounts.

Tests: `node test-unit.js` (relay payload parsing / premium / cross-currency derivation / relay fetch with mocked responses), `node test-browser.js` (headless page with the relay mocked — live mid price, and relay-down unavailable state), and `node worker/test-worker.js` (the relay itself, with Luno mocked).

## Live

Published with GitHub Pages from this repo's `gh-pages` branch (the `site/` folder).
