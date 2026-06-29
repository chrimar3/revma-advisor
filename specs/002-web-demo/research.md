# Feature 002 — Research & decisions

*Spec Kit `research.md` — choices behind the public, key-free web showcase.*

## D1 — Single self-contained `index.html`, no framework/build/backend
**Decision:** one static HTML file with vanilla JS; no React/bundler/server.
**Why:** the showcase must open from a link with zero install and let a skeptic read the source to verify the maths. A build step or backend adds cost, attack surface, and opacity for no user benefit at this scale. → Constitution VI.
**Rejected:** SPA framework (overkill, hides the logic), server-rendered (needs hosting/secrets).

## D2 — Port the core to in-page JS, pinned by a golden self-test (NOT a shared bundle)
**Decision:** re-implement the calculator/ranker in browser JS and assert known-good numbers on load; do not import the TS core.
**Why:** shipping the TS core to the browser would need a build (violates D1). The risk of a hand-port is divergence — so a frozen self-test makes divergence *fail loudly* (red banner) instead of silently. → Constitution II.
**Cost accepted:** two copies of the logic; mitigated by the rule "edit core → update port → keep self-test green in the same change."

## D3 — Golden numbers come from the real-bill test, not fresh constants
**Decision:** the self-test asserts the same values `calculator.test.ts` asserts (228→48,96€; 254 EUNICE 36,30 / Solar S1 37,39 / current 52,85).
**Why:** reusing the trust anchor means the web check and the CLI check can't drift apart by construction.

## D4 — URL-as-state for sharing; scalars only
**Decision:** `?kwh=&kva=&ontime=&norhtra=` hydrate inputs and rewrite on change.
**Why:** shareability without a backend. **Privacy:** only non-personal scalars go in the URL — never bill text or identifiers.
**Robustness:** URL sync is wrapped so a sandbox/`file://` failure never blocks rendering (AC5).

## D5 — Manual entry only (no PDF/LLM in the browser)
**Decision:** the web surface takes typed kWh/kVA; bill-reading/LLM stays in the CLI.
**Why:** keeps the page key-free, offline, and private (nothing leaves the browser), and keeps the LLM off the public, un-metered surface.

## D6 — Static methodology section in HTML
**Decision:** ship the methodology as crawlable HTML, not a JS-rendered modal.
**Why:** GEO/SEO discoverability and skeptic-readability — the honesty argument should be in the page source, not behind a click.
