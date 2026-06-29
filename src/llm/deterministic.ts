/**
 * deterministic.ts — zero-LLM advisor.
 *
 * Proves the point of the architecture: most of the "intelligence" people expect
 * from an AI tool is actually deterministic. This advisor:
 *   - extracts a Profile from a Protergia-format bill with regex
 *   - writes the structured Greek recommendation from a template
 * It runs with no API key, no network, and is the default in CI/demo.
 */

import type { Advisor, NarrativeContext } from "./provider.ts";
import type { Profile, RankedResult, Tariff, WelcomeBenefit } from "../domain/types.ts";
import type { PendingTariff } from "../data/raaey.ts";
import { fmtEur, fmtKwhPrice } from "../core/format.ts";

export class DeterministicAdvisor implements Advisor {
  readonly name = "deterministic";

  async extractProfile(billText: string): Promise<Partial<Profile>> {
    const kwh = matchNum(billText, /Ύψος\s+Κατανάλωσης\s+σε\s+kWh\s+([\d.,]+)/i);
    const kva = matchNum(billText, /Μονοφασική[^0-9]*([\d.,]+)\s*kVA/i)
      ?? matchNum(billText, /([\d.,]+)\s*kVA/i);
    const night = matchNum(billText, /Ενέργεια\s+Νύχτας[^\n]*?\b(\d+)\s*$/im);

    const profile: Partial<Profile> = {};
    if (kwh != null) profile.kwhPerMonth = kwh;
    if (kva != null) profile.kvaPower = kva;
    if (night != null && kwh != null && kwh > 0) {
      profile.nightShare = Math.max(0, Math.min(1, night / kwh));
    }
    return profile;
  }

  async narrate(ctx: NarrativeContext): Promise<string> {
    const { profile, ranked } = ctx;
    const eligible = ranked.filter((r) => r.eligible);
    const confident = eligible.filter((r) => !r.cost.isFloor && !r.cost.isLowerBound);
    const floors = eligible.filter((r) => r.cost.isFloor);
    const lowerBounds = eligible.filter((r) => r.cost.isLowerBound && !r.cost.isFloor);
    const current = ranked.find((r) => r.tariff.id === ctx.currentTariffId);

    const topClean = confident[0];
    const topFloor = floors[0];
    const topLB = lowerBounds[0];

    const lines: string[] = [];
    lines.push("## Σύσταση\n");

    if (topClean) {
      lines.push(
        `**Καλύτερη βέβαιη επιλογή:** ${topClean.tariff.provider} — ${topClean.tariff.name}, ` +
          `~${fmtEur(topClean.cost.monthlyTotal)}/μήνα (~${fmtEur(topClean.cost.annualTotal)}/χρόνο, ενέργεια χωρίς δημοτικά).`,
      );
      if (topClean.flags.length) lines.push(`  ↳ ${topClean.flags.join(" · ")}`);
    }
    if (topLB) {
      lines.push(
        `\n**Ίσως φθηνότερο, αλλά ανεπιβεβαίωτο:** ${topLB.tariff.provider} — ${topLB.tariff.name}, ` +
          `από ~${fmtEur(topLB.cost.monthlyTotal)}/μήνα (κάτω όριο — ${topLB.cost.unknownCostFields.join(", ")} μη επιβεβαιωμένο· η πραγματική τιμή μπορεί να είναι υψηλότερη).`,
      );
    }
    if (topFloor) {
      lines.push(
        `\n**Φθηνότερο floor (+ΜΔ, χρειάζεται επιβεβαίωση μήνα):** ${topFloor.tariff.provider} — ${topFloor.tariff.name}, ` +
          `floor ~${fmtEur(topFloor.cost.monthlyTotal)}/μήνα. Η τελική τιμή ανεβαίνει με τον μηχανισμό διακύμανσης.`,
      );
    }
    if (current) {
      const delta = topClean ? current.cost.monthlyTotal - topClean.cost.monthlyTotal : 0;
      lines.push(
        `\n**Σε σχέση με το τρέχον (${current.tariff.provider} ${current.tariff.name}):** ` +
          `~${fmtEur(current.cost.monthlyTotal)}/μήνα` +
          (topClean && delta > 0 ? ` → εξοικονόμηση ~${fmtEur(delta)}/μήνα με την κορυφαία καθαρή επιλογή.` : "."),
      );
    }

    // The "why" — reasoning derived purely from deterministic facts (never invented).
    const why = buildWhyReasons(topClean, topLB, topFloor, current);
    if (why.length) {
      lines.push("\n## Γιατί αυτές οι επιλογές");
      for (const reason of why) lines.push(`- ${reason}`);
    }

    lines.push("\n### Πλήρης κατάταξη");
    lines.push(rankTable(ranked, profile));

    if (ctx.pending && ctx.pending.length) lines.push("\n" + pendingBlock(ctx.pending));

    lines.push(
      "\n> ⚠️ **Επιβεβαίωσε πάντα** την τρέχουσα τιμή στο επίσημο εργαλείο της ΡΑΑΕΥ " +
        "(energycost.gr / invoices.rae.gr) πριν αλλάξεις πάροχο. Οι τιμές με **+ΜΔ** είναι floors, " +
        "όχι τελικές. Τα νούμερα αφορούν μόνο την ενέργεια (χωρίς δημοτικά/ΕΡΤ ~14€/μήνα, ίδια για όλους).",
    );

    return lines.join("\n");
  }
}

