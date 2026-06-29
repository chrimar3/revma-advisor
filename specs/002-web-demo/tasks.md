# Feature 002 — Tasks

*`tasks.md` — ordered. `[P]` = parallel.*

## Tests / contract first
- [ ] T001 Pin the **golden numbers** from Feature 001 (228→48,96€; 254: EUNICE 36,30, Solar S1 37,39, current 52,85, ΔΕΗ Γ1 53,77) as the self-test asserts.

## Implementation
- [ ] T010 `web/index.html` skeleton: head (meta/description for GEO), static methodology section, form (kWh/kVA/toggles), results container, footer (asOf, energycost.gr, privacy).
- [ ] T011 Port `supplyEnergy` + `calcMonthly` (incl. `null`→lower-bound) + `rank` (demote floor||lowerBound) to in-page JS.
- [ ] T012 On-load **self-test**: assert golden numbers → red banner + console error on drift. (AC2)
- [ ] T013 `render`: confident headline + breakdown; sections confident / lower-bound ("από/≥") / floor / excluded; colour chips; savings vs current. (AC3)
- [ ] T014 [P] No-ρήτρα filter: exclude penalty tariffs + show excluded count note. (AC4)
- [ ] T015 [P] Shareable URL: write `?kwh=...` via try/catch; hydrate from `location.search` on load. (AC5)
- [ ] T016 [P] a11y + mobile + reduced-motion pass.

## Validate
- [ ] T020 Open with no server/key → full result renders; self-test passes (no banner). (AC1/AC2)
- [ ] T021 Cross-check ≥4 outputs equal the Feature 001 CLI to the cent. (Constitution II)
- [ ] T022 Toggle no-ρήτρα → 3 penalty tariffs move to "Εκτός κριτηρίων" + note updates. (AC4)

## Done when
The page runs key-free, the self-test matches the CLI to the cent, and floors/lower-bounds are never the confident headline.
