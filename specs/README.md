# Specs — revma-advisor (spec-driven)

Implement in order. Every `plan.md` is gated by **`.specify/memory/constitution.md`** (the six articles).

| # | Feature | What it delivers | Run target |
|---|---|---|---|
| **001** | `core-engine` | Deterministic calculator + ranker + narrator + CLI/headless. Includes `data-model.md` (the schema contract) and `quickstart.md` (run & validate). | `bun run demo` / `advise` |
| **002** | `web-demo` | Single-file client-side showcase; ports the core under a golden self-test. Depends on 001. | open `web/index.html` |
| **003** | `live-data` | Monthly ΡΑΑΕΥ fetch+parse → fact-tokens; seed fallback. Depends on 001. | `bun run refresh` |

**To execute with Spec Kit:** `/constitution` is already authored → for each feature run `/plan` then `/tasks` then `/implement`, in the order above. Feature 001's `quickstart.md` is the acceptance gate for "it runs."

Agent memory for Claude Code: `CLAUDE.md`. Governing principles: `.specify/memory/constitution.md`.
