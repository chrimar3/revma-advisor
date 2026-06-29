# Feature 003 — Research & decisions

*Spec Kit `research.md` — choices behind live ΡΑΑΕΥ ingestion, including the mid-implementation source migration.*

## D1 — Use the regulator's aggregator, not 20 provider scrapers
**Decision:** ingest the official ΡΑΑΕΥ list; never scrape commercial aggregators or each supplier.
**Why:** the regulator already aggregates the whole market with verified prices — one trustworthy source vs. N brittle, legally-grey ones. → Constitution V.

## D2 — Refresh monthly, not daily
**Decision:** a once-a-month pull (cron on the 2nd).
**Why:** Greek tariffs change on the 1st of the month; daily polling is wasted load and false precision.

## D3 — Fail closed to the committed seed
**Decision:** any fetch error, non-200, or unrecognised page → `[]` → fall back to the seed and exit success, stamping `asOf`.
**Why:** the tool must always render *something honest*; a parser break must never cache garbage or show nothing (AC3). The cache is `.gitignore`d so a clean checkout is always seed-backed.

## D4 — Source migration discovered mid-build (2026-06-29)
**Finding:** `invoices.rae.gr/oikiako` now 503-redirects to **energycost.gr**, which is (a) behind an **Incapsula WAF** and (b) a **client-side DataTables grid**. Two schema facts changed: prices are **€/kWh** (not €/MWh), and **colour is a published fact** (`color_*` CSS class).
**Implication:** a headless server `fetch` gets the WAF challenge, not data. The spec's "server-rendered HTML, fetched with Bun" assumption is void.
**Decision:** keep the deterministic parse path (pure, fully testable) and treat live **transport** as a separate concern (see D6 / Feature 004). Validated the parser against real captured data instead of a synthetic fixture.

## D5 — Colour is read, not derived; `deriveColour` is a cross-check
**Decision:** take the published `color_*` class as truth; run structural derivation only to *flag* disagreement.
**Why:** the regulator publishes the category authoritatively (Article III — it's a fact). Pure structure can't distinguish a GREEN special with a 12-month term from BLUE (the lone 17/18 cross-check mismatch proves it). Deriving would invent a judgment the source already states.

## D6 — Browser capture for transport (not headless/stealth fetch)
**Decision:** when live data is needed, capture `#billing_table` via an authenticated browser session, human-in-the-loop, monthly; verify byte-fidelity (hash at capture == hash on disk).
**Why:** matches plan.md's "interactive monthly refresh" and keeps the automated path deterministic and off any metered/LLM billing. A headful/stealth scraper is heavier and brittle against WAF changes.
**Rejected:** baking a browser into CI; faking the HTML (would verify the parser against fiction).

## D7 — Price-pending is a first-class state (Article IV at market scale)
**Finding:** in 2026-06, **34 of 81** tariffs show «Η τιμή δεν είναι ακόμα γνωστή» (June price announced in July).
**Decision:** `parseEnergycostMarket` quarantines these as `PendingTariff` — surfaced separately, never ranked.
**Why:** the dominant real-world unknown. Dropping them silently would hide options; pricing them as 0 would crown a fiction. Surfacing-but-not-ranking is the honest treatment. → Constitution IV/V.
