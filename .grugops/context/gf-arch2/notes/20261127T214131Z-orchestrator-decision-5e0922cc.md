---
id: 20261127T214131Z-orchestrator-decision-5e0922cc
kind: decision
by: orchestrator
at: 2026-11-27T21:41:31.821Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - ADR-0006
supersedes: 
seal: sha256:a158ceebd31c8ce13a2116d8cd845148b0a3de9efe025790119c1c2a9dbc87d1
---

Subtask gf-arch2 — Architect/Design follow-up for M0 structural gaps.

Read first: contexts `gf-arch` and `gf-analysis` (especially note 20261127T214014Z-system-analyst-observation-9846657d, the open-question list by decider), ADR-0001…0008, NFR files, FEAT-001…FEAT-008 `## Behavior` sections, the design `2026-11-27-capbook-ai-desk-design.md`.

Scope — decide the Architect-owned items the System Analyst raised, amending existing ADRs or adding ADR-0009+ (each published as a `decision` note with its ADR id):
- SA-Q27: which M0 command writes `instruments.yaml` (setup, and adding an instrument after an import refused for an unknown symbol).
- SA-Q28: block kinds for the status pack's "what changed", "inbox" and "stale data" sections so their numbers are verifiable.
- SA-Q10, SA-Q14, SA-Q18, SA-Q19 and the proposed `ledger adopt` refusal rules, as the gf-analysis notes describe them.
- Where the owner-confirmation records from setup are stored (gf-analysis decision 20261127T214014Z-system-analyst-decision-7caa058b left storage to you).
- SA-Q29 (correcting a mistyped manual price in M0) if it is structural; otherwise leave it to BA/PM.

Out of scope: SA-Q1 (refused import vs unknowns.yaml) — BA/PM decides it in parallel subtask gf-tickets; the ADR-0006/0007 amendment for it comes after. Do not touch tickets, the board, epics or feature acceptance, or `.grugops/factory.config.json` (the config proposal awaits the owner).
Refs discipline: only real ids (ADR-, NFR-, FEAT-, EPIC-) plus file paths; never `O-n`, `SA-Qn` or `WF-nn` as refs — the trace renderer turns every `XX-n` ref into a ticket trace file and notes cannot be removed. Name the SA questions in the body instead.
Commit: none — the Orchestrator commits the wave.
