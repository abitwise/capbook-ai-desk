---
id: 20261127T224416Z-orchestrator-decision-1ca3a5ae
kind: decision
by: orchestrator
at: 2026-11-27T22:44:16.640Z
verified_by: 
confidence: high
refs:
  - NFR-11
  - ADR-0017
  - ADR-0018
  - CAP-001
  - CAP-002
  - CAP-003
  - CAP-013
  - CAP-020
  - CAP-022
  - CAP-037
supersedes: 
seal: sha256:fb23cba60f2288243efcc53e67181c0a9b78803b8b19021f35d68ae233adf2b8
---

Owner decisions, second set — Olger Oeselg, in chat, 2026-11-27, answering "1A 2A 3A 4 yes 5A 6C 7A" to options the Orchestrator presented. Recorded by the Orchestrator.

1. Board move after a sandboxed engineer (A): the Orchestrator moves a ticket In Development → In Review once it has verified the engineer's commit on the ticket branch and the queue close. Applied now to CAP-001; applies to later tickets (CAP-005 after its rework).
2. Preset values (A): the Architect proposes a synthetic passive-core preset (sleeves, targets, drift band, cash floor, limits); the owner approves or adjusts it in one pass. Unblocks CAP-013 / CAP-014 / CAP-037 / CAP-043 / CAP-049 once approved.
3. Cost basis after a partial sell (A): average cost; the core computes the remaining cost basis proportionally. Unblocks CAP-020 (ADR-0018 to record it).
4. Owner time (yes): NFR-11 target confirmed as at most 3 hours in a normal month across the design 7.3 rhythm, excluding quarterly and annual reviews; setup to first status pack in one session. The "Orchestrator interpretation" marker can be removed.
5. Stale prices (A): a price's date and age are always shown; it is flagged stale only past `stale_price_days` (ADR-0017 reading confirmed). Unblocks CAP-022 / CAP-046 criterion 3.
6. Harness spikes CAP-002 / CAP-003 (C): hold for now; do not pull them into development. Development continues on tickets that do not need a live harness.
7. Multi-account setup (A): keep one dry run, Compliance check, owner gate and apply per account, in sequence (as ADRs and CAP-037 already state).
