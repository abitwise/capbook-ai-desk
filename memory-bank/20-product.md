# Product
_Updated: 2026-11-27 by BA/PM_

<!--
  FORMAT — read before you fill this in. (clear voice; this is a technical file, not a role prompt.)

  Product context: who the users are, what value the product delivers, and what is in and out
  of scope. Ships EMPTY — fill per-project during bootstrap. Keep it short.
-->

Source: `2026-11-27-capbook-ai-desk-design.md` (owner-approved). Epics: `memory-bank/plans/epics/`.

## Users

- **Primary: the owner.** One self-directed investor who runs one portfolio against one written strategy and already uses a coding-agent CLI (Claude Code, Codex CLI, Antigravity CLI, OpenCode or Pi). They place every trade themselves at their broker.
- **Secondary: outside contributors** (importers, presets, adapters) from the public release onward.
- Assumption, from design sections 1-5 (the design does not state the pain directly): keeping a self-directed portfolio on strategy costs recurring manual work (updates, drift, contributions, monitoring, research). Generic AI chat gives numbers that cannot be traced or reproduced and forgets past decisions. A web app brings hosting work. Owner to confirm.

## Value

- The owner's attention goes to decisions: under 30 minutes in a normal month (G6, NFR-11).
- Every weight, drift figure, trade amount and verdict comes from a deterministic core and names its rule and inputs (G4, invariants 3, 4 and 7).
- Proposals already pass every constraint before the owner sees them (G2).
- Monitoring stays silent when nothing changed (G3).
- The desk's memory compounds: dossiers, decisions with outcomes, lessons, an idea pipeline (G5, G7).
- The same kit works on five harnesses (G8).

## In scope

- **MVP (cheapest slice that proves the value): EPIC-001 + EPIC-002 (M0, M1).** Setup → positions → verified status pack on Claude Code and Antigravity CLI, then a contribution proposed, approved, executed and reconciled, shown in a monthly review.
- **First public release: EPIC-001 to EPIC-008 (M0-M7).** This includes valuation and exploration (owner decisions 4 and 11), monitoring, the learning loop, five-harness portability and the release work.
- Requirements FR-01 to FR-25 and NFR-01 to NFR-11 (design section 14). Each one maps to a feature.

## Out of scope

- Broker or trading-platform integration and any order placement (invariant 1).
- Real-time or intraday data; multiple portfolios, households or multi-user access.
- Web or desktop UI; a hosted service.
- Tax reporting, performance attribution beyond simple returns, backtesting.
- Macro forecasting, regime calls and price predictions; the Daedra prediction network.
- A market-data product or fundamentals database; regulated investment advice.
