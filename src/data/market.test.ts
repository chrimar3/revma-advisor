/**
 * market.test.ts — Feature 004 (live-market ranking).
 * loadMarket() prefers the committed capture, falls back to seed; ranking never
 * includes a price-pending tariff.
 */

import { test, expect, describe } from "bun:test";
import { loadMarket, loadRegulated } from "./store.ts";
import { rank } from "../core/ranker.ts";
import type { Profile } from "../domain/types.ts";

const profile: Profile = { kwhPerMonth: 254, kvaPower: 8, onTimePayment: true, requireNoExitPenalty: false };

describe("loadMarket (T001 / AC1, AC4)", () => {
  test("prefers the committed capture → 47 rankable + 34 pending, asOf 2026-06", async () => {
    const m = await loadMarket();
    expect(m.source).toBe("capture");
    expect(m.rankable.length).toBe(47);
    expect(m.pending.length).toBe(34);
    expect(m.asOf).toBe("2026-06");
  });

  test("falls back to the seed when no capture is present", async () => {
    const prev = process.env.REVMA_CAPTURE_DIR;
    process.env.REVMA_CAPTURE_DIR = "/no-such-dir-xyz";
    try {
      const m = await loadMarket();
      expect(m.source).toBe("seed");
      expect(m.rankable.length).toBeGreaterThan(0);
      expect(m.pending).toHaveLength(0);
    } finally {
      if (prev == null) delete process.env.REVMA_CAPTURE_DIR;
      else process.env.REVMA_CAPTURE_DIR = prev;
    }
  });
});

describe("ranking excludes pending (T002 / AC2)", () => {
  test("rank() over rankable never contains a price-pending tariff", async () => {
    const m = await loadMarket();
    const ranked = rank(m.rankable, profile, loadRegulated());
    expect(ranked.length).toBe(47);
    const pendingIds = new Set(m.pending.map((p) => p.id));
    for (const r of ranked) expect(pendingIds.has(r.tariff.id)).toBe(false);
  });

  test("the confident #1 is a known-price tariff (not a floor/lower-bound)", async () => {
    const m = await loadMarket();
    const ranked = rank(m.rankable, profile, loadRegulated());
    const top = ranked.find((r) => r.eligible)!;
    expect(top.cost.isFloor).toBe(false);
    expect(top.cost.isLowerBound).toBe(false);
  });
});
