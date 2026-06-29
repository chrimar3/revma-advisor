/**
 * calculator.test.ts — validates the trust anchor against a REAL bill.
 *
 * Reference: Protergia "Value Secure 12M" clearing bill, period 02/03–01/04/2026,
 * 228 kWh, 8 kVA, on-time payment.
 *   Supply (προμήθεια): 22.57 (energy) + 9.90 (πάγιο) = 32.47 €
 *   Regulated: 13.16 €  ·  ΕΦΚ: 0.50 €  ·  VAT 6%
 *   Energy bill total (excl. municipal): 48.89 €
 *
 * Run with: `bun test`
 */

import { expect, test, describe } from "bun:test";
import { calculateMonthly, supplyEnergyCost } from "./calculator.ts";
import type { Tariff, Profile, RegulatedCharges } from "../domain/types.ts";

const reg: RegulatedCharges = {
  variablePerKwh: 0.03981, // derived from the Protergia bill (regulated minus capacity)
  capacityPerKvaYear: 6.21, // ΔΕΔΔΗΕ ισχύος
  efkPerKwh: 0.0022,
  vatRate: 0.06,
  source: "Protergia bill 02/03–01/04/2026",
  asOf: "2026-05-07",
};

const protergia: Tariff = {
  id: "protergia-value-secure",
  provider: "Protergia",
  name: "Value Secure 12M",
  color: "BLUE",
  pricePerKwh: 0.169,
  standingChargePerMonth: 9.9,
  loyaltyDiscountPerKwh: 0.07, // 70 €/MWh έκπτωση συνέπειας
  hasVariationMechanism: false,
  hasExitPenalty: true,
  contractMonths: 12,
  source: "bill",
  asOf: "2026-05-07",
};

const profile: Profile = {
  kwhPerMonth: 228,
  kvaPower: 8,
  onTimePayment: true,
  requireNoExitPenalty: false,
  nightShare: 0,
};

describe("supplyEnergyCost", () => {
  test("applies loyalty discount to the supply price", () => {
    // 228 × (0.169 − 0.070) = 228 × 0.099 = 22.572
    expect(supplyEnergyCost(protergia, 228, true)).toBeCloseTo(22.572, 3);
  });

  test("ignores discount when payment is not on time", () => {
    expect(supplyEnergyCost(protergia, 228, false)).toBeCloseTo(38.532, 3);
  });

  test("handles tiered pricing (ΔΕΗ Γ1 at 254 kWh)", () => {
    const dei: Tariff = {
      ...protergia,
      id: "dei-g1",
      tiers: [
        { uptoKwh: 200, price: 0.138 },
        { uptoKwh: null, price: 0.154 },
      ],
      loyaltyDiscountPerKwh: 0,
    };
    // 200×0.138 + 54×0.154 = 27.6 + 8.316 = 35.916
    expect(supplyEnergyCost(dei, 254, true)).toBeCloseTo(35.916, 3);
  });
});

describe("calculateMonthly — validated against the real bill", () => {
  const cost = calculateMonthly(protergia, profile, reg);

  test("reproduces the bill's energy total within ±0.5 €", () => {
    // Real bill energy total (excl. municipal): 48.89 €
    expect(cost.monthlyTotal).toBeGreaterThan(48.4);
    expect(cost.monthlyTotal).toBeLessThan(49.4);
  });

  test("effective supply price is 0.099 €/kWh", () => {
    expect(cost.effectivePricePerKwh).toBeCloseTo(0.099, 4);
  });

  test("ΔΕΔΔΗΕ capacity is 6.21 × 8 / 12 = 4.14 €/month", () => {
    expect(cost.regulatedCapacity).toBeCloseTo(4.14, 2);
  });
});

describe("unknown-vs-zero handling", () => {
  const unknownStanding: Tariff = { ...protergia, id: "unknown-pagio", standingChargePerMonth: null };
  const realZero: Tariff = { ...protergia, id: "zero-pagio", standingChargePerMonth: 0 };

  test("null standing → lower bound + tracked unknown field", () => {
    const c = calculateMonthly(unknownStanding, profile, reg);
    expect(c.isLowerBound).toBe(true);
    expect(c.unknownCostFields).toContain("standingCharge");
  });

  test("real zero standing → NOT a lower bound", () => {
    const c = calculateMonthly(realZero, profile, reg);
    expect(c.isLowerBound).toBe(false);
    expect(c.unknownCostFields.length).toBe(0);
  });
});
