/**
 * provider.ts — the thin LLM seam.
 *
 * The LLM does exactly two things and nothing else:
 *   1) extractProfile: messy bill text → structured Profile (LLMs are good at this)
 *   2) narrate: ranked numbers → Greek advisory prose (LLMs are good at this)
 *
 * It NEVER computes a price. The factory falls back to a fully deterministic
 * advisor when no API key is present, so the repo runs end-to-end with zero secrets.
 */

import type { Profile, RankedResult, RegulatedCharges } from "../domain/types.ts";
import type { PendingTariff } from "../data/raaey.ts";

export interface NarrativeContext {
  profile: Profile;
  ranked: RankedResult[];
  regulated: RegulatedCharges;
  currentTariffId?: string;
  /** Price-pending tariffs — surfaced in a separate block, never ranked (Feature 004). */
  pending?: PendingTariff[];
  /** Publication month of the ranked market (YYYY-MM). */
  asOf?: string;
}

export interface Advisor {
  readonly name: string;
  extractProfile(billText: string): Promise<Partial<Profile>>;
  narrate(ctx: NarrativeContext): Promise<string>;
}

/**
 * Pick the advisor. Order:
 *   REVMA_ADVISOR=deterministic  → force deterministic (e.g. CI/demo)
 *   ANTHROPIC_API_KEY present     → Claude (Agent SDK credit on Max 20x, or API)
 *   otherwise                     → deterministic
 */
export async function getAdvisor(): Promise<Advisor> {
  const forced = process.env.REVMA_ADVISOR;
  if (forced === "deterministic") {
    const { DeterministicAdvisor } = await import("./deterministic.ts");
    return new DeterministicAdvisor();
  }
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const { ClaudeAdvisor } = await import("./claude.ts");
      return new ClaudeAdvisor();
    } catch (err) {
      console.error("[advisor] Claude unavailable, falling back to deterministic:", String(err));
    }
  }
  const { DeterministicAdvisor } = await import("./deterministic.ts");
  return new DeterministicAdvisor();
}
