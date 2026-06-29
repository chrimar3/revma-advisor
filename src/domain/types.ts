/**
 * Domain types — the shared vocabulary of the system.
 *
 * Design note: every monetary computation in this project flows through these
 * types and the pure functions in `src/core`. No LLM ever produces a number.
 * The LLM only (a) extracts a Profile from a messy bill and (b) writes prose.
 */

/** ΡΑΑΕΥ colour categories (2026). */
export type TariffColor = "BLUE" | "GREEN" | "YELLOW" | "ORANGE";
// BLUE = Σταθερό/Fixed · GREEN = Ειδικό/Special · YELLOW = Κυμαινόμενο/Floating · ORANGE = Δυναμικό/Dynamic

/**
 * Extended fact-token vocabulary.
 *
 * CARDINAL RULE: every token is a VERIFIABLE FACT from ΡΑΑΕΥ / the provider.
 * The tool stores NO score, rating, or judgment. Preference direction is ALWAYS
 * the user's — the engine filters on a fact only when the user asks for it, and
 * never ranks by it.
 *
 * Field roles (see JSDoc tags below):
 *   [COST] feeds the deterministic calculator
 *   [HARD] binary eligibility filter the user can set (objective constraint)
 *   [SOFT] surfaced fact the user may filter on, with no inherent "better" direction
 */
export type Zone = "DAY" | "DAY_NIGHT" | "DYNAMIC";
export type DiscountCondition =
  | "ON_TIME_PAYMENT" | "E_BILL" | "DIRECT_DEBIT" | "BUNDLE" | "AUTO_RENEW" | "PAPERLESS";
export type BundleType = "GAS" | "TELECOM" | "INSURANCE" | "OTHER";
/** RAW market fact (share/years). NEVER translate to a "reliability" judgment. */
export type ProviderSize = "INCUMBENT" | "MID" | "SMALL";
export type PaymentMethod = "CARD" | "DIRECT_DEBIT" | "BANK_TRANSFER" | "CASH";
export interface WelcomeBenefit {
  type: "CASHBACK" | "BILL_CREDIT" | "GIFT" | "FREE_KWH";
  valueEur?: number;
  note?: string;
}

/** A consumption tier, e.g. ΔΕΗ Γ1: 0–200 kWh @ 0.138, rest @ 0.154. */
export interface PriceTier {
  /** Upper bound of this tier in kWh, or null for "and above". */
  uptoKwh: number | null;
  /** Supply price €/kWh for this tier (before loyalty discount). */
  price: number;
}

/** A supplier tariff as published (ΡΑΑΕΥ / provider). Prices exclude VAT & regulated charges. */
export interface Tariff {
  id: string;
  provider: string;
  name: string;
  color: TariffColor;
  /** Base supply price €/kWh. Ignored when `tiers` is set. */
  pricePerKwh: number;
  /** Optional tiered pricing. When present, overrides `pricePerKwh`. */
  tiers?: PriceTier[];
  /** Monthly standing charge (πάγιο) €/month. CONVENTION: `0` = real zero πάγιο; `null` = UNKNOWN/unverified (never silently treated as zero — see CostBreakdown.isLowerBound). */
  standingChargePerMonth: number | null;
  /** Loyalty/on-time discount (έκπτωση συνέπειας) €/kWh, subtracted from supply when the customer pays on time. */
  loyaltyDiscountPerKwh: number;
  /** True when the price carries a variation mechanism (+ΜΔ / ΜΔΚΑ). Then the stored price is a FLOOR, not the final price. */
  hasVariationMechanism: boolean;
  /** True when an early-exit penalty (ρήτρα πρόωρης αποχώρησης) applies. */
  hasExitPenalty: boolean;
  /** Committed term in months, or null for open-ended (αορίστου). */
  contractMonths: number | null;

