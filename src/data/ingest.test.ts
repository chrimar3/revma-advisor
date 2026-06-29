/**
 * ingest.test.ts — Feature 003 refresh orchestration (AC3, AC5).
 *
 * Uses a scratch REVMA_CACHE so the committed cache/seed are never touched.
 * The live source is never called in tests (the fetch seam returns null offline,
 * exercising the seed-fallback path — exactly AC3's "unreachable → seed + success").
 */

import { test, expect, describe, afterAll } from "bun:test";

const SCRATCH = `/tmp/revma-test-cache-${process.pid}.json`;
process.env.REVMA_CACHE = SCRATCH;

const { refresh, promoteCapture } = await import("./ingest.ts");

afterAll(async () => {
  try {
    await Bun.file(SCRATCH).delete();
  } catch {
    /* best effort */
  }
});

describe("refresh() — fallback + asOf stamp", () => {
  // AC3 — offline/unreachable live source must fall back to seed and SUCCEED.
  test("falls back to the seed and reports success when live is unavailable", async () => {
    const r = await refresh({ live: true });
    expect(r.source).toBe("seed");
    expect(r.count).toBeGreaterThan(0);
  });

  // AC5 — every refresh stamps the cache with a publication month (YYYY-MM).
  test("writes the cache with an asOf publication month", async () => {
    await refresh({ live: false });
    const cache = JSON.parse(await Bun.file(SCRATCH).text());
    expect(cache.tariffs.length).toBeGreaterThan(0);
    expect(cache._meta.asOf).toMatch(/^\d{4}-\d{2}$/);
  });
});

describe("promoteCapture (T014) — validate & promote a browser capture", () => {
  test("promotes the 2026-06 capture: 47 rankable + 34 pending, cache stamped", async () => {
    const r = await promoteCapture("samples/raaey/oikiako-2026-06.full.json");
    expect(r).toEqual({ rankable: 47, pending: 34, asOf: "2026-06" });
    const cache = JSON.parse(await Bun.file(SCRATCH).text());
    expect(cache.tariffs.length).toBe(47); // only the rankable set is cached
    expect(cache._meta).toEqual(expect.objectContaining({ source: "raaey", asOf: "2026-06" }));
  });
});
