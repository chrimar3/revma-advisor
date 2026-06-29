/**
 * narrate.test.ts — Feature 004. The deterministic narrator renders a separated
 * «Τιμή αναμένεται» block (price-pending, never ranked) and surfaces welcomeBenefit/
 * tier/zone facts on rankable rows — facts only, no score.
 */

import { test, expect, describe } from "bun:test";
import { DeterministicAdvisor } from "./deterministic.ts";
import { loadMarket, loadRegulated } from "../data/store.ts";
import { rank } from "../core/ranker.ts";
import type { Profile } from "../domain/types.ts";

const profile: Profile = { kwhPerMonth: 254, kvaPower: 8, onTimePayment: true, requireNoExitPenalty: false };

async function narrate() {
  const m = await loadMarket();
  const ranked = rank(m.rankable, profile, loadRegulated());
  const advisor = new DeterministicAdvisor();
  const text = await advisor.narrate({
    profile, ranked, regulated: loadRegulated(), pending: m.pending, asOf: m.asOf,
  });
  return { text, market: m };
}

describe("«Τιμή αναμένεται» block (T003 / AC2)", () => {
  test("renders the section with the pending count", async () => {
    const { text, market } = await narrate();
    expect(text).toContain("Τιμή αναμένεται");
    expect(text).toContain(String(market.pending.length));
  });

  test("a price-pending tariff name appears, but never inside the ranking table", async () => {
    const { text } = await narrate();
    const pendingName = "Yellow Free Student"; // known price-pending row in 2026-06
    const idx = text.indexOf("Τιμή αναμένεται");
    expect(idx).toBeGreaterThan(-1);
    // it appears only after the pending header, not in the ranked table above it
    expect(text.slice(idx)).toContain(pendingName);
    expect(text.slice(0, idx)).not.toContain(pendingName);
  });
});

describe("fact annotations on rankable rows (T004 / AC3)", () => {
  test("a rankable tariff's welcome benefit is surfaced (VOLTON Ειδικό · Δώρο 50€)", async () => {
    const { text } = await narrate();
    const idx = text.indexOf("Τιμή αναμένεται");
    const ranking = text.slice(0, idx);
    expect(ranking).toMatch(/δώρο/i); // welcome-benefit fact shown on the row
  });

  test("a dual-zone rankable tariff is flagged as διζωνικό", async () => {
    const { text } = await narrate();
    const ranking = text.slice(0, text.indexOf("Τιμή αναμένεται"));
    expect(ranking).toMatch(/διζωνικ/i);
  });
});
