/**
 * claude.ts — the LLM-backed advisor (optional).
 *
 * Used only when ANTHROPIC_API_KEY is set. Interactive runs inside Claude Code
 * stay on your Max subscription; headless/Agent-SDK runs draw from the monthly
 * Agent SDK credit ($200 on Max 20x) then API rates. Bill analysis is tiny in
 * tokens, so it sits comfortably inside the credit.
 *
 * The SDK is imported lazily so the deterministic path never requires it.
 */

import type { Advisor, NarrativeContext } from "./provider.ts";
import type { Profile } from "../domain/types.ts";
import { DeterministicAdvisor } from "./deterministic.ts";

const EXTRACT_MODEL = process.env.REVMA_EXTRACT_MODEL ?? "claude-haiku-4-5-20251001";
const NARRATE_MODEL = process.env.REVMA_NARRATE_MODEL ?? "claude-sonnet-4-6";

export class ClaudeAdvisor implements Advisor {
  readonly name = "claude";
  private fallback = new DeterministicAdvisor();

  private async client() {
    const mod = await import("@anthropic-ai/sdk");
    const Anthropic = (mod as any).default ?? mod;
    return new Anthropic();
  }

  async extractProfile(billText: string): Promise<Partial<Profile>> {
    const anthropic = await this.client();
    const prompt =
      "Από το παρακάτω κείμενο λογαριασμού ρεύματος, εξήγαγε ΜΟΝΟ JSON με πεδία: " +
      "kwhPerMonth (number), kvaPower (number), nightShare (0..1, μερίδιο νυχτερινής). " +
      "Αν λείπει κάτι, παράλειψέ το. Καθόλου άλλο κείμενο.\n\n---\n" +
      billText.slice(0, 8000);
    const res = await anthropic.messages.create({
      model: EXTRACT_MODEL,
      max_tokens: 300,
      messages: [{ role: "user", content: prompt }],
    });
    const text = res.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("");
    try {
      return JSON.parse(text.replace(/```json|```/g, "").trim()) as Partial<Profile>;
    } catch {
      // If the model returns prose, fall back to the deterministic regex.
      return this.fallback.extractProfile(billText);
    }
  }

  async narrate(ctx: NarrativeContext): Promise<string> {
    const anthropic = await this.client();
    // Hand the model the ALREADY-COMPUTED numbers. It writes prose; it does not calculate.
    const facts = JSON.stringify(
      {
        profile: ctx.profile,
        ranked: ctx.ranked.map((r) => ({
          provider: r.tariff.provider,
          name: r.tariff.name,
          color: r.tariff.color,
          monthly: r.cost.monthlyTotal,
          annual: r.cost.annualTotal,
          effectivePerKwh: r.cost.effectivePricePerKwh,
          isFloor: r.cost.isFloor,
          eligible: r.eligible,
          flags: r.flags,
          exclusions: r.exclusionReasons,
        })),
      },
      null,
      2,
    );
    const system =
      "Είσαι σύμβουλος ενέργειας. Γράφεις στα ελληνικά, σύντομα, ειλικρινά. " +
      "ΜΗΝ αλλάξεις κανένα νούμερο — χρησιμοποίησε ΜΟΝΟ τα δοσμένα. " +
      "Ξεκαθάρισε ότι οι τιμές +ΜΔ είναι floors και ότι ο χρήστης πρέπει να επιβεβαιώσει στο energycost.gr.";
    const res = await anthropic.messages.create({
      model: NARRATE_MODEL,
      max_tokens: 1200,
      system,
      messages: [
        {
          role: "user",
          content:
            "Με βάση αυτά τα υπολογισμένα δεδομένα, γράψε σύσταση (καλύτερη καθαρή επιλογή, " +
            "φθηνότερο floor, σύγκριση με τρέχον αν υπάρχει) και κλείσε με προειδοποίηση επιβεβαίωσης:\n\n" +
            facts,
        },
      ],
    });
    return res.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("");
  }
}
