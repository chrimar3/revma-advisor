/**
 * energycost.test.ts — Feature 003, T001/T002/T011/T004 against REAL captured data.
 *
 * Fixture: samples/raaey/oikiako-2026-06.fixture.json — 18 real rows (6 per published
 * colour) captured 2026-06-29 from the live ΡΑΑΕΥ tool at energycost.gr, after
 * invoices.rae.gr migrated behind an Incapsula WAF. Prices are €/kWh on this source.
 */

import { test, expect, describe } from "bun:test";
import {
  parseEnergycostFixture,
  parseEnergycostMarket,
  parseSupplyPrice,
  parseStandingCharge,
  parseContract,
  detectWelcomeBenefit,
  crossCheckColour,
  type EnergycostFixture,
} from "./raaey.ts";

const fix = (await Bun.file("samples/raaey/oikiako-2026-06.fixture.json").json()) as EnergycostFixture & {
  rows: string[][];
};
const tariffs = parseEnergycostFixture(fix, "2026-06");
const by = (name: string) => tariffs.find((t) => t.name === name)!;

const full = (await Bun.file("samples/raaey/oikiako-2026-06.full.json").json()) as EnergycostFixture & {
  rows: string[][];
};
const market = parseEnergycostMarket(full, "2026-06");

describe("parseSupplyPrice — real ΡΑΑΕΥ price shapes (T011)", () => {
  test("plain price", () => {
    expect(parseSupplyPrice("0.15384")).toEqual({ pricePerKwh: 0.15384, dualZone: false, known: true });
  });
  test("pending price (no number) → known:false, pricePerKwh null", () => {
    const r = parseSupplyPrice("Η τιμή δεν είναι ακόμα γνωστή");
    expect(r.known).toBe(false);
    expect(r.pricePerKwh).toBeNull();
  });
  test("partially-pending tier still yields the known first-tier price", () => {
    const r = parseSupplyPrice("0KWh - 150KWh 0.099 151KWh + Η τιμή δεν είναι ακόμα γνωστή");
    expect(r.known).toBe(true);
    expect(r.pricePerKwh).toBe(0.099);
  });
  test("consumption-tiered (0–500 / 501+) keeps the single-zone headline + tiers", () => {
    const r = parseSupplyPrice("0KWh - 500KWh 0.13708 501KWh + 0.18692 Τελική Τιμή Προμήθειας Διζωνικής Κατανάλωσης 0.11394");
    expect(r.pricePerKwh).toBe(0.13708);
    expect(r.tiers).toEqual([{ uptoKwh: 500, price: 0.13708 }, { uptoKwh: null, price: 0.18692 }]);
    expect(r.dualZone).toBe(true);
  });
  test("threshold-tiered (≤200 else reprice from 1st kWh)", () => {
    const r = parseSupplyPrice("0KWh - 200KWh 0.145 Εάν η κατανάλωση υπερβεί τις 200KWh η τιμή διαμορφώνεται σε 0.17114 από την 1η KWh Τελική Τιμή Προμήθειας Διζωνικής Κατανάλωσης 0.129");
    expect(r.tiers).toEqual([{ uptoKwh: 200, price: 0.145 }, { uptoKwh: null, price: 0.17114 }]);
  });
  test("dual-zone without consumption tiers takes the day price", () => {
    const r = parseSupplyPrice("0.142Τελική Τιμή Προμήθειας Διζωνικής Κατανάλωσης 0.132");
    expect(r.pricePerKwh).toBe(0.142);
    expect(r.tiers).toBeUndefined();
    expect(r.dualZone).toBe(true);
  });
});

describe("parseContract (T011) — text vs number", () => {
  test("numeric terms", () => {
    expect(parseContract("12")).toBe(12);
    expect(parseContract("18")).toBe(18);
  });
  // Article IV discipline: open-ended is explicit null, not 0.
  test("'Αορίστου Διάρκειας' → null (open-ended)", () => {
    expect(parseContract("Αορίστου Διάρκειας")).toBeNull();
  });
});

describe("parseEnergycostFixture (T002/AC1) — real rows → Tariff", () => {
  test("all 18 rows parse", () => {
    expect(tariffs).toHaveLength(18);
  });

  test("plain YELLOW row: price, loyalty discount, contract, provider", () => {
    const t = by("Yellow One Home 2");
    expect(t.provider).toBe("ΗΡΩΝ");
    expect(t.pricePerKwh).toBe(0.15384);
    expect(t.loyaltyDiscountPerKwh).toBe(0.0234); // 0.15384 − 0.13044
    expect(t.contractMonths).toBe(12);
    expect(t.color).toBe("YELLOW");
    expect(t.standingChargePerMonth).toBe(5);
  });

  test("tiered dual-zone row (ΔΕΗ MyHome 4All): tiers + zone fact", () => {
    const t = by("MyHome 4All");
    expect(t.tiers?.[0]).toEqual({ uptoKwh: 500, price: 0.13708 });
    expect(t.pricePerKwh).toBe(0.13708);
    expect(t.zone).toBe("DAY_NIGHT");
  });

  test("open-ended GREEN special: contractMonths null", () => {
    const t = tariffs.find((x) => x.provider === "ΕΛΙΝΟΙΛ" && x.name === "Ειδικό")!;
    expect(t.pricePerKwh).toBe(0.14287);
    expect(t.contractMonths).toBeNull();
    expect(t.color).toBe("GREEN");
  });

  // Article IV: a real zero πάγιο stays 0 and is NOT confused with unknown.
  test("a published 0.00 πάγιο stays 0 (not null)", () => {
    const t = by("Value Lite 2.0");
    expect(t.standingChargePerMonth).toBe(0);
  });
});

