/**
 * raaey.ts — pure parse/normalise helpers for the ΡΑΑΕΥ residential tariff list.
 *
 * Feature 003. Deliberately side-effect-free so every rule is unit-tested without a
 * network call (Constitution I/VI). The IO orchestration (fetch + seed fallback +
 * cache write) lives in `ingest.ts`; this module only turns already-extracted rows
 * into the canonical `Tariff` shape and derives facts.
 *
 * Honesty rules baked in:
 *   - Article III: we extract FACTS only — never a score/rating.
 *   - Article IV: an unpublished πάγιο stays `null`; we never coerce it to 0.
 *   - Plan mitigation: parse FAILS CLOSED — anything we can't confidently read
 *     returns [], so the caller keeps the last good seed/cache rather than caching junk.
 *
 * NOTE: `parseRaaeyHtml`'s table extraction is a guarded seam. invoices.rae.gr was
 * mid-migration (HTTP 503) when this shipped, so the real table shape is uncaptured;
 * until a real fixture exists (T001), extraction returns [] for anything that isn't a
 * confidently-parsed tariff table, which is the safe default.
 */

import type {
  Tariff,
  TariffColor,
  Zone,
  DiscountCondition,
  PriceTier,
  WelcomeBenefit,
} from "../domain/types.ts";

/** ΡΑΑΕΥ marks a not-yet-announced monthly price with this exact phrase. */
const PRICE_PENDING_RE = /δεν είναι ακόμα γνωστή/;

/** A single tariff row as extracted from ΡΑΑΕΥ, BEFORE unit normalisation. */
export interface RaaeyRawRow {
  provider: string;
  name: string;
  /** Supply price as published by ΡΑΑΕΥ, in €/MWh. */
  pricePerMwh: number;
  /** Monthly standing charge €/month, or `null` when ΡΑΑΕΥ does not publish one. */
  standingChargePerMonth: number | null;
  /** On-time/loyalty discount as published, in €/MWh (optional). */
  loyaltyDiscountPerMwh?: number;
  hasVariationMechanism: boolean;
  hasExitPenalty: boolean;
  /** Committed term in months, or `null` for open-ended (αορίστου). */
  contractMonths: number | null;
  smartMeterRequired?: boolean;
  zone?: Zone;
  green?: boolean;
  /** Free-text «Παρατηρήσεις» to mine for fact-tokens. */
  notes?: string;
}

/** ΡΑΑΕΥ publishes €/MWh; the rest of the system speaks €/kWh. */
const MWH_TO_KWH = 1000;

function round5(n: number): number {
  return Math.round(n * 1e5) / 1e5;
}

function slug(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, "-").replace(/[()]/g, "");
}

/**
 * Structural colour cross-check (ΡΑΑΕΥ 2026 categories). The queried category view
 * is the primary signal; this derives colour from facts so a mismatch can be caught:
 *   variation mechanism → ΚΙΤΡΙΝΟ · fixed & ≥12-month → ΜΠΛΕ ·
 *   hourly/smart-meter/dynamic → ΠΟΡΤΟΚΑΛΙ · otherwise the special formula → ΠΡΑΣΙΝΟ.
 */
export function deriveColour(
  row: Pick<RaaeyRawRow, "hasVariationMechanism" | "contractMonths"> &
    Partial<Pick<RaaeyRawRow, "smartMeterRequired" | "zone">>,
  categoryHint?: TariffColor,
): TariffColor {
  if (row.smartMeterRequired || row.zone === "DYNAMIC") return "ORANGE";
  if (row.hasVariationMechanism) return "YELLOW";
  if (row.contractMonths != null && row.contractMonths >= 12) return "BLUE";
  return categoryHint ?? "GREEN";
}

/** Turn one extracted row into the canonical `Tariff` (units, colour, provenance). */
export function normaliseRaaeyRow(
  raw: RaaeyRawRow,
  asOf: string,
  categoryHint?: TariffColor,
): Tariff {
  const tokens = raw.notes ? mapConditionTokens(raw.notes) : {};
  return {
    id: slug(`${raw.provider}-${raw.name}`),
    provider: raw.provider,
    name: raw.name,
    color: deriveColour(raw, categoryHint),
    pricePerKwh: round5(raw.pricePerMwh / MWH_TO_KWH),
    // Article IV: null stays null; only a published number is divided.
    standingChargePerMonth: raw.standingChargePerMonth,
    loyaltyDiscountPerKwh:
      raw.loyaltyDiscountPerMwh == null ? 0 : round5(raw.loyaltyDiscountPerMwh / MWH_TO_KWH),
    hasVariationMechanism: raw.hasVariationMechanism,
    hasExitPenalty: raw.hasExitPenalty,
    contractMonths: raw.contractMonths,
    zone: raw.zone ?? tokens.zone,
    green: raw.green ?? tokens.green,
    smartMeterRequired: raw.smartMeterRequired,
    discountConditions: tokens.discountConditions,
    notes: raw.notes,
    source: "ΡΑΑΕΥ invoices.rae.gr/oikiako",
    asOf,
  };
}

