# Feature 003 — Data model

*Spec Kit `data-model.md`. Feature 003 adds NO field to the domain `Tariff` (Constitution III/VI — it *populates* the existing schema). What it defines is the **ingest-side shapes** that turn the live ΡΑΑΕΥ source into `Tariff[]`, plus the **price-pending** quarantine that keeps unknown prices honest.*

## Source schema (energycost.gr, captured 2026-06)
The live tool renders a DataTables grid (`#billing_table`). Each row is captured as `string[]` aligned to `fields`. Prices are **already €/kWh** on this source (no €/MWh division). Colour is a **published fact** — the `color_yellow|blue|green` CSS class on the name cell — never derived.

`fields = [provider, month, name, publishedColor, pagioBase, priceBase, pagioDisc, pagioCond, priceDisc, baseCond, contract, notes, siteMonthly]`

## Ingest-side entities (`src/data/raaey.ts`)

### RaaeyRawRow (legacy invoices.rae.gr shape; €/MWh)
Pre-normalisation row for the original HTML source: `provider, name, pricePerMwh, standingChargePerMonth: number|null, loyaltyDiscountPerMwh?, hasVariationMechanism, hasExitPenalty, contractMonths: number|null, smartMeterRequired?, zone?, green?, notes?`.

### EnergycostFixture (current source)
`{ fields: string[]; rows: string[][] }` — a captured `oikiako-YYYY-MM.full.json`. Parsed by `parseEnergycostMarket`.

### PendingTariff (the honesty quarantine — Constitution IV/V)
A tariff ΡΑΑΕΥ lists but whose month price is **not yet published** (`«Η τιμή δεν είναι ακόμα γνωστή»`). Surfaced separately, **never ranked**: `{ id, provider, name, color, contractMonths: number|null, standingChargePerMonth: number|null, welcomeBenefit: WelcomeBenefit|null, reason: "PRICE_PENDING" }`.

### Market split (output of `parseEnergycostMarket`)
`{ rankable: Tariff[]; pending: PendingTariff[]; scenarios: Record<string, number> }`. For 2026-06: **47 rankable + 34 pending = 81**.

## Pure transforms (all unit-tested, no I/O)
| Function | Contract |
|---|---|
| `parseSupplyPrice(raw)` | `{ pricePerKwh: number\|null, tiers?, dualZone, known }` — `known:false` (price null) when no number is published (Article IV). Handles plain / consumption-tiered / dual-zone. |
| `parseStandingCharge(raw)` | blank → `null` (UNKNOWN); `0.00` → `0`; tiered πάγιο → first tier. |
| `parseContract(raw)` | `"12"`→12 · `"Αορίστου Διάρκειας"`/blank → `null` (open-ended). |
| `deriveColour(row, hint?)` | structural cross-check only; published colour wins. |
| `detectWelcomeBenefit(notes)` | `WelcomeBenefit\|null` — GIFT/CASHBACK/BILL_CREDIT/FREE_KWH + €value. Fact, no score. |
| `mapConditionTokens(text)` | «Παρατηρήσεις»/conditions → `discountConditions/zone/green`. |
| `classifyScenarios(row)` | tags: PRICE_PENDING, TIERED_PRICE, DUAL_ZONE, TIERED_STANDING, OPEN_ENDED, ZERO_STANDING, CONDITIONAL_DISCOUNT, VARIATION, WELCOME_BENEFIT. |

## Cache record (`data/tariffs.cache.json`, written by `saveTariffs`)
`{ _meta: { savedAt, source: "raaey"|"seed", asOf: "YYYY-MM" }, tariffs: Tariff[] }`. `.gitignore`d — a clean checkout always falls back to the committed seed.

## Conventions (enforce)
1. `null` = UNKNOWN (price/πάγιο/contract) ≠ `0`/known — pending tariffs leave ranking entirely.
2. Colour is read from the source, never invented; `deriveColour` only flags disagreement.
3. Prices on energycost.gr are €/kWh; the legacy `normaliseRaaeyRow` path still divides €/MWh by 1000.
4. Parsing **fails closed**: an unrecognised page yields `[]` → seed fallback, never cached garbage.
5. Every record carries `source` + `asOf`.
