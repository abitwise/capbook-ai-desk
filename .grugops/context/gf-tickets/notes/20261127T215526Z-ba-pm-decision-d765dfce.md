---
id: 20261127T215526Z-ba-pm-decision-d765dfce
kind: decision
by: ba-pm
at: 2026-11-27T21:55:26.631Z
verified_by: 
confidence: medium
refs:
  - CAP-025
  - EPIC-001
  - FEAT-005
  - ADR-0006
  - NFR-03
  - req:FR-05
supersedes: 
seal: sha256:15a516aa4451e8bcba6dad7403e2dc9666f4fa15136e6a2de623c36994b08bc3
---

Ticket CAP-025 "Open-run recovery and run start while a run is open" written to memory-bank/plans/tickets/CAP-025.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: S. Priority: P2. Epic: EPIC-001. Feature: FEAT-005.

Value: An agent can crash mid-run, and a second workflow can start while one is open. Without a rule, manifests become ambiguous. Value: predictable run state.

Scope: 1 items; out of scope: Unattended run supervision (M2).

Acceptance: 1 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-03: 100% of stored artifacts carry `run` and `context_pack`; every manifest names each role's pack id; every core write has exactly 1 ledger entry.

Dependencies: CAP-024. Architect decision SA-Q19, in gf-arch2.

Readiness: Not Ready. Blocker: SA-Q19 (Architect, gf-arch2). Off the M0 exit path.
