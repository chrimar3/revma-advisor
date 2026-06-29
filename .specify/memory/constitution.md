# revma-advisor — Constitution

*The governing principles of this project. Every `spec.md` and `plan.md` is checked against these articles before any task runs (see the Constitution Check gate in each plan). Articles are non-negotiable unless amended via the Governance process below.*

**Version:** 1.0.0 · **Ratified:** 2026-06-24

---

## Article I — Deterministic Core, Thin LLM Edges
Every monetary value, ranking, and eligibility decision MUST come from pure, tested code in `src/core`. An LLM MUST NOT produce a number or order results. The LLM is permitted only at the edges: extracting a profile from a messy bill, and writing prose. *Rationale: correctness is the product; a stochastic component cannot be unit-tested against a real bill.*

## Article II — Single Source of Truth
The calculator and ranker exist once. Any second runtime (e.g. `web/index.html`) MUST be a faithful port of that same logic, pinned by a golden self-test asserting known-good numbers. A change to the core REQUIRES updating every port and keeping the self-test green in the same change. *Rationale: a divergent second copy of the trust anchor is the cardinal failure for a correctness tool.*

## Article III — Facts, Not Scores
The tariff schema stores only **verifiable facts** from ΡΑΑΕΥ / the provider. The tool MUST NOT store or compute a rating, score, or judgment. Facts that serve subjective criteria (green, zone, providerSize) are allowed; tool-assigned quality scores are forbidden. `providerSize` is a raw market fact and MUST NOT be mapped to "reliability". *Rationale: preference direction belongs to the user, not the tool.*

## Article IV — Unknown Is Explicit
`null` means UNKNOWN; `0` means a real zero. They MUST NEVER be conflated. An unknown cost input MUST propagate `isLowerBound` and be presented as "από / ≥", never as a confident figure, and MUST NOT outrank a fully-known option as the guaranteed cheapest. *Rationale: a silent unknown-as-zero produces a confidently wrong recommendation.*

## Article V — Honesty Over Persuasion
`+ΜΔ` floors and lower-bound results MUST be visually separated and demoted, never presented as the headline winner. Every recommendation MUST defer to the official tool (energycost.gr) and state that totals are energy-only. The project takes NO provider commissions. *Rationale: the tool's only asset is trust.*

## Article VI — Simplicity Over Ceremony
The v1 stack is the minimum that works: Bun + TypeScript + JSON store, no DB, no framework, no backend. A new layer (DB, server, framework, queue) MUST NOT be added without a stated scaling trigger (e.g. B2B portfolio / many supply points → DB + backend + auth). Specs and process MUST match the stakes (a showcase, not load-bearing). *Rationale: simplicity is the feature; unjustified structure is debt.*

---

## Governance
- **Supremacy.** This constitution supersedes other conventions. Where a spec, plan, or habit conflicts with an article, the article wins.
- **Constitution Check.** Every `plan.md` MUST include a Constitution Check section confirming the feature complies with each article (or names an explicit, justified exception). A plan that fails the check does not proceed to tasks.
- **Amendments.** Changing an article requires a dated entry below stating what changed and why, plus a version bump (MAJOR for removing/redefining an article, MINOR for adding one, PATCH for clarifications).
- **Amendment log:** v1.0.0 (2026-06-24) — initial ratification from the v1 build.
