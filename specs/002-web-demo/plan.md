# Feature 002 — Plan

*`plan.md` — the HOW. Gated by the Constitution Check.*

## Technical context
- One static `web/index.html`: inline CSS + vanilla JS, no framework, no build to *use* it.
- Hosting: static (Netlify free — already used — or Cloudflare Pages); deploy via the Netlify MCP connector.
- Data: the tariff snapshot + regulated constants inlined (mirrors `data/*.json`), `asOf` stamped.

## Approach
1. **Port** `calculator` + `ranker` from Feature 001 faithfully to in-page JS — same logic, same convention (`null` πάγιο → lower-bound). Do **not** invent a second algorithm.
2. **Golden self-test** runs on load: assert the known CLI numbers; render a red banner + console error on any drift. This is how Constitution II is enforced across the JS port.
3. **Render**: confident headline + breakdown; sections for confident / lower-bound ("από/≥") / floor / excluded; ΡΑΑΕΥ colour chips as semantic palette; tabular monospace numbers.
4. **Shareable URL** via `history.replaceState` wrapped in try/catch (sandbox/file:// safe); hydrate from `location.search` on load.
5. **GEO/a11y**: methodology as static HTML in the page (not JS-rendered); labels, keyboard focus, contrast, reduced-motion.

## Constitution Check
- **I** ✅ JS port computes deterministically; no LLM.
- **II** ✅ **the** critical article here — the port is guarded by the on-load golden self-test; if it diverges from Feature 001's numbers, the page says so. A change to the core REQUIRES updating this port + self-test in the same change.
- **III/IV/V** ✅ facts only; lower-bound demotion preserved; floors separated; energycost.gr CTA.
- **VI** ✅ vanilla, single file, no framework/backend. **PASS.**

## Risks & mitigations
- **JS port diverges from the core** (the cardinal risk). *Mitigation:* the golden self-test fails loudly; treat the port + self-test as one unit.
- Browser sandbox blocks `history.replaceState`. *Mitigation:* best-effort try/catch — never on the result path.
- A future build step (bundling the TS core into JS) would better preserve single-source-of-truth — *two-way door*, adopt if the port grows.
