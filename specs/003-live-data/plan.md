# Feature 003 — Plan

*Spec Kit `plan.md` — the technical HOW. Gated by the Constitution Check below.*

## Technical context
- **Source:** `invoices.rae.gr/oikiako/` — server-rendered HTML; category is selectable (default ειδικό/«πράσινο»); ΡΑΑΕΥ supplies colour markings. Supply price is published pre-discounted, in €/MWh.
- **Stack:** existing — Bun + TypeScript, JSON store (`src/data/store.ts`), `src/data/ingest.ts` already stubs the fetch + seed fallback.
- **No new runtime dependency** if Bun's `fetch` + a small HTML parse suffice; a lightweight HTML parser is permitted (two-way door).

## Approach
1. **Fetch per category** so colour is known from the queried view; cross-check by deriving from structure (variation mechanism → Κίτρινο · fixed ≥12-mo → Μπλε · common special formula → Πράσινο · hourly/smart-meter → Πορτοκαλί).
2. **Normalise units on ingest:** €/MWh → €/kWh (÷1000). Unpublished πάγιο → `null` (Constitution IV).
3. **Map the «Παρατηρήσεις»/condition fields → fact-tokens** (`discountConditions`, `zone`, `green`, …). For free-text that resists rules, use Claude **interactively** during the monthly refresh — NOT headless `claude -p` in CI (keeps the automated path deterministic & off the metered billing path).
4. **Write `data/tariffs.cache.json`** with `asOf` = publication month; pipeline already prefers cache over seed; seed remains the committed fallback.
5. **Schedule** via a free GitHub Action (deterministic fetch+parse); the LLM token-mapping step, if used, is a separate human-in-the-loop interactive run.

## Data model touchpoints
No schema change — the fact-tokens already exist in `src/domain/types.ts`. This feature *populates* them; it does not extend the model.

## Constitution Check
- **I (deterministic core):** ✅ parser feeds data; no maths added. LLM only at the messy-text edge, interactively.
- **II (single source of truth):** ✅ no calculator change; web port + self-test untouched.
- **III (facts not scores):** ✅ extract published facts only; no ratings.
- **IV (unknown explicit):** ✅ unpublished πάγιο → `null`.
- **V (honesty):** ✅ official source only; no aggregators.
- **VI (simplicity):** ✅ reuses store/ingest; at most one small parser dep (two-way door). **PASS.**

## Risks & mitigations
- ΡΑΑΕΥ HTML changes shape → parser breaks. *Mitigation:* seed fallback + a captured fixture in tests; fail closed to last good cache.
- Network allowlist blocks the host in some envs. *Mitigation:* fetch only in the Action / interactive run; never required to render the demo.
- Colour mis-derivation on edge rows. *Mitigation:* AC4 fixture threshold + structural cross-check.
