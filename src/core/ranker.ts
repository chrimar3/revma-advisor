/**
 * ranker.ts — deterministic eligibility + ranking + honesty flags.
 *
 * Critically: a "+ΜΔ floor" price is NEVER allowed to outrank a clean price as if
 * it were final. Floors are flagged and (by default) listed separately, so the
 * tool can't dishonestly claim a floating floor is "the cheapest".
 */

import type {
  Tariff,
  Profile,
  RegulatedCharges,
  RankedResult,
} from "../domain/types.ts";
import { calculateMonthly } from "./calculator.ts";

export function evaluate(
  tariff: Tariff,
  profile: Profile,
  reg: RegulatedCharges,
): RankedResult {
  const cost = calculateMonthly(tariff, profile, reg);
  const exclusionReasons: string[] = [];
  const flags: string[] = [];

  if (profile.requireNoExitPenalty && tariff.hasExitPenalty) {
    exclusionReasons.push("έχει ρήτρα πρόωρης αποχώρησης");
  }

  if (tariff.hasVariationMechanism) flags.push("+ΜΔ: τιμή-floor, η τελική ανεβαίνει");
  if (tariff.hasExitPenalty) flags.push("ρήτρα πρόωρης αποχώρησης");
  if (cost.isLowerBound)
    flags.push("≥ κάτω όριο: " + cost.unknownCostFields.map(humanField).join(", ") + " ανεπιβεβαίωτο");
  if (tariff.standingChargePerMonth === 0) flags.push("μηδενικό πάγιο");
  if (tariff.contractMonths == null) flags.push("αορίστου (χωρίς δέσμευση)");

  return {
    tariff,
    cost,
    eligible: exclusionReasons.length === 0,
    exclusionReasons,
    flags,
  };
}

export interface RankOptions {
  /** When true (default), floating "+ΜΔ floor" tariffs are ranked after clean ones regardless of headline. */
  demoteFloors?: boolean;
  /** When true, drop ineligible tariffs entirely instead of listing them. */
  hideIneligible?: boolean;
}

export function rank(
  tariffs: Tariff[],
  profile: Profile,
  reg: RegulatedCharges,
  opts: RankOptions = {},
): RankedResult[] {
  const { demoteFloors = true, hideIneligible = false } = opts;

  let results = tariffs.map((t) => evaluate(t, profile, reg));
  if (hideIneligible) results = results.filter((r) => r.eligible);

  return results.sort((a, b) => {
    // Ineligible always last.
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    // Confident prices before UNCERTAIN ones (+ΜΔ floor OR lower-bound from an
    // unknown cost input). Neither can pretend to be the guaranteed cheapest.
    const aUncertain = a.cost.isFloor || a.cost.isLowerBound;
    const bUncertain = b.cost.isFloor || b.cost.isLowerBound;
    if (demoteFloors && aUncertain !== bUncertain) return aUncertain ? 1 : -1;
    // Then by monthly total ascending.
    return a.cost.monthlyTotal - b.cost.monthlyTotal;
  });
}

/** Greek labels for unknown cost fields surfaced in flags. */
function humanField(f: string): string {
  switch (f) {
    case "standingCharge": return "πάγιο";
    default: return f;
  }
}
