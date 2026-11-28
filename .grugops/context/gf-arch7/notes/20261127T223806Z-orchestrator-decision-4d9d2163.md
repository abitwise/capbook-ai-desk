---
id: 20261127T223806Z-orchestrator-decision-4d9d2163
kind: decision
by: orchestrator
at: 2026-11-27T22:38:06.745Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
supersedes: 
seal: sha256:65349b6c5444176db23e8a0fc63d6355abb88127dd18f2aa407485c2019424c4
---

Subtask gf-arch7 — Architect/Design: the three open items from the CAP-005 Tech Lead plan.

Read first: context `cap-005` (plan 20261127T223221Z-tech-lead-decision-8625e084 and the engineer's notes so far — CAP-005 is being implemented now), ADR-0002 (as amended by gf-arch6), ADR-0010, ADR-0017, ADR-0018.
Decide, amending ADR-0002 (one `decision` note, refs CAP-005, ADR-0002 and any other ADR touched):
1. Where the number-format test vectors live: add a vector table to ADR-0002, or name the test file as the source (CAP-005 acceptance criterion 4 cites "the ADR-0002 test vectors").
2. Negative zero: keep "-0.00"/"-0" from toFixed, or normalise to "0.00"/"0".
3. `formatWeight` input: fraction (0.1234) or percentage points (12.34); state where scaling happens, before the compute ticket.
Also state whether CAP-005's in-flight code must follow the gf-arch6 `**` ban in `src/core/model` (except `decimal.ts`).
Out of scope: code, tickets, board, FEAT files. Refs discipline: only real CAP-, ADR-, NFR- ids and file paths. Commit: none.