/**
 * buildWhyReasons — turn the ranked facts into a short, honest "why" for the
 * headline recommendation. Returns a list of Greek bullet strings (no leading "-").
 *
 * HARD RULE (CLAUDE.md invariant #1 & #5): every reason MUST trace to a fact that
 * is already on these RankedResults. Never assert a justification the numbers don't
 * support, and never argue a floor/lower-bound is "the cheapest" — explain instead
 * WHY the confident pick wins despite a cheaper-looking headline elsewhere.
 *
 * Facts available to cite:
 *   topClean.cost.monthlyTotal / annualTotal   — the confident total (price you pay)
 *   topClean.tariff.standingChargePerMonth     — 0 = real zero πάγιο
 *   topClean.tariff.contractMonths             — null = αορίστου (no commitment)
 *   topClean.tariff.hasExitPenalty             — ρήτρα πρόωρης αποχώρησης
 *   topLB?.cost.monthlyTotal                   — cheaper HEADLINE, but…
 *   topLB?.cost.unknownCostFields              — …unknown inputs → can only rise
 *   topFloor?.cost.monthlyTotal                — +ΜΔ floor, final price floats up
 *   current?.cost.monthlyTotal                 — to quantify the switch saving
 *
 * @returns one Greek sentence per reason; an empty array yields no "Why" section.
 */
function buildWhyReasons(
  topClean: RankedResult | undefined,
  topLB: RankedResult | undefined,
  topFloor: RankedResult | undefined,
  current: RankedResult | undefined,
): string[] {
  const reasons: string[] = [];
  // TODO(you): build the reasoning. A strong report explains, in order:
  //   1) why topClean is the SAFE pick (confirmed total + its concrete perks),
  //   2) why topLB is NOT the headline despite a lower number (unknown πάγιο),
  //   3) why topFloor is NOT comparable as a guaranteed price (+ΜΔ floats up),
  //   4) the concrete €/μήνα (and €/χρόνο) gain vs `current`, if cheaper.
  // Use fmtEur(...) for every money value. Keep each bullet to one sentence.
  return reasons;
}

function rankTable(ranked: RankedResult[], profile: Profile): string {
  const head =
    `| # | Πάροχος / Πρόγραμμα | Τύπος | €/kWh | Πάγιο | €/μήνα | €/χρόνο | Σημειώσεις |\n` +
    `|---|---|---|---|---|---|---|---|`;
  const rows = ranked.map((r, i) => {
    const t = r.tariff;
    const pagio = t.standingChargePerMonth == null ? "[;]" : fmtEur(t.standingChargePerMonth);
    const floor = r.cost.isFloor ? " (floor)" : "";
    const elig = r.eligible ? "" : " ❌ " + r.exclusionReasons.join(", ");
    const notes = ([...r.flags, ...factTags(t)].join(" · ") + elig).trim() || "—";
    return `| ${i + 1} | ${t.provider} ${t.name} | ${t.color} | ${fmtKwhPrice(r.cost.effectivePricePerKwh)} | ${pagio} | ${fmtEur(r.cost.monthlyTotal)}${floor} | ${fmtEur(r.cost.annualTotal)} | ${notes} |`;
  });
  return [head, ...rows].join("\n") + `\n\n_Στα ${profile.kwhPerMonth} kWh/μήνα, ${profile.kvaPower} kVA, ${profile.onTimePayment ? "με" : "χωρίς"} έκπτωση συνέπειας._`;
}

/** Greek labels for non-cost facts surfaced on a row (facts only — no score). */
function welcomeBenefitLabel(b: WelcomeBenefit): string {
  const kind =
    b.type === "GIFT" ? "δώρο" :
    b.type === "CASHBACK" ? "επιστροφή" :
    b.type === "BILL_CREDIT" ? "πίστωση" :
    "δωρεάν kWh";
  return b.valueEur != null ? `${kind} ${b.valueEur}€` : kind;
}

function factTags(t: Tariff): string[] {
  const tags: string[] = [];
  if (t.welcomeBenefit) tags.push(welcomeBenefitLabel(t.welcomeBenefit));
  if (t.tiers && t.tiers.length) tags.push("κλιμακωτή χρέωση");
  if (t.zone === "DAY_NIGHT") tags.push("διζωνικό");
  return tags;
}

/** The «Τιμή αναμένεται» block — price-pending tariffs, surfaced but never ranked. */
function pendingBlock(pending: PendingTariff[]): string {
  const head =
    `### Τιμή αναμένεται (${pending.length})\n` +
    `> Η ΡΑΑΕΥ δεν έχει δημοσιεύσει ακόμη τιμή μήνα γι' αυτά — δεν κατατάσσονται.\n\n` +
    `| Πάροχος / Πρόγραμμα | Τύπος | Διάρκεια | Σημειώσεις |\n` +
    `|---|---|---|---|`;
  const rows = pending.map((p) => {
    const dur = p.contractMonths == null ? "αορίστου" : `${p.contractMonths} μήνες`;
    const facts = [
      p.standingChargePerMonth === 0 ? "μηδενικό πάγιο" : null,
      p.welcomeBenefit ? welcomeBenefitLabel(p.welcomeBenefit) : null,
    ].filter(Boolean).join(" · ") || "—";
    return `| ${p.provider} ${p.name} | ${p.color} | ${dur} | ${facts} |`;
  });
  return [head, ...rows].join("\n");
}

function matchNum(text: string, re: RegExp): number | null {
  const m = text.match(re);
  if (!m) return null;
  const raw = m[1].replace(/\./g, "").replace(",", ".");
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
