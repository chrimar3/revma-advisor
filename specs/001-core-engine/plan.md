# Feature 001 — Plan

*Spec Kit `plan.md` — the HOW. Gated by the Constitution Check.*

## Technical context
- **Stack:** Bun + TypeScript. **JSON store, no DB** (Constitution VI). No framework, no backend.
- **Layout:** `src/domain/types.ts` (schema) · `src/core/{calculator,ranker,format}.ts` (PURE) · `src/data/store.ts` (JSON load/save) · `src/llm/{provider,deterministic,claude}.ts` · `src/cli.ts` · `src/headless.ts`.
- **Data:** `data/regulated.json` (from a real bill) + `data/tariffs.seed.json` (snapshot; Feature 003 refreshes it).

## Approach
1. Implement `calculator.ts` as pure functions: `supplyEnergyCost` (tiered + loyalty) → `calculateMonthly` (adds πάγιο, regulated, ΕΦΚ, VAT; tracks `unknownCostFields`/`isLowerBound` when a cost token is `null`).
2. `ranker.ts`: `evaluate` (eligibility + flags) and `rank` (eligible first; demote `isFloor || isLowerBound`; then by monthly total).
3. `provider.ts`: advisor factory — `deterministic` by default; `claude.ts` lazy-imported only when a key is present.
4. `deterministic.ts`: regex bill→profile extractor + Greek template narrator (confident / lower-bound / floor sections).
5. `cli.ts` (interactive, flags `--kwh --kva`) and `headless.ts` (`REVMA_ADVISOR=deterministic`, writes `reports/sample-report.md`).

## Constitution Check
- **I** ✅ all numbers in `src/core`; LLM optional, never computes.
- **II** ✅ single core; Feature 002 will port it under a self-test.
- **III** ✅ schema is facts; no scores.
- **IV** ✅ `null`≠`0`; lower-bound propagated + demoted.
- **V** ✅ floors demoted; energy-only; defer to energycost.gr.
- **VI** ✅ Bun/TS/JSON only; no DB/framework. **PASS.**

## Risks & mitigations
- Regulated-charge approximation (ΥΚΩ is tiered) → absolute totals slightly off for high users. *Mitigation:* identical across suppliers, so **ranking is unaffected**; disclose in output. Accept.
- Unknown πάγιο could mislead. *Mitigation:* AC2 — lower-bound demotion + "από/≥".
