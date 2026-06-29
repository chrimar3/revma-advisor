# Feature 002 — Data model

*Spec Kit `data-model.md`. The web demo introduces NO new domain entities — it is a faithful port of Feature 001's model (Constitution II). What it adds is two boundary contracts: the **URL state** it hydrates from and the **golden self-test** that pins the ported maths.*

## Reused (unchanged) entities
`Tariff`, `Profile`, `RegulatedCharges`, `CostBreakdown` — exactly as in [001 data-model](../001-core-engine/data-model.md). The in-page JS port mirrors these shapes and the calculator/ranker logic verbatim; it MUST NOT diverge (Constitution II — a second copy of the trust anchor is the cardinal failure).

## New boundary contract — URL state (shareable input)
Query string that hydrates the inputs on load and is rewritten on change. All optional; absent → default.

| Param | Maps to | Type | Default |
|---|---|---|---|
| `kwh` | `Profile.kwhPerMonth` | number > 0 | (empty, user must enter) |
| `kva` | `Profile.kvaPower` | number | `8` |
| `ontime` | `Profile.onTimePayment` | `0\|1` | `1` |
| `norhtra` | `Profile.requireNoExitPenalty` | `0\|1` | `0` |

Rules: never put anything but these scalars in the URL (no personal data — privacy). A URL-sync failure (sandbox / `file://`) MUST be caught and never block rendering (AC5).

## New boundary contract — golden self-test
A frozen set of `(input → expected number)` cases asserted on page load, proving the port equals the tested core (Constitution II / AC2).

| Input | Asserted output |
|---|---|
| 228 kWh | `48,96€` |
| 254 kWh, EUNICE Home Flow X | `από 36,30€` (lower-bound, demoted) |
| 254 kWh, Solar Energy Οικιακό S1 | `37,39€` (confident #1) |
| 254 kWh, current (Protergia) | `52,85€` |

On any mismatch → red banner, results suppressed. The numbers are the SAME constants `bun test` asserts in `src/core/calculator.test.ts`; changing the core requires updating both in one change.

## Conventions (inherited + web-specific)
1. Money formatting identical to `format.ts` (comma decimal, `€` suffix) — ported, not re-invented.
2. Totals are energy-only (exclude municipal/ΕΡΤ), same as the CLI.
3. Confident headline is never a `+ΜΔ` floor or a lower-bound (Constitution IV/V) — the port carries the same `demoteFloors` ranking rule.
4. No network, no key, no analytics — nothing leaves the browser.
