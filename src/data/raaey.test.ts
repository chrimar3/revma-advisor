/**
 * raaey.test.ts — Feature 003 (live ΡΑΑΕΥ data).
 *
 * These cover the HTML-shape-INDEPENDENT logic: unit normalisation, the null-πάγιο
 * rule (Constitution IV), structural colour derivation, condition→fact-token mapping,
 * and fail-closed parsing of a real captured error page. The full tariff-table parse
 * (T011) and the ≥95% colour threshold on a real fixture (AC4) remain pending a live
 * capture — invoices.rae.gr was migrating (HTTP 503) at implementation time.
 */

import { test, expect, describe } from "bun:test";
import {
  normaliseRaaeyRow,
  deriveColour,
  mapConditionTokens,
  parseRaaeyHtml,
  type RaaeyRawRow,
} from "./raaey.ts";

const baseRow: RaaeyRawRow = {
  provider: "ΔΕΗ",
  name: "myHome Enter",
  pricePerMwh: 145, // €/MWh
  standingChargePerMonth: 5,
  loyaltyDiscountPerMwh: 0,
  hasVariationMechanism: false,
  hasExitPenalty: true,
  contractMonths: 12,
};

describe("normaliseRaaeyRow (T002 / AC1)", () => {
  test("converts €/MWh → €/kWh (÷1000) and preserves provider/name", () => {
    const t = normaliseRaaeyRow(baseRow, "2026-06");
    expect(t.pricePerKwh).toBe(0.145);
    expect(t.provider).toBe("ΔΕΗ");
    expect(t.name).toBe("myHome Enter");
    expect(t.asOf).toBe("2026-06");
  });

  test("converts the loyalty discount from €/MWh too", () => {
    const t = normaliseRaaeyRow({ ...baseRow, loyaltyDiscountPerMwh: 70 }, "2026-06");
    expect(t.loyaltyDiscountPerKwh).toBe(0.07);
  });

  // T003 / AC2 — unpublished πάγιο must stay null, never 0 (Constitution IV).
  test("keeps an unpublished πάγιο as null (never 0)", () => {
    const t = normaliseRaaeyRow({ ...baseRow, standingChargePerMonth: null }, "2026-06");
    expect(t.standingChargePerMonth).toBeNull();
  });

  test("a real zero πάγιο stays 0, distinct from null", () => {
    const t = normaliseRaaeyRow({ ...baseRow, standingChargePerMonth: 0 }, "2026-06");
    expect(t.standingChargePerMonth).toBe(0);
  });
});

describe("deriveColour (T012 / AC4 unit-level)", () => {
  test("variation mechanism → YELLOW (Κίτρινο)", () => {
    expect(deriveColour({ hasVariationMechanism: true, contractMonths: null })).toBe("YELLOW");
  });
  test("fixed price with ≥12-month commitment → BLUE (Μπλε)", () => {
    expect(deriveColour({ hasVariationMechanism: false, contractMonths: 12 })).toBe("BLUE");
  });
  test("smart-meter / hourly → ORANGE (Πορτοκαλί)", () => {
    expect(deriveColour({ hasVariationMechanism: false, contractMonths: null, smartMeterRequired: true })).toBe("ORANGE");
    expect(deriveColour({ hasVariationMechanism: false, contractMonths: null, zone: "DYNAMIC" })).toBe("ORANGE");
  });
  test("no variation, no long commitment → GREEN (Πράσινο, special formula)", () => {
    expect(deriveColour({ hasVariationMechanism: false, contractMonths: null })).toBe("GREEN");
  });
  test("variation outranks a long commitment (Κίτρινο wins)", () => {
    expect(deriveColour({ hasVariationMechanism: true, contractMonths: 24 })).toBe("YELLOW");
  });
});

describe("mapConditionTokens (T013) — facts only, no scoring", () => {
  test("on-time-payment discount → ON_TIME_PAYMENT", () => {
    expect(mapConditionTokens("Τιμή με έκπτωση συνέπειας").discountConditions).toContain("ON_TIME_PAYMENT");
  });
  test("e-bill and direct debit conditions", () => {
    const t = mapConditionTokens("Απαιτείται ηλεκτρονικός λογαριασμός και πάγια εντολή");
    expect(t.discountConditions).toContain("E_BILL");
    expect(t.discountConditions).toContain("DIRECT_DEBIT");
  });
  test("100% ΑΠΕ / guarantees of origin → green fact (not a virtue score)", () => {
    expect(mapConditionTokens("100% ΑΠΕ με εγγυήσεις προέλευσης").green).toBe(true);
  });
  test("day/night metering → DAY_NIGHT zone", () => {
    expect(mapConditionTokens("Χρέωση ημερήσιας και νυχτερινής ζώνης").zone).toBe("DAY_NIGHT");
  });
  test("empty/plain text → no tokens asserted", () => {
    const t = mapConditionTokens("Σταθερή τιμή.");
    expect(t.discountConditions ?? []).toHaveLength(0);
    expect(t.green).toBeUndefined();
  });
});

describe("parseRaaeyHtml — fail closed (T005 parse side / AC3)", () => {
  test("a real captured 503 migration page yields [] (→ caller falls back to seed)", async () => {
    const html = await Bun.file("samples/raaey/oikiako-503-migration.html").text();
    expect(parseRaaeyHtml(html)).toEqual([]);
  });
  test("empty/garbage input yields [] rather than throwing", () => {
    expect(parseRaaeyHtml("")).toEqual([]);
    expect(parseRaaeyHtml("<html><body>nope</body></html>")).toEqual([]);
  });
});
