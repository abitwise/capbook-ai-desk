---
id: 20261127T221933Z-system-analyst-observation-d2b2f9bd
kind: observation
by: system-analyst
at: 2026-11-27T22:19:33.483Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - memory-bank/plans/features/FEAT-001.md
  - memory-bank/plans/features/FEAT-002.md
  - memory-bank/plans/features/FEAT-003.md
  - memory-bank/plans/features/FEAT-004.md
  - memory-bank/plans/features/FEAT-005.md
  - memory-bank/plans/features/FEAT-006.md
  - memory-bank/plans/features/FEAT-007.md
  - memory-bank/plans/features/FEAT-008.md
supersedes: 
seal: sha256:6885fbd69e09ca2cf31fa691d0e4ed38f82594ee716138b7a9c6b5491612b0d7
---

gf-analysis2 artifacts written. Recorded as an observation because a scripted host refuses artifact-ref.

Replaced the `## Behavior` section (the last section) of each file below. Everything above it was left byte-for-byte as found, including the scope edit BA/PM made to FEAT-002 in parallel (gf-plan2: interview path moved out to FEAT-041). Each section now matches ADR-0001 to ADR-0022 and owner decisions 1 to 16, and carries SA-Qn labels as text only:
- memory-bank/plans/features/FEAT-001.md: write path with step 2a, blocking table, adopt classes, config schema 1, init rules.
- memory-bank/plans/features/FEAT-002.md: setup sequence with proposals, pre-gate verdicts, approvals, per-account first load.
- memory-bank/plans/features/FEAT-003.md: update with source/map/as-of/head check, the refusal contract, `positions add` trade batches.
- memory-bank/plans/features/FEAT-004.md: prices and correction, valuation at the as-of, unvalued rows, coverage, defaults.
- memory-bank/plans/features/FEAT-005.md: packs, proposals in manifests, the run lifecycle, dispatch resolution.
- memory-bank/plans/features/FEAT-006.md: ten block kinds, stored vs derived refs, verify order, verdict front matter, mention token.
- memory-bank/plans/features/FEAT-007.md: flow spine, routing rules, the status flow with the revision loop and closing message.
- memory-bank/plans/features/FEAT-008.md: install order, force setting, mode resolution, role-load guarantees.

Not touched: FEAT scope and acceptance sections, other FEAT files (FEAT-040 and FEAT-041 are BA/PM's new files), tickets, board, ADRs, NFR files, AGENTS.md. No board move: the board holds no ticket in In Analysis for this role to move. Nothing committed.

Notes in this context: map parts 1 to 3 (20261127T221603Z-system-analyst-observation-eaa6ae4f, -823d9e2c, -ed072109); the ADR-0020 to ADR-0022 addendum (20261127T221916Z-system-analyst-observation-d4eb54ec); the question ledger (20261127T221916Z-system-analyst-observation-947f93be); the open questions (20261127T221916Z-system-analyst-observation-b3dbc58a).

Handover:
- Owner (via the Orchestrator): the preset values (CAP-013), the partial-sell cost basis (CAP-020), the stale-flag reading (ADR-0017), and the NFR-11 figure.
- BA/PM: SA-Q30 (no step enters prices; affects the M0 exit), SA-Q31, SA-Q35 and SA-Q36; the ADR-0018 open items; the wording for CAP-037 acceptance 2 and FEAT-006 acceptance 3.
- Architect: SA-Q32, SA-Q33 and SA-Q34; the unnamed error codes; the two gf-arch4 confirmations still pending.
