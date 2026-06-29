# Feature 004 — Plan

*Spec Kit `plan.md` — the technical HOW. Gated by the Constitution Check below.*

## Technical context
- **Inputs exist:** `parseEnergycostMarket(fixture, asOf)` → `{ rankable: Tariff[], pending: PendingTariff[], scenarios }` (Feature 003, tested). Fixture: `samples/raaey/oikiako-YYYY-MM.full.json`, byte-verified.
- **Stack:** existing — Bun + TS, JSON store, pure `src/core`. No new runtime dependency.
- **Surfaces to touch:** `src/data/store.ts`/`ingest.ts` (load market), `src/llm/deterministic.ts` (render pending section + facts), `src/headless.ts`/`cli.ts` (pass-through), `web/index.html` (port the split + self-test).

## Approach
1. **Load path:** add `loadMarket()` to `store.ts` returning `{ rankable, pending, asOf }` — prefers a captured `oikiako-*.full.json` (via `parseEnergycostMarket`), else the existing seed (as `rankable`, `pending: []`). `loadTariffs()` stays for back-compat = the rankable set.
2. **Rank:** feed `rankable` to the existing `rank()` unchanged (no maths change). `pending` bypasses ranking entirely.
3. **Render:** extend the deterministic narrator + `rankTable` to (a) print a «Τιμή αναμένεται» block listing `pending` (provider/name/colour/contract + any welcomeBenefit), and (b) annotate rankable rows with `welcomeBenefit`/tier/zone facts. No row gets a score.
4. **Web parity:** port the same split + facts to `web/index.html`; extend the on-load self-test with one pending-row case (Constitution II).
5. **Capture/refresh:** document the monthly browser-capture in `quickstart.md`; add `refresh --from-capture <file>` that validates (byte-hash + schema) and writes the cache; unchanged seed fallback otherwise.

## Data model touchpoints
No `Tariff` change. Consumes `PendingTariff` + `parseEnergycostMarket` from Feature 003. `store.ts` cache `_meta` already carries `asOf`/`source`.

## Constitution Check
- **I (deterministic core):** ✅ ranking/rendering are pure code; LLM untouched; no number from an LLM.
- **II (single source of truth):** ✅ the pending-split + facts are ported to web with a self-test case; calculator unchanged.
- **III (facts not scores):** ✅ welcomeBenefit/tier/zone shown as facts; pending carries no rating.
- **IV (unknown explicit):** ✅ price-pending = the unknown made visible; never ranked, never headline.
- **V (honesty):** ✅ pending separated & counted; defers to energycost.gr; energy-only.
- **VI (simplicity):** ✅ reuses store/ranker/narrator; no DB/framework; capture stays human-in-the-loop. **PASS.**

## Risks & mitigations
- Web port drifts from the new CLI split → *self-test case for a pending row; CLI≡web gate.*
- A capture file is malformed/stale → *validate (byte-hash + row schema) before promoting; else seed fallback (AC4).*
- Pending list dominates the screen (~40 rows) → *collapse by default / show count + expander; never interleaved with the ranking.*
