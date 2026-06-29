# Feature 003 — Tasks

*Spec Kit `tasks.md` — ordered for execution. `[P]` = parallelisable. TDD: tests before implementation.*
*Implementation status as of 2026-06-29. `[X]` done · `[~]` partial/blocked on live source · `[ ]` not started.*
*Live source `invoices.rae.gr/oikiako/` was returning **HTTP 503 (site migration)** at implementation time → the real tariff-table fixture and full HTML extraction are deferred; everything HTML-shape-independent is implemented and tested.*

## High-fidelity full capture 2026-06-29 (all 81 rows)
`samples/raaey/oikiako-2026-06.full.json` — the **complete live 81-row residential list**, captured via browser and verified **byte-for-byte** (FNV-style checksum computed in-page == on-disk). `parseEnergycostMarket` splits it into **47 rankable** (price known) + **34 price-pending** (June price announced in July → Article IV/V: surfaced, never ranked). Scenario coverage proven by tests: PRICE_PENDING(34), VARIATION(47), CONDITIONAL_DISCOUNT(42), OPEN_ENDED(17), ZERO_STANDING(11), TIERED_PRICE(9), WELCOME_BENEFIT(5), DUAL_ZONE(4), TIERED_STANDING(3). New parser facts: `parseStandingCharge` (tiered πάγιο), `detectWelcomeBenefit` (gift/credit/free-kWh, €value), `classifyScenarios`. 53 tests green.

## ⚠️ Source migration discovered 2026-06-29 (browser capture)
`invoices.rae.gr/oikiako` now 503-redirects to **energycost.gr**, which is (a) behind an **Incapsula WAF** and (b) a **JS-rendered DataTables grid** — so a headless Bun `fetch` gets the WAF challenge, not data. Real data was captured via an authenticated browser session. Two schema facts changed: **prices are already €/kWh** (no €/MWh division), and **colour is a published fact** (`color_yellow|blue|green` CSS class), not something to derive. New parser path: `parseEnergycostFixture` / `energycostRowToTariff` in `src/data/raaey.ts`, tested against `samples/raaey/oikiako-2026-06.fixture.json` (18 real rows, 6 per colour). *The live-fetch transport (browser/WAF) is now a separate open concern — see note below.*

## Setup
- [X] T001 Capture a real ΡΑΑΕΥ response into `samples/raaey/` as test fixtures (no live calls in tests). — *`oikiako-2026-06.fixture.json` = 18 real rows captured from energycost.gr (6 per published colour, incl. tiered & dual-zone prices). Plus `oikiako-503-migration.html` for the fail-closed test.*

## Tests first (must fail before T010+)
- [X] T002 [P] Test: parse fixture → tariffs with correct price, provider, name. (AC1) — *`energycost.test.ts`: real rows → Tariff, incl. plain/tiered/dual-zone price shapes and loyalty discount.*
- [X] T003 [P] Test: tariff with no published πάγιο → `standingChargePerMonth === null`. (AC2) — *plus a real published `0.00` πάγιο stays `0`, not null.*
- [X] T004 [P] Test: colour correct for ≥95% of fixture rows. (AC4) — *Published colour retained 100%; structural cross-check agrees 94.4% (17/18), the one flag being the known GREEN-special-with-committed-term vs BLUE ambiguity — which is why ΡΑΑΕΥ publishes colour.*
- [X] T005 [P] Test: unreachable/malformed source → `refresh()` returns seed + success. (AC3)
- [X] T006 [P] Test: `asOf` set to publication month on cache write. (AC5)

## Implementation
- [X] T010 Implement `fetchFromRaaey(category)` in `src/data/ingest.ts` (Bun fetch + timeout + UA). — *Fetch + fail-closed wiring; parses via `parseRaaeyHtml` → `normaliseRaaeyRow`.*
- [X] T011 Implement the parser → `Tariff[]` (unit normalise, πάγιο `null` when absent). — *Two paths in `src/data/raaey.ts`: legacy `parseRaaeyHtml` (fails closed on the old HTML/error pages) **and** `parseEnergycostFixture`/`energycostRowToTariff`/`parseSupplyPrice`/`parseContract` for the live energycost.gr structure — handles consumption-tiered & dual-zone prices, `Αορίστου Διάρκειας`→`null`, published colour, €/kWh (no MWh division). All tested against real rows.*
- [X] T012 Implement `deriveColour(row, category)` with structural cross-check. — *`src/data/raaey.ts`.*
- [X] T013 Map condition/«Παρατηρήσεις» fields → fact-tokens (`discountConditions`, `zone`, `green`). Rules first; flag rows needing interactive LLM mapping. — *`mapConditionTokens`, rules-based, facts only.*
- [X] T014 Wire `refresh({live:true})` → write `data/tariffs.cache.json` with `asOf`; seed fallback on any throw.

## Integration & guardrails
- [X] T020 Verify `bun test` (incl. existing 8) and the web self-test stay green. (AC6) — *26 pass / 0 fail; core untouched so the web golden self-test is unaffected.*
- [X] T021 [P] Add the monthly GitHub Action (deterministic fetch+parse; no `claude -p`). — *`.github/workflows/refresh.yml` (cron 2nd of month + dispatch; uploads cache for human-in-the-loop promotion).*
- [X] T022 [P] Update the `specs/003` status note + bump the `asOf` stamp. — *Status note below; cache stamps `asOf: 2026-06`.*

## Done when
All ACs pass, fixtures cover the failure path, and a `refresh` populates the cache while the calculator/ranker remain untouched (Constitution I, II, VI).

## Implementation note (2026-06-29)
All of 003's parse/normalise scope is implemented and tested — including T001/T011/T004 against **real captured data** from the migrated source. 39 tests green; calculator/ranker untouched (Articles I/II/VI hold).

### New open concern (beyond original 003 scope): live-fetch transport
The spec assumed a server-side `fetch` of server-rendered HTML. That assumption is now void: energycost.gr is behind a WAF and renders rows with client-side JS, so the deterministic `fetchFromRaaey` (Bun `fetch`) can't reach the data — it correctly fails closed to the seed (AC3). Getting live data into the pipeline now needs one of:
1. a **browser-based capture** step (authenticated session passes the WAF; extract `#billing_table` rows → `parseEnergycostFixture`), run human-in-the-loop monthly; or
2. a **headful/stealth fetch** in the Action (heavier; brittle against WAF changes).

Recommend option 1 (matches the "interactive monthly refresh" principle in plan.md §3/§5 and Constitution VI). This warrants a short spec amendment (003.1 or a new 004) rather than silently widening 003. Until wired, `refresh` stays on the seed and says so.