  // ── Extended fact-tokens (all OPTIONAL; v1 seed may leave them unset) ──
  /** [HARD] Exit-penalty terms if published (amount/formula). Fact, not a rating. */
  exitPenaltyTerms?: string;
  /** [HARD] Whether a guarantee/deposit (εγγύηση) is required. Fact. */
  requiresGuarantee?: boolean;
  /** [COST] Conditions that unlock the discounted price (on-time, e-bill, …). Facts. */
  discountConditions?: DiscountCondition[];
  /** [HARD] Metering zone: day-only, day/night, or hourly-dynamic. Fact (metering type). */
  zone?: Zone;
  /** [SOFT] Backed by guarantees of origin / 100% RES. Fact — not a virtue score. */
  green?: boolean;
  /** [SOFT] Bundled services offered with the tariff. Fact. */
  bundle?: BundleType[];
  /** [SOFT] Provider scale from market share/years. RAW FACT — never map to "reliability". */
  providerSize?: ProviderSize;
  /** [SOFT] Accepted payment methods. Fact. */
  paymentMethods?: PaymentMethod[];
  /** [SOFT] Welcome benefit if published, else null. Fact. */
  welcomeBenefit?: WelcomeBenefit | null;
  /** [HARD] Requires a smart meter (relevant for ORANGE/dynamic). Fact. */
  smartMeterRequired?: boolean;

  /** Free-text caveats surfaced to the user. */
  notes?: string;
  /** Provenance — required, so every number is auditable. */
  source: string;
  asOf: string; // ISO date
}

/** Regulated charges + taxes. Identical across suppliers, so they live in one place. */
export interface RegulatedCharges {
  /** Sum of per-kWh regulated charges (ΑΔΜΗΕ + ΔΕΔΔΗΕ energy + ΥΚΩ + ΕΤΜΕΑΡ + λοιπές + ΔΕΤΕ). */
  variablePerKwh: number;
  /** ΔΕΔΔΗΕ capacity charge €/kVA/year (charged on supply power, not consumption). */
  capacityPerKvaYear: number;
  /** Ειδικός Φόρος Κατανάλωσης €/kWh. */
  efkPerKwh: number;
  /** VAT rate on electricity (0.06 in Greece). */
  vatRate: number;
  source: string;
  asOf: string;
}

/** The consumer's situation. Produced deterministically (regex) or by the LLM from a bill. */
export interface Profile {
  /** Average monthly consumption in kWh. */
  kwhPerMonth: number;
  /** Supply power in kVA (drives the ΔΕΔΔΗΕ capacity charge). */
  kvaPower: number;
  /** Whether the customer pays on time (unlocks loyalty discounts). */
  onTimePayment: boolean;
  /** Hard constraint: exclude tariffs with an early-exit penalty. */
  requireNoExitPenalty: boolean;
  /** Share of consumption on the night meter (0 = all day). Informational. */
  nightShare?: number;

  // ── User-side hard-filter preferences (optional; activate fact filters) ──
  /** [HARD] Only tariffs backed by guarantees of origin. */
  requireGreen?: boolean;
  /** [HARD] Required metering zone. */
  requireZone?: Zone;
  /** [HARD] Exclude tariffs with a committed term longer than this many months. */
  maxContractMonths?: number | null;
  /** [HARD] Require a specific bundled service. */
  requireBundle?: BundleType;

  /** Free-text life context that affected the decision (e.g. "moving Sept 2027"). */
  lifeContext?: string;
}

/** A fully-itemised monthly cost, all numbers from pure code. */
export interface CostBreakdown {
  supplyEnergy: number; // price × kWh, after loyalty discount
  standingCharge: number; // πάγιο
  regulatedVariable: number; // per-kWh regulated
  regulatedCapacity: number; // ΔΕΔΔΗΕ ισχύος
  efk: number;
  vat: number;
  /** Monthly total for the ENERGY bill (excludes municipal/ΕΡΤ, which are identical for all suppliers). */
  monthlyTotal: number;
  annualTotal: number;
  /** Effective supply price €/kWh actually applied (after discount, blended across tiers). */
  effectivePricePerKwh: number;
  /** True when this total is a FLOOR because of a +ΜΔ/ΜΔΚΑ mechanism. */
  isFloor: boolean;
  /**
   * Cost-critical tokens that were UNKNOWN (null) and assumed 0 for the math.
   * E.g. ["standingCharge"]. Empty = every cost input was a confirmed value.
   */
  unknownCostFields: string[];
  /**
   * True when any cost input was unknown → the total is a LOWER BOUND ("from / ≥"),
   * not a confirmed figure. Distinct from `isFloor` (+ΜΔ). The UI must never present
   * a lower-bound total as a confident number.
   */
  isLowerBound: boolean;
}

/** A ranked candidate with eligibility + honesty flags. */
export interface RankedResult {
  tariff: Tariff;
  cost: CostBreakdown;
  eligible: boolean;
  exclusionReasons: string[];
  /** Human-readable warnings, e.g. "+ΜΔ: floor price", "ρήτρα", "πάγιο μη επιβεβαιωμένο". */
  flags: string[];
}
