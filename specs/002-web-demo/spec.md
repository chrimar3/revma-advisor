# Feature 002 — Client-side web demo

*Spec Kit `spec.md` — WHAT/WHY. The public, key-free showcase surface. Depends on Feature 001.*
**Status:** Ready for plan

## Why
The showcase needs a shareable, no-install surface: open a link, type your kWh, see an honest recommendation. It must run with **zero API key and zero backend** so anyone can use it and a skeptic can verify the math by reading the source.

## User-visible outcome
A single web page (mobile-first, Greek): manual inputs → one confident recommendation + full ranking with clean / lower-bound / floor **separated**, an expandable "show calculation", `asOf` + staleness, a prominent energycost.gr CTA, and a "nothing leaves your browser" line. Results are shareable via the URL.

## Scope (in)
1. Single self-contained `web/index.html` — no build, no framework, no backend, no key.
2. The deterministic core ported to in-page JS, with an **on-load self-test** asserting known-good numbers (golden cross-boundary check).
3. Inputs: kWh (average), kVA (default 8), on-time toggle, no-ρήτρα toggle.
4. Output: confident headline + lower-bound section ("από/≥") + floor section + excluded section; show-calculation; savings vs current.
5. Shareable URL (`?kwh=&kva=&ontime=&norhtra=`) that hydrates on load.
6. Static **methodology** section in HTML (crawlable for GEO); accessibility (keyboard/labels/contrast).

## Out of scope
- PDF upload / LLM extraction (manual entry only) · backend · analytics · night-zone tariffs.

## Acceptance criteria
- **AC1** Page computes a full result with **no key, no backend, offline**.
- **AC2** On load, the self-test asserts the CLI numbers (e.g. 228→48,96€; 254 EUNICE 36,30 / Solar S1 37,39 / current 52,85); on mismatch it shows a red banner. *(Constitution II)*
- **AC3** Clean prices, `+ΜΔ` floors, and lower-bounds are visually separated; the confident headline is never a floor/lower-bound. *(Constitution IV/V)*
- **AC4** The "no ρήτρα" filter visibly reports how many tariffs it excluded.
- **AC5** URL params hydrate inputs and render on load; URL-sync failures (sandbox/file://) never break the result.

## Success
A link a skeptic can open, verify, and share — proving the deterministic thesis with zero cost.
