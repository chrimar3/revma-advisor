# Feature 003 — Quickstart (run & validate)

*How to refresh live data, capture a fixture, and confirm the parser + honesty behaviour.*

## Prerequisites
- Bun. For a live capture: a browser session that can reach **energycost.gr** (the source moved there from invoices.rae.gr and sits behind a WAF).

## Run the deterministic path (no network needed)
```bash
bun test src/data/                     # parser + fallback + scenario-coverage tests
bun run refresh                        # live attempt; fails closed → seed, stamps asOf
```
Expected `refresh` when the live source is unreachable/migrating:
```
[ingest] cached 11 tariffs from seed  (live unavailable → seed snapshot)
```
…and `data/tariffs.cache.json` `_meta` shows `source:"seed"`, `asOf:"YYYY-MM"` (AC3 + AC5).

## Validate the parser against real data
```bash
bun test src/data/energycost.test.ts   # parses samples/raaey/oikiako-2026-06.full.json
```
Expected: **47 rankable + 34 price-pending = 81**; every decision scenario present (PRICE_PENDING, TIERED_PRICE, DUAL_ZONE, TIERED_STANDING, OPEN_ENDED, ZERO_STANDING, CONDITIONAL_DISCOUNT, VARIATION, WELCOME_BENEFIT); published colour retained 100%, structural cross-check ≥90%.

## Capture a fresh monthly fixture (human-in-the-loop)
The live source is WAF-protected + JS-rendered, so a headless fetch can't read it. To refresh the month:
1. Open the residential-electricity calculator on energycost.gr in a real browser.
2. Extract the `#billing_table` rows (provider, name, `color_*` class, base/discount πάγιο + price, conditions, contract, notes) into `samples/raaey/oikiako-YYYY-MM.full.json` using the `fields` order in [data-model](./data-model.md).
3. Verify byte-fidelity (hash the JSON at capture time and on disk — they must match), then `bun test src/data/`.
4. Validate & promote it (Feature 004): `bun run refresh -- --from-capture samples/raaey/oikiako-YYYY-MM.full.json` — parses the market, refuses junk (fail closed), and writes the rankable set + `asOf` to the cache. `loadMarket` then ranks it (the newest committed `*.full.json` wins), with price-pending tariffs parked in «Τιμή αναμένεται».

## Honesty checks (the point of the feature)
- Price-pending tariffs (`«Η τιμή δεν είναι ακόμα γνωστή»`) appear in `pending`, **never** in `rankable`. *(Constitution IV/V)*
- A blank πάγιο stays `null`; a published `0.00` stays `0` — never conflated.
- A bad/garbage fetch returns `[]` and the tool keeps the last good seed/cache, exiting success.
