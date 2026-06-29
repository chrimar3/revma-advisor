# Feature 001 — Data model

*Spec Kit `data-model.md` — the schema contract. This is the project's one-way door (Constitution III/IV); implement it exactly.*

## Entities

### Tariff (a published supplier offer; facts only)
**Cost tokens [COST]:** `pricePerKwh: number` · `tiers?: {uptoKwh:number|null, price:number}[]` (overrides flat) · `standingChargePerMonth: number | null` (**`null`=UNKNOWN, `0`=real zero**) · `loyaltyDiscountPerKwh: number` · `hasVariationMechanism: boolean` (+ΜΔ → floor) · `color: BLUE|GREEN|YELLOW|ORANGE`.
**Constraint tokens [HARD]:** `hasExitPenalty: boolean` · `contractMonths: number|null` (null=αορίστου) · `requiresGuarantee?` · `zone?: DAY|DAY_NIGHT|DYNAMIC` · `smartMeterRequired?` · `exitPenaltyTerms?`.
**Fact tokens [SOFT]:** `green?: boolean` · `bundle?: (GAS|TELECOM|INSURANCE|OTHER)[]` · `providerSize?: INCUMBENT|MID|SMALL` (**raw fact — never "reliability"**) · `paymentMethods?` · `welcomeBenefit?: {type,valueEur?}|null` · `discountConditions?: (ON_TIME_PAYMENT|E_BILL|DIRECT_DEBIT|BUNDLE|AUTO_RENEW|PAPERLESS)[]`.
**Provenance:** `id, provider, name, source, asOf` (+ optional `notes`).

### Profile (the consumer)
`kwhPerMonth, kvaPower, onTimePayment, requireNoExitPenalty` (+ optional fact filters `requireGreen/requireZone/maxContractMonths/requireBundle`, `nightShare?`, `lifeContext?`).

### RegulatedCharges (identical across suppliers)
`variablePerKwh, capacityPerKvaYear, efkPerKwh, vatRate` (+ source, asOf). Derived from a real bill.

### CostBreakdown (output; all from pure code)
`supplyEnergy, standingCharge, regulatedVariable, regulatedCapacity, efk, vat, monthlyTotal, annualTotal, effectivePricePerKwh, isFloor, unknownCostFields: string[], isLowerBound: boolean`.

## Conventions (enforce)
1. One canonical unit per numeric token (supply €/kWh; πάγιο €/month; convert ΡΑΑΕΥ €/MWh ÷1000 on ingest).
2. Closed sets are enums, never free strings.
3. `null`=unknown ≠ `0`=zero; unknown cost inputs → `isLowerBound`, shown as "από/≥", never confident, never out-ranking a known option.
4. Facts only — no tool-assigned score/rating anywhere.
5. Every record carries `source` + `asOf`.
