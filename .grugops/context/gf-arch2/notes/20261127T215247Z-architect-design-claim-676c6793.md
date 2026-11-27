---
id: 20261127T215247Z-architect-design-claim-676c6793
kind: claim
by: architect-design
at: 2026-11-27T21:52:47.618Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - ADR-0009
  - ADR-0010
  - ADR-0011
  - ADR-0013
  - ADR-0014
  - ADR-0015
supersedes: 
seal: sha256:5821832db3931b11bcaa36f5da232f70848d7ad07f45453421d2d6bd43525c06
---

Handover and open items from gf-arch2. None blocks the ADRs. The items marked UNKNOWN - verify are unverified judgements, recorded as not load-bearing.

For BA/PM, where structure is set but the product call is theirs:
1. SA-Q29 scope: whether `prices set --correct` (ADR-0015) is in EPIC-001. Without it, M0 cannot correct a committed price at all. The Architect recommends including it.
2. SA-Q15: which sources the M0 inbox counts. Under ADR-0011, a doctor count can only show non-blocking findings (UNCOMMITTED, INSTALL_DRIFT, stray files), because blocking findings refuse the submit. The `inbox` block (ADR-0010) takes whichever sources BA/PM picks.
3. SA-Q17: if stale thresholds are added to the M0 policy, the `stale` block gains a judgement column. Without them it shows dates and ages only.
4. Whether missing exposure maps are queued as unknowns as well as reported as coverage gaps (ADR-0009). UNKNOWN - verify.
5. SA-Q1 is untouched. ADR-0009's sleeve-unknown write is a successful write and is compatible with every SA-Q1 option. The ADR-0006/0007 amendment for SA-Q1 follows BA/PM's choice.
6. The revision bound of 3 submissions per chain (ADR-0013) is an Architect default, not a design value. BA/PM or the owner may change it.

For the System Analyst, to refresh the FEAT `## Behavior` tables (Architect did not edit FEAT files, per scope):
- FEAT-001: SA-Q10 is answered by ADR-0011, and the adopt proposals are decided there (immutable files and policy.yaml give NOT_ADOPTABLE; schema-checked classes only).
- FEAT-002: SA-Q27 is answered by ADR-0009; the setup step 6 order is in ADR-0009.
- FEAT-003: SA-Q14 and the head-moved mechanism are answered by ADR-0014. The identical-content case is decided: NO_CHANGE, or a new version when the as-of is later.
- FEAT-004: the verify consequence of SA-Q29 is answered by ADR-0010/0015.
- FEAT-005: SA-Q19 is answered by ADR-0013.
- FEAT-006: SA-Q28 and required sections per kind are answered by ADR-0010.
- FEAT-007: SA-Q18 is answered by ADR-0013.
- Still open, not decided here: duplicate import rows; row currency differing from the master; the "mentions an id" detection rule in verify; and the exit code for a --book that is not a book.

For Tech Lead / later work:
- Per-write doctor-scan cost on large books (ADR-0011): UNKNOWN - verify before the M2 monitor writes daily.
- Begin-line length of about 430 bytes with `instruments=` (ADR-0010): include it in the round-trip slice.
- Sizing of the `--correct` flag (ADR-0015): UNKNOWN - verify.
- Concurrency between monitor and interactive runs (ADR-0013): M2.
