/**
 * calculator.ts — THE TRUST ANCHOR.
 *
 * Pure functions, zero dependencies, zero I/O, zero LLM. Every euro shown to a
 * user is produced here and is unit-tested against a real Protergia bill.
 *
 * Why this matters: an LLM that does arithmetic is a liability. One wrong € and
 * the whole recommendation loses credibility. So the model never touches a number.
 */

import type {
  Tariff,
  Profile,
  RegulatedCharges,
  CostBreakdown,
} from "../domain/types.ts";

/**
 * Supply energy cost (after loyalty discount), handling flat or tiered pricing.
 * Loyalty discount applies per kWh to the supply price only (never to the πάγιο).
 */
export function supplyEnergyCost(
  tariff: Tariff,
  kwhPerMonth: number,
  onTimePayment: boolean,
): number {
  const discount = onTimePayment ? tariff.loyaltyDiscountPerKwh : 0;

  if (tariff.tiers && tariff.tiers.length > 0) {
    let remaining = kwhPerMonth;
    let prevBound = 0;
    let cost = 0;
    for (const tier of tariff.tiers) {
      const upper = tier.uptoKwh ?? Infinity;
      const span = Math.min(remaining, upper - prevBound);
      if (span <= 0) continue;
      cost += span * Math.max(0, tier.price - discount);
      remaining -= span;
      prevBound = upper;
      if (remaining <= 0) break;
    }
    // Consumption beyond the last bounded tier uses the last tier's price.
    if (remaining > 0) {
      const last = tariff.tiers[tariff.tiers.length - 1];
      cost += remaining * Math.max(0, last.price - discount);
    }
    return cost;
  }

  return kwhPerMonth * Math.max(0, tariff.pricePerKwh - discount);
}

/**
 * Full monthly cost breakdown for the ENERGY bill (excludes municipal/ΕΡΤ,
 * which are identical across suppliers and so irrelevant to the comparison).
 */
export function calculateMonthly(
  tariff: Tariff,
  profile: Profile,
  reg: RegulatedCharges,
): CostBreakdown {
  const supplyEnergy = supplyEnergyCost(
    tariff,
    profile.kwhPerMonth,
    profile.onTimePayment,
  );

  // Unknown (null) cost inputs are assumed 0 for the math, but tracked so the
  // result is flagged as a LOWER BOUND rather than presented as confirmed.
  const unknownCostFields: string[] = [];
  if (tariff.standingChargePerMonth == null) unknownCostFields.push("standingCharge");
  const standingCharge = tariff.standingChargePerMonth ?? 0;

  const supply = supplyEnergy + standingCharge;
  const regulatedVariable = reg.variablePerKwh * profile.kwhPerMonth;
  const regulatedCapacity = (reg.capacityPerKvaYear * profile.kvaPower) / 12;
  const efk = reg.efkPerKwh * profile.kwhPerMonth;

  const preVat = supply + regulatedVariable + regulatedCapacity + efk;
  const vat = preVat * reg.vatRate;
  const monthlyTotal = preVat + vat;

  return {
    supplyEnergy: round2(supplyEnergy),
    standingCharge: round2(standingCharge),
    regulatedVariable: round2(regulatedVariable),
    regulatedCapacity: round2(regulatedCapacity),
    efk: round2(efk),
    vat: round2(vat),
    monthlyTotal: round2(monthlyTotal),
    annualTotal: round2(monthlyTotal * 12),
    effectivePricePerKwh: round4(supplyEnergy / profile.kwhPerMonth),
    isFloor: tariff.hasVariationMechanism,
    unknownCostFields,
    isLowerBound: unknownCostFields.length > 0,
  };
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}
