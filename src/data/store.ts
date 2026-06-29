/**
 * store.ts — the v1 data layer. Replaces SQLite.
 *
 * Why JSON, not a DB: the dataset is ~30–200 tariff rows, read-mostly, refreshed
 * monthly. An in-memory array beats a schema/DB on every axis that matters here:
 * fewer concepts, zero setup, trivially diffable, instant. A database earns its
 * place only at the B2B-portfolio scale (see PRD-v2 §Scaling) — not in v1.
 */

import type { Tariff, RegulatedCharges } from "../domain/types.ts";
import seed from "../../data/tariffs.seed.json" with { type: "json" };
import regulated from "../../data/regulated.json" with { type: "json" };

const CACHE_PATH = process.env.REVMA_CACHE ?? "data/tariffs.cache.json";

/** Regulated charges are a single committed JSON object (identical for all suppliers). */
export function loadRegulated(): RegulatedCharges {
  return regulated as unknown as RegulatedCharges;
}

/** Prefer the monthly-refreshed cache if present; otherwise the committed seed snapshot. */
export async function loadTariffs(): Promise<Tariff[]> {
  const f = Bun.file(CACHE_PATH);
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
    CACHE_PATH,
    JSON.stringify(
      { _meta: { savedAt: new Date().toISOString(), source: meta.source ?? "seed", asOf }, tariffs },
      null,
      2,
    ),
  );
}
