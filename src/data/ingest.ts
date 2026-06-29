/**
 * ingest.ts — populate the tariff store.
 *
 * Source of truth: ΡΑΑΕΥ at https://invoices.rae.gr/oikiako/ (open public-sector
 * data). We do NOT scrape commercial aggregators and we do NOT run 20 provider
 * scrapers (the regulator already aggregates them). Market changes monthly, so
 * this runs MONTHLY, not daily. Live pull unavailable → fall back to the seed,
 * so the repo always runs end-to-end.
 */

import { saveTariffs } from "./store.ts";
import {
  parseRaaeyHtml,
  normaliseRaaeyRow,
  parseEnergycostMarket,
  type EnergycostFixture,
} from "./raaey.ts";
import type { Tariff } from "../domain/types.ts";
import seed from "../../data/tariffs.seed.json" with { type: "json" };

const RAAEY_URL = "https://invoices.rae.gr/oikiako/";

/** Publication month (YYYY-MM) the refresh is stamped with. */
function publicationMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Fetch + parse the ΡΑΑΕΥ list. Server-rendered HTML; we fetch, parse the table,
 * and normalise rows → Tariff[]. FAILS CLOSED: any network error, non-200, or a page
 * the parser can't confidently read yields null, so the caller keeps the seed/cache.
 */
async function fetchFromRaaey(asOf: string): Promise<Tariff[] | null> {
  try {
    const res = await fetch(RAAEY_URL, {
      headers: { "User-Agent": "revma-advisor/1.0 (Arogos.ai showcase; hello@arogos.ai)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const rows = parseRaaeyHtml(await res.text());
    if (rows.length === 0) return null; // unrecognised/empty → fall back, don't cache junk
    return rows.map((r) => normaliseRaaeyRow(r, asOf));
  } catch {
    return null;
  }
}

export async function refresh(opts: { live?: boolean } = {}): Promise<{
  source: "raaey" | "seed";
  count: number;
  asOf: string;
}> {
  let tariffs: Tariff[] | null = null;
  let source: "raaey" | "seed" = "seed";
  let asOf = publicationMonth();

  if (opts.live) {
    tariffs = await fetchFromRaaey(asOf);
    if (tariffs) source = "raaey";
  }
  if (!tariffs) {
    tariffs = (seed as { tariffs: Tariff[] }).tariffs;
    source = "seed";
    // On a seed fallback, the honest asOf is the seed's own month, not "now".
    asOf = tariffs.map((t) => t.asOf).sort().at(-1) ?? asOf;
  }

  await saveTariffs(tariffs, { source, asOf });
  return { source, count: tariffs.length, asOf };
}

/**
 * Promote a browser-captured month (`oikiako-YYYY-MM.full.json`) into the cache.
 * Validates that it parses into a sane market (rankable > 0, counts reconcile) before
 * writing — refuses junk (fail closed). The capture itself should live in
 * `samples/raaey/` where `loadMarket` discovers it; this records the rankable set + asOf.
 */
export async function promoteCapture(file: string): Promise<{
  rankable: number;
  pending: number;
  asOf: string;
}> {
  const fix = (await Bun.file(file).json()) as EnergycostFixture & {
    capturedFor: string;
    count?: number;
  };
  const { rankable, pending } = parseEnergycostMarket(fix, fix.capturedFor);
  if (rankable.length === 0) throw new Error(`${file}: no rankable tariffs — refusing to promote`);
  if (fix.count != null && rankable.length + pending.length !== fix.count)
    throw new Error(`${file}: row count mismatch (${rankable.length}+${pending.length} ≠ ${fix.count})`);
  await saveTariffs(rankable, { source: "raaey", asOf: fix.capturedFor });
  return { rankable: rankable.length, pending: pending.length, asOf: fix.capturedFor };
}

// CLI: `bun run src/data/ingest.ts [--live | --from-capture <file>]`
if (import.meta.main) {
  const capIdx = process.argv.indexOf("--from-capture");
  if (capIdx >= 0) {
    const file = process.argv[capIdx + 1];
    if (!file) {
      console.error("Usage: bun run refresh -- --from-capture <oikiako-YYYY-MM.full.json>");
      process.exit(1);
    }
    const { rankable, pending, asOf } = await promoteCapture(file);
    console.error(
      `[ingest] promoted capture ${asOf}: ${rankable} rankable + ${pending} price-pending → cache`,
    );
  } else {
    const live = process.argv.includes("--live") || process.argv.includes("--refresh");
    const { source, count } = await refresh({ live });
    console.error(
      `[ingest] cached ${count} tariffs from ${source}` +
        (source === "seed" ? "  (live unavailable → seed snapshot, June 2026)" : ""),
    );
  }
}
