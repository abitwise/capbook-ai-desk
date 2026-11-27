---
id: 20261127T215336Z-orchestrator-decision-f3affa8c
kind: decision
by: orchestrator
at: 2026-11-27T21:53:36.455Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - ADR-0006
  - ADR-0007
  - ADR-0010
  - NFR-11
supersedes: 
seal: sha256:9becae189428195dc9ee705f98f2c96c07dd0f09268ee4d3f529403fb4bac2ab
---

Subtask gf-arch3 — Architect/Design: apply the owner's decisions to ADRs and NFRs.

Read first: context `owner-decisions` (note 20261127T215026Z-orchestrator-decision-66aefe35 — 16 owner decisions, binding), then `gf-arch`, `gf-arch2`, `gf-analysis`; ADR-0001…ADR-0015; `memory-bank/plans/nfr/`; `.grugops/factory.config.json` (already updated by the Orchestrator for decision 1 — do not edit it).

Scope — amend or add ADRs (ADR-0016+ if new) and NFR files so they match the owner decisions; one `decision` note per ADR/NFR changed:
- Decision 2: Node floor = Node 24 LTS minimum, latest LTS acceptable. Amend ADR-0001; re-check that the pinned toolchain (TypeScript, typescript-eslint, eslint, vitest, yaml, zod) supports it; state the CI Node matrix. Verify whether Node 26 is LTS today rather than assuming.
- Decision 3 and 4: record platform support (macOS + Linux; Windows via WSL; native Windows later at parity with the coding-agent CLIs) and GitHub Actions as CI host, wherever ADR-0001 or a new ADR fits. Keep code paths Windows-ready where it costs nothing (path handling), no more.
- Decision 5: update the NFR file for owner time (design NFR-11) to the recorded target (at most 3 hours in a normal month across the design 7.3 rhythm excluding quarterly and annual reviews; setup to first status pack in one session) and its index line in `memory-bank/plans/nfr-catalog.md`. Mark the 3-hour figure as the Orchestrator's interpretation pending owner confirmation.
- Decision 8: refused import writes nothing; the refusal lists every unmapped row and the exact command to add the instrument (ADR-0009 `instruments set`). Amend ADR-0006 and ADR-0007 to remove the `unknowns.yaml` write on refusal; NFR-10 unchanged.
- Decision 11: missing price/FX at as-of — last known price used, shown with its date and flagged stale; never-priced instrument excluded from weights with coverage %. Record in the compute/valuation ADR and the `stale` block (ADR-0010).
- Decision 12: trade from chat — owner supplies quantity, price, fees, currency; core computes the cash change; partial sells allowed; one position version per confirmed batch. Record the command contract (ADR-0007 or new).
- Decisions 13 and 14: M0 policy schema — `excess_must_be_labelled` default false in M0 (true from M1); add `stale_price_days` (default 7) and `stale_positions_days` (default 45); the `stale` block gains its judgement column. Amend ADR-0006 / ADR-0010.
- Decision 16: if early agent-evaluation cases in M0 need a structural home (format, runner, location), decide the minimum for M0 (design 18 left the scenario format to the builder; keep it small, M6 may extend it).

Out of scope: tickets, board, epics, FEAT files (BA/PM subtask gf-tickets is running and owns them), AGENTS.md, config.
Refs discipline: only real ADR-, NFR-, FEAT-, EPIC- ids and file paths as refs; never `O-n`, `SA-Qn`, `WF-nn`.
Commit: none — the Orchestrator commits the wave.
