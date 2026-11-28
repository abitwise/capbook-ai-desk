---
id: 20261127T215212Z-architect-design-decision-f0a51af6
kind: decision
by: architect-design
at: 2026-11-27T21:52:12.558Z
verified_by: 
confidence: high
refs:
  - ADR-0015
  - memory-bank/50-decisions/ADR-0015-manual-price-correction.md
  - ADR-0006
  - ADR-0007
  - EPIC-001
  - FEAT-004
  - NFR-03
supersedes: 
seal: sha256:79f56407c7a48dfb7e0bfdf0220171a09bb86b4e856417356b73417a3c89ed5d
---

ADR-0015 manual price correction: accepted as structure. Answers the structural part of System Analyst SA-Q29. File: memory-bank/50-decisions/ADR-0015-manual-price-correction.md. Amends ADR-0006 ("corrections decided in M2") and ADR-0007.

- Command: `prices set <instrument|pair> <value> --date <d> --currency <c> --correct --reason <text>` replaces an existing manual entry. The correction history is kept in the date file as `corrections: [{previous, reason}]`, oldest first. NOTHING_TO_CORRECT if no entry exists; NO_CHANGE if the value is equal. Without --correct, a different value is still PRICE_CONFLICT. It is not gated, like prices set.
- The price selection, and so the `prices=` ref, hashes only instrument, close, currency and source, never corrections.
- Old artifacts give a BLOCK_STALE warning that names prices on a later verify, never INPUT_MISSING (ADR-0010). A submit in a run that rendered before the correction is refused as STALE, and the agent re-renders.
- This is the only correction route: hand edit plus adopt of a changed price is refused (ADR-0011).
- Scope is BA/PM's call. If the ticket is outside EPIC-001, M0 has no way at all to correct a committed price. The Architect recommends including it: one flag on a command M0 already builds (sizing UNKNOWN - verify, Tech Lead).
- Rejected: edit plus adopt (no reason recorded, blocks writes), re-dating the price, a separate `prices correct` verb (equivalent to the flag), and gating corrections.
