# Project: revma-advisor

Greek electricity-tariff advisor — an Arogos.ai showcase/lead-magnet. **Bun + TypeScript + JSON store (no DB).** Deterministic core, thin LLM edges.

## Core invariants (read first)

1. **The LLM never produces a number.** All money, ranking, and eligibility come from pure code in `src/core`. The LLM only extracts a profile from a bill and writes prose.
2. **One source of truth for the math.** `web/index.html` ports the SAME calculator/ranker as the CLI. Never reimplement it — keep the port in sync and the on-load self-test green.
3. **`null` = UNKNOWN, `0` = real zero — never conflate.** Unknown cost inputs propagate `isLowerBound`; never present them as the confident cheapest.
4. **Schema = verifiable facts, zero scoring.** Tariff tokens are facts (e.g. `providerSize` is a raw market fact, never a "reliability" rating).
5. **Honesty by default.** `+ΜΔ` floors and lower-bounds are demoted, never the headline winner; every output defers to energycost.gr.

## Build & test commands

- `bun test` — run core tests (calculator is validated against a real bill; must stay green)
- `bun run demo` — headless deterministic report, zero keys → `reports/sample-report.md`
- `bun run advise -- --kwh 254 --kva 8` — interactive advice
- `bun run refresh` — pull current tariffs from invoices.rae.gr (falls back to seed)

## Architecture

- `src/core` — PURE deterministic: `calculator.ts` (trust anchor), `ranker.ts`, `format.ts`
- `src/domain/types.ts` — the fact-token schema (single shared vocabulary)
- `src/data` — `store.ts` (JSON load/save, no DB), `ingest.ts` (monthly ΡΑΑΕΥ fetch+parse, seed fallback)
- `src/llm` — `provider.ts` (advisor factory), `deterministic.ts` (regex extract + template narrator), `claude.ts` (optional, lazy)
- `src/cli.ts` (interactive) · `src/headless.ts` (demo)
- `web/index.html` — single-file client-side demo: ports the core to JS + self-test
- `data/` seed+regulated JSON · `.specify/memory/constitution.md` · `specs/` (spec-driven features)

## Code style

- User-facing strings in **Greek**; code/identifiers in English.
- Money formatting lives in `format.ts` (comma decimal, `€` suffix) — don't hand-roll it.
- Totals are **energy-only** — exclude municipal/ΕΡΤ charges (identical across suppliers).

## Anti-patterns

- Never reimplement the calculator in browser JS — port the tested core, keep the self-test green.
- Never let the LLM compute or rank — use `src/core`; the LLM only extracts/narrates.
- Never treat a `null` standing charge as `0` silently — propagate `isLowerBound`.
- Never add a score/rating to a tariff token — store the raw fact, let the user weigh it.
- Never wire headless `claude -p` into the refresh CI — keep it deterministic; use **interactive** Claude for the messy «Παρατηρήσεις» free-text.
- Never add SQLite / a framework / a backend for v1 — JSON + vanilla. Scale only on a stated trigger (e.g. B2B portfolio → DB + backend).

## Workflow

- Refresh data **monthly** (market changes on the 1st), not daily.
- After editing `src/core`: run `bun test` AND re-check the web self-test numbers match.
- Architecture is fixed: static client-side, deterministic core (see `specs/` + the constitution). Don't re-litigate without a stated trigger.

## Remember (the 5 that matter)

LLM never makes a number · one source of truth (CLI≡web, self-test green) · `null`≠`0` (lower-bound) · facts not scores · floors/lower-bounds never the confident winner, defer to energycost.gr.

## Compaction instructions

When compacting, preserve:
1. Current task progress and next steps
2. File paths modified this session
3. Architectural decisions and rationale (and which spec / constitution article they touch)
4. Test results (`bun test`) and web self-test status

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
<!-- SPECKIT END -->
