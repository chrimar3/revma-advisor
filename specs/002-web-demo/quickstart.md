# Feature 002 — Quickstart (run & validate)

*How to open the web demo and confirm the ported core matches the CLI.*

## Prerequisites
- A browser. No build, no server, no key, no Bun required to *view* it.

## Run
```bash
# Any static way of opening the file works — it is fully self-contained:
open web/index.html                 # macOS
# or serve the folder and visit /web/index.html
python3 -m http.server              # then open http://localhost:8000/web/index.html
```

## Validate (proves Constitution II in the browser)
1. **Self-test green.** On load, open the console (or look for the absence of the red banner). Expected: `self-test ok`. A red banner («ο υπολογισμός αποκλίνει από τον ελεγμένο πυρήνα») means the in-page port diverged from `src/core` — fix before shipping.
2. **CLI parity.** Enter `254` kWh / `8` kVA and confirm it reproduces the CLI/demo:
   - Confident #1 = **Solar Energy Οικιακό S1 ~37,39€**.
   - **EUNICE Home Flow X = «από ~36,30€» / ανεπιβεβαίωτο** (lower-bound, demoted — *not* the headline). ← Constitution IV.
   - `+ΜΔ` tariffs in a separate floor section. ← Constitution V.
3. **Filter honesty.** Toggle «no ρήτρα» and confirm it reports how many tariffs it excluded (AC4).
4. **Shareable URL.** Append `?kwh=254&kva=8&ontime=1` and reload — inputs hydrate and the result renders on load (AC5). Corrupt/blocked URL sync must never blank the result.
5. **Offline.** Disconnect the network and reload — it still computes (AC1: no backend, no key).

## Keeping it in sync (the one rule)
After editing `src/core/*`, re-run `bun test` AND re-open the page to confirm the self-test still passes. The web port and the tested core are one source of truth; a green self-test is the contract that they agree.
