---
id: 20261127T215212Z-architect-design-decision-a5d8860c
kind: decision
by: architect-design
at: 2026-11-27T21:52:12.360Z
verified_by: 
confidence: high
refs:
  - ADR-0011
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
  - ADR-0004
  - EPIC-001
  - FEAT-001
  - NFR-04
  - NFR-10
supersedes: 
seal: sha256:df9509aac86c342a6cf2d0da82b8496b50a70223a7ec03bea909b52d92c18724
---

ADR-0011 out-of-band edits and ledger adopt: accepted. Answers System Analyst SA-Q10 and decides the proposed adopt refusal rules. File: memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md. Amends ADR-0004.

- SA-Q10: refuse until adopt or revert, for the whole book. New guarded-writer step 2a runs a doctor scan after the lock. Blocking findings are CHAIN_BROKEN, FILE_MODIFIED, FILE_MISSING, OWNER_EDIT, and FILE_UNTRACKED under a core-managed path. Any of them refuses the write with exit 2 OUT_OF_BAND_PENDING, the findings listed and the book unchanged. This covers `run start`. Non-blocking findings are UNCOMMITTED, INSTALL_DRIFT, and untracked files elsewhere, such as an export dropped in the book root. Exempt commands: init, adapter generate, and ledger adopt (adopt still refuses on CHAIN_BROKEN). Read commands answer, with OUT_OF_BAND_PENDING added as a warning. `doctor` itself is unchanged.
- Adopt rules: adopt is gated (ADR-0012) and all-or-nothing, and each path must carry a pending finding. Adoptable paths:
  - strategy.md (UTF-8);
  - .capdesk/config.yaml (schema-valid);
  - prices/<date>.yaml (schema, instruments known, source manual, additions only; a changed entry gives PRICE_CONFLICT with the hint to use `prices set --correct`);
  - imports/mappings/<source>.yaml (schema, targets exist).
- Every other path gives NOT_ADOPTABLE: content-addressed files, policy.yaml, instruments.yaml, unknowns.yaml, state.yaml, ledger.jsonl, reports/** and runs/**. Adopting a deletion is always refused.
- Crash recovery is revert and re-run, not adopt. Recovering from CHAIN_BROKEN means restoring the ledger from git, then running doctor again. These steps go in the user docs.
- Consequence for BA/PM: a stored status pack can never show a blocking doctor finding, because such a finding refuses the submit. A doctor count in the M0 inbox (SA-Q15) could only show non-blocking findings.
- The cost of a doctor scan per write on a large book is UNKNOWN - verify (M2 daily writes). No latency target is invented.
