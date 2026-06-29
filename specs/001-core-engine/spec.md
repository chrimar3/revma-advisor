# Feature 001 — Core advisor engine

*Spec Kit `spec.md` — WHAT/WHY. Foundational feature: implementing it makes the project run (CLI + headless). No tech here.*
**Status:** Ready for plan · **Governs:** the deterministic heart of the product

## Why
A Greek residential customer cannot easily tell which electricity tariff fits their consumption: the official tools rank a single number for a kWh they must guess, hide the `+ΜΔ` floor, and aggregators are commission-conflicted. This feature is the engine that turns a consumption profile into an honest, deterministic recommendation.

## User-visible outcome
Given a profile (kWh/month, kVA, on-time payment, optional "no ρήτρα"), the user gets: one **confident** best choice, a full ranking with clean prices / `+ΜΔ` floors / lower-bounds **visually separated**, a savings figure vs their current tariff, and a "verify on energycost.gr" deferral. Runs offline with zero keys.

## Scope (in)
1. **Profile** input: kWh/month, kVA, on-time flag, requireNoExitPenalty (+ optional fact filters).
2. **Deterministic calculator**: supply energy (flat or tiered, minus on-time loyalty discount), πάγιο, regulated per-kWh charges, ΔΕΔΔΗΕ capacity (€/kVA/yr ÷12), ΕΦΚ, ΦΠΑ 6% → monthly + annual + effective €/kWh.
3. **Ranker**: eligibility (exclude with reason), demote `+ΜΔ` floors AND lower-bounds below confident options, honest flags.
4. **Deterministic narrator**: Greek prose report; confident pick, lower-bound ("από/≥"), floor, savings vs current, full table, disclaimer.
5. **Two run modes**: interactive CLI (`advise`) and headless demo (`demo`, zero keys, for CI/showcase).
6. **Optional Claude advisor** behind a factory: lazy-loaded only if a key is present; deterministic is the default.

## Out of scope
- Live data (Feature 003) · web UI (Feature 002) · night/dynamic-zone pricing maths.

## Acceptance criteria
- **AC1** Calculator reproduces a real Protergia bill (228 kWh, 8 kVA) within **±0.5€** energy total. *(Constitution I)*
- **AC2** A tariff with unknown (`null`) πάγιο yields `isLowerBound = true` and is **demoted** below confident options; never the headline winner. *(Constitution IV)*
- **AC3** `+ΜΔ` tariffs are flagged as floors and ranked after confident clean prices. *(Constitution V)*
- **AC4** Totals are energy-only (exclude municipal/ΕΡΤ); every report defers to energycost.gr.
- **AC5** `demo` runs to a full report with **no API key and no model call**.
- **AC6** All numbers come from `src/core`; the narrator never alters a value. *(Constitution I)*

## Success
A correct, offline, key-free recommendation engine that is honest by construction and unit-tested against reality.
