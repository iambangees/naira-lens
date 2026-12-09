# Naira Lens

**What a dollar is really worth in Lagos.**

A one-page lens on the naira:

- **Live official USD→NGN rate** (plus GBP, EUR, AED, CAD, CNY), from the ExchangeRate-API open feed with a second public feed as fallback and cross-check.
- **Parallel market panel (estimate)** beside the official rate: the street cost of a dollar, read live from Binance P2P USDT ads (median of the top BUY-side ad prices, via `site/parallel-helpers.js`), with the premium % over the official rate, a source label and the fetch time. For GBP/EUR/AED/CAD/CNY the parallel figure is *derived* — the dollar's parallel premium applied to that currency's official rate — and the panel says so.
- **A 90-day chart** built from dated daily snapshots of a public currency API, with the period change spelled out (including the reminder that a rising ₦ number means a weaker naira).
- **"What that buys in Lagos"** — the converted amount translated into rough Lagos ballparks (minimum-wage months, bags of rice, litres of petrol, danfo rides…), clearly labelled as November 2026 ballparks, not a price list.
- **Two-way conversion** (foreign → ₦ and ₦ → foreign), quick-amount chips, and a copy-the-result button.

## Honesty rules baked in

- The headline rate is the **official mid-market rate**. The parallel/street rate is shown separately as a clearly labelled **estimate** from live Binance P2P USDT ads — never presented as a CBN rate, and never mixed into conversions (all conversions use the official rate).
- If the P2P feed fails or returns no ads, the parallel panel shows **"Parallel rate unavailable right now"** and hides the premium. It never invents a number and never re-presents a stale figure as live; a value fetched successfully is kept only for the current session and always labelled with its fetch time. (Note: Binance P2P geo-filters some IPs — from certain networks it returns HTTP 200 with zero ads, which the panel correctly treats as unavailable.)
- Lagos prices are labelled ballparks with their month, because Nigerian prices move fast.

## How it works

One static page (`site/index.html` + `site/parallel-helpers.js`); all fetching and maths happen in the visitor's browser against free, keyless public APIs. No backend, no tracking, no accounts.

Tests: `node test-unit.js` (median / premium / cross-currency derivation / P2P fetch with mocked responses) and `node test-browser.js` (headless page with the P2P feed mocked — ads present, and zero-ads unavailable state).

## Live

Published with GitHub Pages from this repo's `gh-pages` branch (the `site/` folder).
