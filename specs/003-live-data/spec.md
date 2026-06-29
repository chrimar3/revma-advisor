# Feature 003 — Live ΡΑΑΕΥ data

*Spec Kit `spec.md` — the WHAT and WHY. No technology choices here (those live in `plan.md`).*
**Status:** Implemented + parser validated against REAL data 2026-06-29. Source migrated `invoices.rae.gr` → `energycost.gr` (WAF + JS DataTables); prices now €/kWh, colour published. T001/T002/T004/T011 done against an 18-row real fixture. Open: live-fetch **transport** (WAF blocks headless fetch → needs a browser capture step; likely a 003.1/004 amendment). `refresh` falls back to seed per AC3 until wired. See `tasks.md`.

## Why
v1 ranks an embedded June-2026 **seed snapshot** of ~11 tariffs. For the recommendation to be trustworthy and whole-of-market, the tool must rank the **current, full** set of tariffs the regulator publishes — refreshed as the market changes (monthly), without a human re-typing data.

## User-visible outcome
- A user always sees tariffs that reflect the **current month's** published list, stamped with an `asOf` they can see.
- When fresh data can't be fetched, the tool still works on the last good data and says so (staleness banner) — it never breaks or shows nothing.

## Scope (in)
1. Fetch the residential tariff list from the official ΡΑΑΕΥ publication and parse it into the existing tariff shape.
2. Derive each tariff's colour/category (Μπλε/Πράσινο/Κίτρινο/Πορτοκαλί) reliably.
3. Extract the structured **fact-tokens** the schema already defines (discount conditions, zone, green, etc.) from the published fields — facts only, no scoring (Constitution III).
4. Refresh **monthly**, write a dated cache, and fall back to the committed seed on any failure.
5. Stamp every refresh with `asOf`; surface staleness past ~2 months.

## Out of scope
- Scraping commercial aggregators (Constitution V; legal/brand risk).
- Daily refresh (market changes on the 1st).
- Night/dynamic-zone *pricing* maths (modelled later); zone is captured as a fact only.
- Any change to the calculator/ranker maths.

## Acceptance criteria
- **AC1** Given the published list is reachable, when refresh runs, then the store contains the current tariffs with correct price, πάγιο (or `null` if unpublished — Constitution IV), and colour.
- **AC2** Given a tariff with no published πάγιο, when parsed, then `standingChargePerMonth` is `null` (never `0`).
- **AC3** Given the source is unreachable or malformed, when refresh runs, then the tool falls back to the seed and exits success, logging the fallback.
- **AC4** Given a parsed tariff, when its category is determined, then colour is correct for ≥95% of rows on a captured fixture (cross-checked by structure).
- **AC5** Given any refresh, then `asOf` is set to the publication month and the existing staleness banner behaviour holds.
- **AC6** No new monetary logic is introduced; `bun test` and the web self-test remain green.

## Success
Rankings reflect the live, full market; zero manual data entry; no regression in correctness or honesty behaviour.
