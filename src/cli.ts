/**
 * cli.ts — MODE 1 (interactive / personal / "send me your bill").
 *
 * Meant to be run by a human (you press enter → stays on your Max subscription
 * when run inside Claude Code). With ANTHROPIC_API_KEY it uses Claude to read a
 * bill and narrate; without it, the deterministic advisor does both.
 *
 *   bun run src/cli.ts --profile samples/sample-profile.json
 *   bun run src/cli.ts --bill samples/sample-bill.txt --current protergia-value-secure-12m
 *   bun run src/cli.ts --kwh 254 --kva 8
 */

import { advise } from "./pipeline.ts";
import { getAdvisor } from "./llm/provider.ts";
import type { Profile } from "./domain/types.ts";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const advisor = await getAdvisor();

  // 1) Build the profile: from a bill (LLM/regex), a JSON file, or flags.
  let profile: Partial<Profile> = {};
  let currentTariffId = arg("current");

  const billPath = arg("bill");
  const profilePath = arg("profile");

  if (billPath) {
    const billText = await Bun.file(billPath).text();
    console.error(`[cli] extracting profile from ${billPath} via ${advisor.name}…`);
    profile = await advisor.extractProfile(billText);
  } else if (profilePath) {
    const raw = JSON.parse(await Bun.file(profilePath).text());
    profile = raw;
    currentTariffId ??= raw.currentTariffId;
  }

  if (arg("kwh")) profile.kwhPerMonth = Number(arg("kwh"));
  if (arg("kva")) profile.kvaPower = Number(arg("kva"));

  if (profile.kwhPerMonth == null) {
    console.error(
      "Δώσε κατανάλωση: --bill <file>  ή  --profile <file.json>  ή  --kwh <N> [--kva <N>]",
    );
    process.exit(1);
  }

  const full: Profile = {
    kwhPerMonth: profile.kwhPerMonth,
    kvaPower: profile.kvaPower ?? 8,
    onTimePayment: profile.onTimePayment ?? true,
    requireNoExitPenalty: profile.requireNoExitPenalty ?? false,
    nightShare: profile.nightShare ?? 0,
    lifeContext: profile.lifeContext,
  };

  console.error(
    `[cli] profile: ${full.kwhPerMonth} kWh/μήνα, ${full.kvaPower} kVA, ` +
      `night ${(full.nightShare! * 100).toFixed(0)}%, advisor=${advisor.name}\n`,
  );

  const { narrative } = await advise({ profile: full, currentTariffId, advisor });
  console.log(narrative);
}

if (import.meta.main) {
  await main();
}
