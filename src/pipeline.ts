/**
 * pipeline.ts — orchestration. Load tariffs (cache or seed) → deterministic
 * rank → narrate. The only non-deterministic step is narration (and optional
 * bill extraction). No database, no setup.
 */

import type { Profile, RankedResult, RegulatedCharges } from "./domain/types.ts";
import { loadMarket, loadRegulated } from "./data/store.ts";
import type { PendingTariff } from "./data/raaey.ts";
import { rank } from "./core/ranker.ts";
import { getAdvisor, type Advisor } from "./llm/provider.ts";

export interface AdviseInput {
  profile: Profile;
  currentTariffId?: string;
  advisor?: Advisor;
}

export interface AdviseOutput {
  ranked: RankedResult[];
  pending: PendingTariff[];
  narrative: string;
  regulated: RegulatedCharges;
  advisorName: string;
  asOf: string;
}

export async function advise(input: AdviseInput): Promise<AdviseOutput> {
  const market = await loadMarket();
  const regulated = loadRegulated();

  // Only the rankable set is ranked; price-pending tariffs bypass ranking entirely.
  const ranked = rank(market.rankable, input.profile, regulated);
  const advisor = input.advisor ?? (await getAdvisor());
  const narrative = await advisor.narrate({
    profile: input.profile,
    ranked,
    regulated,
    currentTariffId: input.currentTariffId,
    pending: market.pending,
    asOf: market.asOf,
  });

  return { ranked, pending: market.pending, narrative, regulated, advisorName: advisor.name, asOf: market.asOf };
}
