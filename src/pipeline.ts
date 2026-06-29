/**
 * pipeline.ts — orchestration. Load tariffs (cache or seed) → deterministic
 * rank → narrate. The only non-deterministic step is narration (and optional
 * bill extraction). No database, no setup.
 */

import type { Profile, RankedResult, RegulatedCharges } from "./domain/types.ts";
import { loadTariffs, loadRegulated } from "./data/store.ts";
import { rank } from "./core/ranker.ts";
import { getAdvisor, type Advisor } from "./llm/provider.ts";

export interface AdviseInput {
  profile: Profile;
  currentTariffId?: string;
  advisor?: Advisor;
}

export interface AdviseOutput {
  ranked: RankedResult[];
  narrative: string;
  regulated: RegulatedCharges;
  advisorName: string;
}

export async function advise(input: AdviseInput): Promise<AdviseOutput> {
  const tariffs = await loadTariffs();
  const regulated = loadRegulated();

  const ranked = rank(tariffs, input.profile, regulated);
  const advisor = input.advisor ?? (await getAdvisor());
  const narrative = await advisor.narrate({
    profile: input.profile,
    ranked,
    regulated,
    currentTariffId: input.currentTariffId,
  });

  return { ranked, narrative, regulated, advisorName: advisor.name };
}
