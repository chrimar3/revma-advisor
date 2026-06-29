# Specs — revma-advisor (spec-driven)

Implement in order. Every `plan.md` is gated by **`.specify/memory/constitution.md`** (the six articles).

| # | Feature | What it delivers | Run target |
|---|---|---|---|
| **001** | `core-engine` | Deterministic calculator + ranker + narrator + CLI/headless. | `bun run demo` / `advise` |
| **002** | `web-demo` | Single-file client-side showcase; ports the core under a golden self-test. Depends on 001. | open `web/index.html` |
| **003** | `live-data` | ΡΑΑΕΥ parse → fact-tokens; seed fallback; validated against the real energycost.gr market. Depends on 001. | `bun run refresh` |
| **004** | `live-market-ranking` | Rank the real captured market; price-pending parked in «Τιμή αναμένεται» (never ranked). Depends on 001, 003. | `bun run demo` |

Each feature carries the full Spec Kit set: `spec.md` · `plan.md` (Constitution-gated) · `tasks.md` · `data-model.md` · `quickstart.md` · `research.md` (decisions) · `checklists/requirements.md` (quality gate).

**To execute with Spec Kit:** `/constitution` is already authored → for each feature run `/speckit-plan` then `/speckit-tasks` then `/speckit-implement`, in the order above. Feature 001's `quickstart.md` is the acceptance gate for "it runs." Status: 001–003 implemented (53 tests green); 004 is `Ready for plan`.

Agent memory for Claude Code: `CLAUDE.md`. Governing principles: `.specify/memory/constitution.md`.
