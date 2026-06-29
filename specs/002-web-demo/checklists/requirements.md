# Quality Checklist: Web demo (Feature 002)

**Purpose**: Gate the public, key-free surface — port parity and honesty parity with the CLI.
**Created**: 2026-06-29
**Feature**: [spec.md](../spec.md) · [data-model.md](../data-model.md) · [research.md](../research.md)

## Port parity (Constitution II)
- [x] CHK001 In-page self-test asserts the CLI golden numbers and passes on load
- [x] CHK002 Self-test mismatch shows a red banner and suppresses results
- [x] CHK003 Money formatting matches `format.ts` exactly
- [ ] CHK004 Re-verified after the latest `src/core` change (run each time core changes)

## Zero-dependency surface
- [x] CHK005 Computes with no key, no backend, offline (AC1)
- [x] CHK006 Single self-contained `web/index.html` — no build, no framework
- [x] CHK007 Nothing leaves the browser (no network/analytics)

## Honesty parity
- [x] CHK008 Clean / lower-bound («από/≥») / `+ΜΔ` floor / excluded sections visually separated (AC3)
- [x] CHK009 Confident headline is never a floor or lower-bound
- [x] CHK010 «No ρήτρα» filter reports how many tariffs it excluded (AC4)
- [x] CHK011 Prominent energycost.gr CTA + energy-only disclaimer present

## Shareable state
- [x] CHK012 `?kwh=&kva=&ontime=&norhtra=` hydrate inputs and render on load (AC5)
- [x] CHK013 URL-sync failure (sandbox/`file://`) never blanks the result
- [x] CHK014 Only non-personal scalars are placed in the URL (privacy)

## Notes
- CHK004 is the standing gate: any edit to `src/core` requires re-opening the page and confirming the self-test before shipping.
