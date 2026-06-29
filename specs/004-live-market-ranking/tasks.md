# Feature 004 — Tasks

*Spec Kit `tasks.md` — ordered for execution. `[P]` = parallelisable. TDD: tests before implementation.*

## Tests first (must fail before T010+)
- [X] T001 [P] Test: `loadMarket()` prefers a captured `oikiako-*.full.json` → `{rankable:47, pending:34, asOf}`; with none → seed as rankable, `pending:[]`. (AC1, AC4)
- [X] T002 [P] Test: `rank()` receives only `rankable`; no `PendingTariff` ever enters the ranked output. (AC2)
- [X] T003 [P] Test: narrator renders a «Τιμή αναμένεται» block with the pending count and no price/rank. (AC2)
- [X] T004 [P] Test: a rankable row with `welcomeBenefit`/tiers/zone shows those facts; rows carry no score. (AC3)
- [X] T005 [P] Test: web self-test includes a pending-row case and the rankable golden numbers still match. (AC5)

## Implementation
- [X] T010 Add `loadMarket()` to `src/data/store.ts` (capture → `parseEnergycostMarket`, else seed); keep `loadTariffs()` = rankable for back-compat.
- [X] T011 Thread `{rankable, pending, asOf}` through `pipeline.ts` → `headless.ts`/`cli.ts` (rank rankable; pass pending to the narrator).
- [X] T012 Extend `deterministic.ts`: «Τιμή αναμένεται» section (provider/name/colour/contract + welcomeBenefit) + fact annotations on rankable rows.
- [X] T013 Port the pending split + fact annotations into `web/index.html`; add the pending self-test case (Constitution II).
- [X] T014 Add `refresh --from-capture <file>`: byte-hash + schema validate, then write `data/tariffs.cache.json`; seed fallback unchanged.

## Integration & guardrails
- [X] T020 Verify `bun test` (incl. existing 53) + web self-test green; calculator/ranker maths untouched. (AC6)
- [X] T021 [P] Update `quickstart.md` with the monthly browser-capture + `--from-capture` promotion steps.
- [X] T022 [P] Refresh the headless `reports/sample-report.md` against the captured market; confirm pending block renders.

## Done when
`demo`/`advise`/web rank the real captured market with price-pending parked in «Τιμή αναμένεται» (counted, never ranked), welcome-benefit/tier/zone facts surfaced, CLI≡web self-test green, and the calculator untouched (Constitution I, II, IV, V, VI).