/** Fact-tokens mined from «Παρατηρήσεις» free text. Facts only — no scoring (Article III). */
export function mapConditionTokens(notes: string): {
  discountConditions?: DiscountCondition[];
  zone?: Zone;
  green?: boolean;
} {
  const t = notes.toLowerCase();
  const conditions: DiscountCondition[] = [];
  if (/συνέπει/.test(t)) conditions.push("ON_TIME_PAYMENT");
  if (/ηλεκτρονικ\S* λογαριασμ|e-?bill|e-?λογαριασμ/.test(t)) conditions.push("E_BILL");
  if (/πάγια εντολή|άμεση χρέωση|direct debit/.test(t)) conditions.push("DIRECT_DEBIT");
  if (/αυτόματη ανανέωση|auto.?renew/.test(t)) conditions.push("AUTO_RENEW");

  const out: { discountConditions?: DiscountCondition[]; zone?: Zone; green?: boolean } = {};
  if (conditions.length) out.discountConditions = conditions;
  if (/(ημερήσι|ημέρας).*(νυχτεριν|νύχτας)|(νυχτεριν|νύχτας).*(ημερήσι|ημέρας)|ημερονύκτι/.test(t))
    out.zone = "DAY_NIGHT";
  else if (/ωριαί|δυναμικ|hourly|dynamic/.test(t)) out.zone = "DYNAMIC";
  if (/100% ?απε|εγγυήσεις προέλευσης|ανανεώσιμ|πράσιν(η|ο) ενέργεια/.test(t)) out.green = true;
  return out;
}

// ──────────────────────────────────────────────────────────────────────────
// energycost.gr source (2026-) — the live ΡΑΑΕΥ tool after the invoices.rae.gr
// migration. It's a JS-rendered DataTables grid behind a WAF, so rows are
// extracted in the browser as string[] (see samples/raaey/oikiako-2026-06.fixture.json)
// and normalised here. Colour is a PUBLISHED fact (color_yellow|blue|green class);
// prices are already €/kWh (no MWH_TO_KWH division on this source).
// ──────────────────────────────────────────────────────────────────────────

/** One extracted DataTables row + the column-name vector it aligns to. */
export interface EnergycostFixture {
  fields: string[];
  rows: string[][];
}

function num(s: string): number {
  return Number(s.replace(",", "."));
}

/** All €/kWh-range decimals (0 < n < 1) in publication order. */
function supplyNumbers(raw: string): number[] {
  return [...raw.matchAll(/(\d+[.,]\d+)/g)].map((m) => num(m[1])).filter((n) => n > 0 && n < 1);
}

/**
 * Parse a ΡΑΑΕΥ supply-price cell. Handles three real shapes:
 *   plain "0.15384" · consumption-tiered "0KWh - 500KWh 0.137 501KWh + 0.187 …"
 *   · dual-zone "…Διζωνικής Κατανάλωσης 0.132". Returns the single-zone headline
 *   price, any consumption tiers, and whether a dual (day/night) zone is present.
 */
export function parseSupplyPrice(raw: string): {
  pricePerKwh: number | null;
  tiers?: PriceTier[];
  dualZone: boolean;
  /** false when ΡΑΑΕΥ hasn't published this month's price yet (Article IV: UNKNOWN). */
  known: boolean;
} {
  const dualZone = /Διζωνικ/.test(raw);
  const nums = supplyNumbers(raw);
  // No numeric price at all → the month's price is pending; UNKNOWN, never 0.
  if (nums.length === 0) return { pricePerKwh: null, dualZone, known: false };
  // "0KWh - {N}KWh {p1} … {p2}" — threshold/tiered. p2 = first decimal AFTER p1.
  const tierM = raw.match(/0\s*KWh\s*-\s*(\d+)\s*KWh\s*(\d+[.,]\d+)[\s\S]*?(\d+[.,]\d+)/);
  if (tierM) {
    const p1 = num(tierM[2]);
    const p2 = num(tierM[3]);
    return {
      pricePerKwh: p1,
      tiers: [
        { uptoKwh: Number(tierM[1]), price: p1 },
        { uptoKwh: null, price: p2 },
      ],
      dualZone,
      known: true,
    };
  }
  return { pricePerKwh: nums[0], dualZone, known: true };
}

