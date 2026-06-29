# Feature 001 — Research & decisions

*Spec Kit `research.md` — the technical choices behind the core engine and why. Each became a Constitution article; this is the reasoning trail.*

## D1 — Deterministic core, LLM only at the edges
**Decision:** every money/ranking/eligibility value comes from pure code in `src/core`; the LLM only extracts a profile and writes prose.
**Why:** correctness *is* the product. A stochastic component can't be unit-tested against a real bill, and a wrong number destroys trust irreversibly. → Constitution I.
**Rejected:** "LLM computes the bill" (unverifiable, non-reproducible), "LLM ranks" (no audit trail).

## D2 — JSON store, no database
**Decision:** an in-memory array loaded from committed JSON (`store.ts`), not SQLite/Postgres.
**Why:** the dataset is ~30–200 read-mostly rows refreshed monthly. A DB adds schema/setup/ops cost and buys nothing at this scale. Diffable, instant, zero setup. → Constitution VI.
**Trigger to revisit (stated, not hidden):** B2B portfolio / many supply points → DB + backend + auth.

## D3 — `null` = UNKNOWN, never `0`
**Decision:** unknown cost inputs (e.g. unpublished πάγιο) are `null` and propagate `CostBreakdown.isLowerBound`; the total is shown as «από/≥» and may never out-rank a fully-known option.
**Why:** silently treating unknown-as-zero produces a *confidently wrong* "cheapest". The one failure mode the tool exists to avoid. → Constitution IV.

## D4 — Facts, not scores
**Decision:** the schema stores only verifiable ΡΑΑΕΥ/provider facts (e.g. `providerSize` = raw market size). No tool-assigned rating anywhere.
**Why:** preference direction belongs to the user. A "reliability score" is an opinion masquerading as data and invites bias/liability. → Constitution III.

## D5 — Trust anchor: validate the calculator against a real bill
**Decision:** `calculator.test.ts` pins outputs to a known real Protergia bill; these same numbers are the web self-test's golden set.
**Why:** one concrete, real-world fixture catches unit-conversion and regulated-charge errors that synthetic tests miss.

## D6 — Energy-only totals
**Decision:** totals exclude municipal/ΕΡΤ charges (~14€/mo, identical across suppliers).
**Why:** including a constant that's equal for every option only inflates numbers and obscures the comparison; the report states this explicitly and defers to energycost.gr. → Constitution V.

## D7 — Floors are demoted, not hidden
**Decision:** `+ΜΔ` (variation-mechanism) prices are floors; `ranker.ts` ranks them after confident prices (`demoteFloors`), flagged, never the headline.
**Why:** a floating floor presented as "cheapest" is dishonest; removing them entirely loses real options. Separate-and-label is the honest middle. → Constitution V.
