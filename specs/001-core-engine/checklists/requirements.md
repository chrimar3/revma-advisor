# Quality Checklist: Core engine (Feature 001)

**Purpose**: Gate the trust anchor — the deterministic core's correctness and honesty invariants.
**Created**: 2026-06-29
**Feature**: [spec.md](../spec.md) · [data-model.md](../data-model.md) · [research.md](../research.md)

## Correctness (trust anchor)
- [x] CHK001 Calculator validated against a real bill (`calculator.test.ts`) and green
- [x] CHK002 Money formatting centralised in `format.ts` (comma decimal, `€`) — not hand-rolled
- [x] CHK003 ΡΑΑΕΥ €/MWh → €/kWh conversion applied exactly once, on ingest
- [x] CHK004 Totals are energy-only (municipal/ΕΡΤ excluded)

## Honesty invariants (Constitution)
- [x] CHK005 No money/ranking/eligibility value originates from the LLM (Art. I)
- [x] CHK006 `null` (unknown) is never coerced to `0`; unknown cost inputs set `isLowerBound` (Art. IV)
- [x] CHK007 A lower-bound total never out-ranks a fully-known option as the cheapest (Art. IV)
- [x] CHK008 `+ΜΔ` floors are demoted below confident prices, flagged, never the headline (Art. V)
- [x] CHK009 Schema stores facts only — no tool-assigned score/rating (Art. III); `providerSize` is raw

## Schema discipline
- [x] CHK010 Closed sets are enums, not free strings
- [x] CHK011 Every record carries `source` + `asOf`
- [x] CHK012 Unknown-vs-zero cases have explicit tests

## Notes
- Core is complete and green; this checklist is the regression gate when editing `src/core` — re-verify CHK005–CHK009 on any change.
