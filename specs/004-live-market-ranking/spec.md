# Feature 004 — Live-market ranking & price-pending honesty

*Spec Kit `spec.md` — WHAT/WHY. No technology choices here. Depends on Features 001 & 003.*
**Status:** Implemented 2026-06-29 — 62 tests green, CLI≡web self-test green.

## Why
Feature 003 built and validated a parser for the real ΡΑΑΕΥ market (47 rankable + 34 price-pending of 81), but the advisor still ranks the **11-tariff curated seed**. To be whole-of-market and trustworthy, `advise`/`demo`/web must rank the **real** market — and must handle, visibly and honestly, the ~40% of tariffs whose monthly price isn't published yet. Surfacing those as a quiet "price pending" list (never as a winner) is the feature's whole point.

## User-visible outcome
- The recommendation and full ranking reflect the **current real market** (the captured month), stamped with `asOf`.
- Tariffs without a published price for the month appear in a clearly separated **«Τιμή αναμένεται»** section — counted, never ranked, never the headline.
- Welcome benefits (δώρο/πίστωση/δωρεάν kWh) and tiered/dual-zone prices are surfaced as facts on the relevant rows.
- When no fresh capture exists, the tool ranks the last good data and says so (existing staleness behaviour).

## Scope (in)
1. Wire `parseEnergycostMarket` output into the pipeline: rank `rankable`, list `pending` separately.
2. Render the «Τιμή αναμένεται» section in CLI, headless report, and the web port (Constitution II — same split everywhere).
3. Surface `welcomeBenefit` and tier/zone facts in the ranking output (facts only — no scoring).
4. A documented, repeatable **monthly browser-capture** producing `samples/raaey/oikiako-YYYY-MM.full.json`, byte-verified.
5. `refresh` can promote a verified capture into `data/tariffs.cache.json` (still seed-fallback on absence).

## Out of scope
- Night/dynamic-zone *pricing* maths (zone stays a fact). 
- Any change to the calculator's per-tariff maths (Constitution I/II).
- The recommendation **reasoning/"why" narrative** — tracked separately (Feature 005).
- A headless/stealth WAF-bypassing fetch in CI (Constitution VI; capture stays human-in-the-loop).

## Acceptance criteria
- **AC1** Given a captured month, `demo`/`advise` rank only `rankable` tariffs; the confident #1 is a known-price tariff.
- **AC2** Given price-pending tariffs, they appear only in «Τιμή αναμένεται», counted, never in the ranking — in CLI, report, and web (Constitution IV/V).
- **AC3** Given a tariff with a welcome benefit / tiers / dual-zone, those facts are shown on its row.
- **AC4** Given no capture, the tool falls back to the last good data and shows `asOf` + staleness (no break).
- **AC5** The web self-test stays green and CLI≡web for the rankable set (Constitution II).
- **AC6** No new monetary logic in the calculator; `bun test` stays green.

## Success
The advisor ranks the live whole-of-market honestly: real winners up top, unknowns visibly parked, zero scoring, zero silent drops — the deterministic thesis at full market scale.
