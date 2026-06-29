/**
 * headless.ts — MODE 2 (automated / showcase).
 *
 * Runs the full pipeline non-interactively on a sample profile and writes
 * `reports/sample-report.md`. This is what GitHub Actions runs and what a repo
 * visitor sees without cloning anything. Forces the deterministic advisor so it
 * needs zero secrets and is byte-stable across runs.
 *
 *   bun run src/headless.ts            → uses samples/sample-profile.json
 *   bun run src/headless.ts <file.json>
 */

import { advise } from "./pipeline.ts";
import { DeterministicAdvisor } from "./llm/deterministic.ts";
import type { Profile } from "./domain/types.ts";
import sampleProfile from "../samples/sample-profile.json" with { type: "json" };

async function main() {
  const fileArg = process.argv[2];
  const raw = fileArg
    ? JSON.parse(await Bun.file(fileArg).text())
    : (sampleProfile as any);

  const profile: Profile = {
    kwhPerMonth: raw.kwhPerMonth,
    kvaPower: raw.kvaPower ?? 8,
    onTimePayment: raw.onTimePayment ?? true,
    requireNoExitPenalty: raw.requireNoExitPenalty ?? false,
    nightShare: raw.nightShare ?? 0,
    lifeContext: raw.lifeContext,
  };

  const { narrative, ranked, advisorName } = await advise({
    profile,
    currentTariffId: raw.currentTariffId,
    advisor: new DeterministicAdvisor(), // showcase = deterministic, reproducible, no keys
  });

  const header =
    `# revma-advisor — δείγμα αναφοράς\n\n` +
    `> Παράχθηκε headless (advisor: \`${advisorName}\`). ` +
    `Προφίλ: **${profile.kwhPerMonth} kWh/μήνα**, ${profile.kvaPower} kVA` +
    (profile.lifeContext ? `, _${profile.lifeContext}_` : "") +
    `.\n\n`;

  const out = header + narrative + "\n";

  await Bun.write("reports/sample-report.md", out);
  console.error(`[headless] wrote reports/sample-report.md (${ranked.length} tariffs ranked)`);
  console.log(out);
}

if (import.meta.main) {
  await main();
}
