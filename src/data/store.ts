/**
 * store.ts — the v1 data layer. Replaces SQLite.
 *
 * Why JSON, not a DB: the dataset is ~30–200 tariff rows, read-mostly, refreshed
 * monthly. An in-memory array beats a schema/DB on every axis that matters here:
 * fewer concepts, zero setup, trivially diffable, instant. A database earns its
 * place only at the B2B-portfolio scale (see PRD-v2 §Scaling) — not in v1.
 */

import type { Tariff, RegulatedCharges } from "../domain/types.ts";
import { parseEnergycostMarket, type PendingTariff, type EnergycostFixture } from "./raaey.ts";
import seed from "../../data/tariffs.seed.json" with { type: "json" };
import regulated from "../../data/regulated.json" with { type: "json" };

/** Read per-call (not a module const) so tests can override REVMA_CACHE after import. */
const cachePath = () => process.env.REVMA_CACHE ?? "data/tariffs.cache.json";

/** The whole market: what can be ranked, plus what's price-pending (Feature 004). */
export interface Market {
  rankable: Tariff[];
  pending: PendingTariff[];
  asOf: string;
  source: "capture" | "seed";
}

/**
 * Load the market for ranking. Prefers the newest committed browser capture
 * (`samples/raaey/oikiako-YYYY-MM.full.json` → `parseEnergycostMarket`); falls back
 * to the committed seed (as fully-rankable, no pending). Deterministic: the capture
 * is a committed file, so `demo` stays byte-stable.
 */
export async function loadMarket(): Promise<Market> {
  const dir = process.env.REVMA_CAPTURE_DIR ?? "samples/raaey";
  try {
    let latest: string | null = null;
    for await (const f of new Bun.Glob("oikiako-*.full.json").scan({ cwd: dir })) {
      if (latest == null || f > latest) latest = f;
    }
    if (latest) {
      const fix = (await Bun.file(`${dir}/${latest}`).json()) as EnergycostFixture & {
        capturedFor: string;
      };
      const { rankable, pending } = parseEnergycostMarket(fix, fix.capturedFor);
      return { rankable, pending, asOf: fix.capturedFor, source: "capture" };
    }
  } catch {
    /* fall through to seed on any glob/parse failure (fail closed) */
  }
  const tariffs = (seed as { tariffs: Tariff[] }).tariffs;
  const asOf = tariffs.map((t) => t.asOf).sort().at(-1) ?? "";
  return { rankable: tariffs, pending: [], asOf, source: "seed" };
}

/** Regulated charges are a single committed JSON object (identical for all suppliers). */
export function loadRegulated(): RegulatedCharges {
  return regulated as unknown as RegulatedCharges;
}

/** Prefer the monthly-refreshed cache if present; otherwise the committed seed snapshot. */
export async function loadTariffs(): Promise<Tariff[]> {
  const f = Bun.file(cachePath());
  if (await f.exists()) {
    try {
      return (JSON.parse(await f.text()) as { tariffs: Tariff[] }).tariffs;
    } catch {
      /* fall through to seed on a corrupt cache */
    }
  }
  return (seed as { tariffs: Tariff[] }).tariffs;
}

/** Persist a refreshed list (written by the monthly ingest, never overwrites the seed). */
export async function saveTariffs(
  tariffs: Tariff[],
  meta: { source?: "raaey" | "seed"; asOf?: string } = {},
): Promise<void> {
  // asOf = publication month (YYYY-MM). Default to the newest tariff's stamp so the
  // staleness banner has a real date even on a seed fallback (AC5).
  const asOf = meta.asOf ?? tariffs.map((t) => t.asOf).sort().at(-1) ?? "";
  await Bun.write(
    cachePath(),
    JSON.stringify(
      { _meta: { savedAt: new Date().toISOString(), source: meta.source ?? "seed", asOf }, tariffs },
      null,
      2,
    ),
  );
}