/**
 * Parse a πάγιο (standing-charge) cell. Blank → null (UNKNOWN, Article IV). A tiered
 * standing charge ("0KWh - 150KWh 7.95 151KWh + 15.90") takes the first tier as the
 * headline monthly πάγιο. A pending value (no number) → null.
 */
export function parseStandingCharge(raw: string): number | null {
  if (raw.trim() === "" || PRICE_PENDING_RE.test(raw)) {
    const n = raw.match(/\d+[.,]\d+/);
    return n ? round5(num(n[0])) : null;
  }
  const n = raw.match(/\d+[.,]\d+/) ?? raw.match(/\d+/);
  return n ? round5(num(n[0])) : null;
}

/** Detect a published welcome benefit (gift/cashback/credit/free-kWh) from notes. Fact only. */
export function detectWelcomeBenefit(notes: string): WelcomeBenefit | null {
  if (!notes) return null;
  const eur = notes.match(/(\d+)\s*€/);
  const valueEur = eur ? Number(eur[1]) : undefined;
  if (/δωρεάν.{0,12}kWh|πρώτες\s+\d+\s*kWh/i.test(notes))
    return { type: "FREE_KWH", note: notes.slice(0, 80) };
  if (/πίστωσ/i.test(notes)) return { type: "BILL_CREDIT", valueEur, note: notes.slice(0, 80) };
  if (/δώρο|cashback|επιστροφ/i.test(notes))
    return { type: notes.match(/cashback/i) ? "CASHBACK" : "GIFT", valueEur, note: notes.slice(0, 80) };
  return null;
}

/** Scenario tags a tariff exhibits — used to prove the dataset/parser cover every case. */
export function classifyScenarios(row: string[], fields: string[]): string[] {
  const get = (k: string) => row[fields.indexOf(k)] ?? "";
  const price = `${get("priceBase")} ${get("priceDisc")}`;
  const pagio = get("pagioBase");
  const conds = `${get("baseCond")} ${get("pagioCond")}`.trim();
  const notes = get("notes");
  const tags: string[] = [];
  if (!/\d+[.,]\d+/.test(price)) tags.push("PRICE_PENDING");
  if (/\d+\s*KWh\s*-\s*\d+\s*KWh|\d+\s*KWh\s*\+/.test(price)) tags.push("TIERED_PRICE");
  if (/Διζωνικ/.test(price)) tags.push("DUAL_ZONE");
  if (/KWh/.test(pagio)) tags.push("TIERED_STANDING");
  if (/Αορίστου/.test(get("contract"))) tags.push("OPEN_ENDED");
  if (parseStandingCharge(pagio) === 0) tags.push("ZERO_STANDING");
  if (conds) tags.push("CONDITIONAL_DISCOUNT");
  if (/ΔΚΑ|Διακύμανση/i.test(notes) || get("publishedColor") === "YELLOW") tags.push("VARIATION");
  if (detectWelcomeBenefit(notes)) tags.push("WELCOME_BENEFIT");
  return tags;
}

/** "12" → 12 · "18" → 18 · "Αορίστου Διάρκειας" (or empty) → null (open-ended). */
export function parseContract(raw: string): number | null {
  const m = raw.match(/\d+/);
  return m ? Number(m[0]) : null;
}

/** Normalise one extracted energycost.gr row → Tariff. Colour is taken as published. */
export function energycostRowToTariff(row: string[], fields: string[], asOf: string): Tariff {
  const get = (k: string) => row[fields.indexOf(k)] ?? "";
  const provider = get("provider");
  const name = get("name");
  const base = parseSupplyPrice(get("priceBase"));
  const disc = parseSupplyPrice(get("priceDisc"));
  const notes = get("notes");
  const conditionText = [get("baseCond"), get("pagioCond"), notes].filter(Boolean).join(" ");
  const tokens = mapConditionTokens(conditionText);
  const color = (get("publishedColor") || "GREEN") as TariffColor;
  const basePrice = base.pricePerKwh ?? 0;
  const discPrice = disc.pricePerKwh ?? basePrice;

  return {
    id: slug(`${provider}-${name}`),
    provider,
    name,
    color, // published fact (color_* class) — not derived
    pricePerKwh: round5(basePrice),
    tiers: base.tiers,
    standingChargePerMonth: parseStandingCharge(get("pagioBase")),
    // Loyalty discount = base − conditional price (what paying on time saves).
    loyaltyDiscountPerKwh: round5(Math.max(0, basePrice - discPrice)),
    hasVariationMechanism: /ΔΚΑ|Διακύμανση|κυμαιν/i.test(conditionText) || color === "YELLOW",
    hasExitPenalty: false, // not published as a discrete column on this source
    contractMonths: parseContract(get("contract")),
    zone: base.dualZone ? "DAY_NIGHT" : tokens.zone,
    green: tokens.green,
    discountConditions: tokens.discountConditions,
    welcomeBenefit: detectWelcomeBenefit(notes),
    notes: notes || undefined,
    source: "ΡΑΑΕΥ energycost.gr/oikiako",
    asOf,
  };
}