describe("colour (T004/AC4)", () => {
  // On energycost.gr colour is an authoritative published fact → 100% retention.
  test("parser preserves the published colour for every row", () => {
    const published = fix.rows.map((r) => r[fix.fields.indexOf("publishedColor")]);
    expect(tariffs.map((t) => String(t.color))).toEqual(published);
  });

  // Structural cross-check AGREES with the published fact for the vast majority;
  // the only divergence is the known GREEN-special-with-a-committed-term case, which
  // pure structure can't tell from BLUE — exactly why the source publishes colour.
  test("structural cross-check agrees ≥90% and only flags GREEN/BLUE ambiguity", () => {
    const { ratio, mismatches } = crossCheckColour(tariffs);
    expect(ratio).toBeGreaterThanOrEqual(0.9);
    for (const m of mismatches) {
      expect(m.published).toBe("GREEN");
      expect(m.derived).toBe("BLUE");
    }
  });
});

describe("parseStandingCharge — blank/tiered/zero (T011)", () => {
  test("blank πάγιο → null (unknown), real zero → 0", () => {
    expect(parseStandingCharge("")).toBeNull();
    expect(parseStandingCharge("0.00")).toBe(0);
    expect(parseStandingCharge("5.00")).toBe(5);
  });
  test("tiered πάγιο takes the first tier as the headline", () => {
    expect(parseStandingCharge("0KWh - 150KWh 7.95 151KWh + 15.90")).toBe(7.95);
  });
});

describe("detectWelcomeBenefit — facts only (T013)", () => {
  test("gift with € value", () => {
    expect(detectWelcomeBenefit("Δώρο 50€ για νέες αιτήσεις.")).toEqual({
      type: "GIFT", valueEur: 50, note: "Δώρο 50€ για νέες αιτήσεις.",
    });
  });
  test("bill credit / πίστωση", () => {
    expect(detectWelcomeBenefit("τμηματική πίστωση συνολικής αξίας 120€ τον πρώτο χρόνο")!.type).toBe("BILL_CREDIT");
  });
  test("free kWh", () => {
    expect(detectWelcomeBenefit("Δωρεάν οι πρώτες 30 kWh ανά μήνα.")!.type).toBe("FREE_KWH");
  });
  test("plain note → no benefit", () => {
    expect(detectWelcomeBenefit("Εμπρόθεσμη Πληρωμή.")).toBeNull();
  });
});

// The whole point of "cover all scenarios": prove the full 81-row market splits into
// rankable vs price-pending and that every real pricing scenario is represented & parsed.
describe("parseEnergycostMarket — full 81-row coverage (high-fidelity dataset)", () => {
  test("rankable + pending account for all 81 rows", () => {
    expect(market.rankable.length + market.pending.length).toBe(81);
  });

  // Article IV/V: ~half the market hasn't published June prices — they must be PENDING,
  // surfaced separately, NEVER ranked. This is the decisive correctness scenario.
  test("price-pending tariffs are quarantined out of the rankable set", () => {
    expect(market.pending.length).toBeGreaterThan(30);
    const rankableIds = new Set(market.rankable.map((t) => t.id));
    for (const p of market.pending) {
      expect(p.reason).toBe("PRICE_PENDING");
      expect(rankableIds.has(p.id)).toBe(false);
    }
  });

  test("every rankable tariff has a real, positive price", () => {
    for (const t of market.rankable) expect(t.pricePerKwh).toBeGreaterThan(0);
  });

  test("dataset covers every decision scenario at least once", () => {
    const s = market.scenarios;
    for (const tag of [
      "PRICE_PENDING", "TIERED_PRICE", "DUAL_ZONE", "TIERED_STANDING",
      "OPEN_ENDED", "ZERO_STANDING", "CONDITIONAL_DISCOUNT", "VARIATION", "WELCOME_BENEFIT",
    ]) {
      expect(s[tag] ?? 0).toBeGreaterThan(0);
    }
  });

  test("a pending tariff still carries its known facts (πάγιο, free-kWh benefit)", () => {
    const plus = market.pending.find((p) => p.name === "YELLOW PLUS HOME")!;
    expect(plus.standingChargePerMonth).toBe(9.5); // tiered πάγιο, first tier
    expect(plus.welcomeBenefit?.type).toBe("FREE_KWH");
  });

  test("a known tiered-standing tariff parses its first-tier πάγιο", () => {
    const adjust = market.rankable.find((t) => t.name === "nrg adjust 1.0 promo")!;
    expect(adjust.standingChargePerMonth).toBe(7.95);
  });
});
