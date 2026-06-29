# Feature 001 — Quickstart (run & validate)

*How to run the project and confirm the build is correct.*

## Prerequisites
- Bun (`curl -fsSL https://bun.sh/install | bash`).

## Run
```bash
bun install
bun test                              # expect: all green (calculator validated vs a real bill)
bun run demo                          # headless deterministic report, zero keys
bun run advise -- --kwh 254 --kva 8   # interactive advice
```

## Expected (validates the constitution in practice)
- `bun test` → all pass, including the unknown-vs-zero cases.
- `bun run demo` at 254 kWh / 8 kVA:
  - **Confident #1 = Solar Energy Οικιακό S1 ~37,39€** (known, zero πάγιο).
  - **EUNICE Home Flow X shown as "από ~36,30€" / ανεπιβεβαίωτο** (unknown πάγιο → lower-bound, demoted — *not* the headline). ← Constitution IV in action.
  - `+ΜΔ` tariffs listed separately as floors. ← Constitution V.
  - Report ends deferring to **energycost.gr**; totals are energy-only.

If the confident #1 is the unknown-πάγιο tariff, the lower-bound demotion is broken — fix before shipping.

## Optional (LLM edge)
Set an API key to enable Claude narration/extraction; without one it stays fully deterministic. The LLM never produces a number.
