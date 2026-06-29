# Quality Checklist: Live ΡΑΑΕΥ data (Feature 003)

**Purpose**: Gate the ingestion path — parser fidelity, scenario coverage, and fail-closed honesty.
**Created**: 2026-06-29
**Feature**: [spec.md](../spec.md) · [data-model.md](../data-model.md) · [research.md](../research.md)

## Parser fidelity (real data)
- [x] CHK001 Parser validated against a real captured fixture (`oikiako-2026-06.full.json`), byte-verified
- [x] CHK002 Prices read as €/kWh on energycost.gr (no €/MWh division on this source)
- [x] CHK003 Consumption-tiered, dual-zone, and tiered-standing-charge shapes parsed
- [x] CHK004 `"Αορίστου Διάρκειας"`/blank contract → `null`; numeric terms parsed

## Honesty invariants (Constitution IV/V)
- [x] CHK005 Blank πάγιο → `null`; published `0.00` → `0` (never conflated)
- [x] CHK006 Price-pending tariffs quarantined into `pending`, never `rankable`
- [x] CHK007 Every rankable tariff has a real positive price
- [x] CHK008 Colour taken as the published fact; `deriveColour` only flags disagreement (no invented score)
- [x] CHK009 Parsing fails closed — unrecognised page → `[]` → seed fallback, exit success
- [x] CHK010 Every refresh stamps `asOf` (publication month); staleness behaviour holds

## Scenario coverage (cover all decision cases)
- [x] CHK011 All scenarios present & tested: PRICE_PENDING, TIERED_PRICE, DUAL_ZONE, TIERED_STANDING, OPEN_ENDED, ZERO_STANDING, CONDITIONAL_DISCOUNT, VARIATION, WELCOME_BENEFIT
- [x] CHK012 Welcome benefits extracted as facts (GIFT/CASHBACK/BILL_CREDIT/FREE_KWH + €value)

## Live transport (OPEN — see Feature 004)
- [ ] CHK013 Live data reaches the pipeline (WAF + JS rendering block headless fetch)
- [ ] CHK014 Monthly browser-capture step documented & repeatable into `samples/raaey/`
- [ ] CHK015 `refresh` promotes a verified capture into the cache (currently seed-only)

## Notes
- CHK001–CHK012 are done & green (53 tests). CHK013–CHK015 are the transport gap carried into Feature 004; until then `refresh` correctly stays on the seed and says so.
