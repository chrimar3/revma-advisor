# Feature 001 — Tasks

*`tasks.md` — ordered. `[P]` = parallel. TDD: tests before implementation.*

## Setup
- [ ] T001 Init Bun + TS (`package.json` scripts: `test`, `demo`, `advise`, `seed`, `refresh`; `tsconfig`).
- [ ] T002 Author `src/domain/types.ts` from `data-model.md` (schema + enums, fact-tokens optional).
- [ ] T003 [P] Seed `data/regulated.json` (from a real bill) and `data/tariffs.seed.json` (snapshot).

## Tests first (must fail before T010+)
- [ ] T004 Test: `calculateMonthly` reproduces the real 228 kWh / 8 kVA bill within ±0.5€. (AC1)
- [ ] T005 [P] Test: tiered pricing (e.g. ΔΕΗ Γ1) blends correctly. 
- [ ] T006 [P] Test: `null` πάγιο → `isLowerBound=true`, `unknownCostFields=["standingCharge"]`; real `0` → not lower-bound. (AC2)
- [ ] T007 [P] Test: ranker demotes floor + lower-bound below confident; eligibility excludes ρήτρα when required. (AC2/AC3)

## Implementation
- [ ] T010 `src/core/calculator.ts` (pure; supplyEnergy + calculateMonthly + unknown tracking).
- [ ] T011 `src/core/ranker.ts` (evaluate + rank + flags).
- [ ] T012 [P] `src/core/format.ts` (Greek €, tabular).
- [ ] T013 `src/data/store.ts` (load seed/cache, no DB).
- [ ] T014 `src/llm/provider.ts` + `deterministic.ts` (regex extract + template narrator); `claude.ts` lazy.
- [ ] T015 `src/cli.ts` (interactive) and `src/headless.ts` (demo → `reports/sample-report.md`).

## Validate
- [ ] T020 `bun test` green. (AC1–AC3, AC6)
- [ ] T021 `bun run demo` produces a full report with **no key/model call**; confident #1 is the cheapest *known* tariff, unknown-πάγιο tariff shown as "από/≥". (AC5)

## Done when
All ACs pass; `demo` and `advise` run offline; every number originates in `src/core`.