/** A tariff ΡΑΑΕΥ lists but whose month price is not yet published — surfaced, never ranked. */
export interface PendingTariff {
  id: string;
  provider: string;
  name: string;
  color: TariffColor;
  contractMonths: number | null;
  standingChargePerMonth: number | null;
  welcomeBenefit: WelcomeBenefit | null;
  reason: "PRICE_PENDING";
}

/**
 * Split the full market into what can be RANKED (price known) vs what is PENDING
 * (price not yet announced — Article IV/V: surfaced separately, never the cheapest),
 * and tally scenario coverage so we can prove every real case is represented.
 */
export function parseEnergycostMarket(
  fix: EnergycostFixture,
  asOf: string,
): { rankable: Tariff[]; pending: PendingTariff[]; scenarios: Record<string, number> } {
  const rankable: Tariff[] = [];
  const pending: PendingTariff[] = [];
  const scenarios: Record<string, number> = {};
  for (const row of fix.rows) {
    for (const tag of classifyScenarios(row, fix.fields)) scenarios[tag] = (scenarios[tag] ?? 0) + 1;
    const get = (k: string) => row[fix.fields.indexOf(k)] ?? "";
    if (!parseSupplyPrice(get("priceBase")).known) {
      pending.push({
        id: slug(`${get("provider")}-${get("name")}`),
        provider: get("provider"),
        name: get("name"),
        color: (get("publishedColor") || "GREEN") as TariffColor,
        contractMonths: parseContract(get("contract")),
        standingChargePerMonth: parseStandingCharge(get("pagioBase")),
        welcomeBenefit: detectWelcomeBenefit(get("notes")),
        reason: "PRICE_PENDING",
      });
    } else {
      rankable.push(energycostRowToTariff(row, fix.fields, asOf));
    }
  }
  return { rankable, pending, scenarios };
}

/** Map a whole captured fixture → Tariff[] (skips rows missing a provider/name/price). */
export function parseEnergycostFixture(fix: EnergycostFixture, asOf: string): Tariff[] {
  return fix.rows
    .map((r) => energycostRowToTariff(r, fix.fields, asOf))
    .filter((t) => t.provider && t.name && t.pricePerKwh > 0);
}

/**
 * Cross-check the published colour against structure (AC4). On energycost.gr colour
 * is authoritative, so this only FLAGS rows whose structure disagrees — it never
 * overrides the published fact. Returns the agreement ratio + the mismatching rows.
 */
export function crossCheckColour(tariffs: Tariff[]): {
  ratio: number;
  mismatches: { id: string; published: TariffColor; derived: TariffColor }[];
} {
  const mismatches: { id: string; published: TariffColor; derived: TariffColor }[] = [];
  for (const t of tariffs) {
    const derived = deriveColour(t);
    if (derived !== t.color) mismatches.push({ id: t.id, published: t.color, derived });
  }
  return { ratio: (tariffs.length - mismatches.length) / tariffs.length, mismatches };
}

/**
 * Parse the ΡΑΑΕΥ HTML list → raw rows. FAILS CLOSED: returns [] for an error page,
 * empty input, or anything without a confidently-recognised tariff table, so a bad
 * fetch can never overwrite good data with garbage.
 *
 * Table extraction proper is pending a real captured fixture (T001) — the live source
 * was migrating (HTTP 503) at implementation time.
 */
export function parseRaaeyHtml(html: string, _categoryHint?: TariffColor): RaaeyRawRow[] {
  if (!html || html.length < 64) return [];
  // Known unavailable/migration markers → fall back.
  if (/service temporarily unavailable|μεταφορά ιστότοπου|503/i.test(html)) return [];
  // A real tariff view exposes the regulator's price table; absent it, we don't guess.
  if (!/<table[\s>]/i.test(html)) return [];
  // TODO(T001): with a captured fixture, extract rows here and validate each
  // (provider, name, numeric €/MWh price) before returning; drop the row otherwise.
  return [];
}
