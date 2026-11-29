---
id: 20261128T213123Z-ba-pm-decision-8dd3bbec
kind: decision
by: ba-pm
at: 2026-11-28T21:31:23.116Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - CAP-056
  - CAP-054
  - CAP-010
  - CAP-008
  - CAP-015
  - CAP-009
  - CAP-011
  - CAP-021
  - CAP-013
  - CAP-014
  - EPIC-001
supersedes: 
seal: sha256:2de91b68df81c991de2874cee86425b0e3c5a679fb09e0895eafd552b1e91304
---

Backlog refinement (Workflow 07), gf-refine1, 2026-11-28. BA/PM owns the Backlog <-> Ready moves. Ready stays at 8/8. CAP-007 and CAP-012 are not touched (a Tech Lead is planning them).

Ordering rule: (1) tickets whose dependencies have all merged and that gate other work go first; (2) then the tickets that wait on CAP-007 and CAP-012, ranked by how many tickets they unblock. Dependencies are read from each ticket's Dependencies section. Lines that say "not a merge-order dependency" or "blocks X" are not counted.

Promoted Backlog -> Ready (each already met the Definition of Ready, gf-plan8, gf-plan9 and gf-plan10; I re-checked them, and the only change is that their dependencies have now merged):
- CAP-055 (L, P1). Depends on CAP-005 and CAP-006, both merged in main 7b2a5d2, so it is unblocked now. It must merge before CAP-011, CAP-017 and M0 exit (ADR-0002, gf-arch15 and gf-arch18). CAP-018, CAP-020, CAP-024 to CAP-030, CAP-033, CAP-045 and CAP-046 also cite it. It is the longest of the three, so it starts first. Its open UNKNOWN - verify test notes (CAP-006 test hooks, CAP-005 goldens) can now be checked against main. They are verification items, not blockers.
- CAP-056 (S, P1). Depends on CAP-001, merged. Security/NFR wants it before CAP-007 brings real code into src/core (gf-arch15). It is not a hard dependency of CAP-007; the Orchestrator decides the pull order. CAP-007 is being planned now, so CAP-056 is time-critical and should be pulled together with CAP-055 (In Analysis has 2 slots).
- CAP-054 (XS, P1). Depends on CAP-001, merged; independent of CAP-004 and CAP-053. It closes the interim half of Security item A6 (npm EPRIVATE refusal) while O-7 is open. It unblocks no ticket, but it can be done now and is tiny. The ticket it displaces (CAP-021) cannot merge for at least three merges. Its Dependencies text still says CAP-001 is Blocked, which is out of date; this is flagged in its Board notes and not rewritten.

Returned Ready -> Backlog (Definition of Ready still holds for each; they are the lowest near-term value because they sit deepest in the chain):
- CAP-014 (S). Waits on CAP-010, CAP-011 and CAP-013, the deepest dependency chain of any Ready ticket. It unblocks CAP-022, CAP-037 and CAP-049, all far off.
- CAP-013 (S). Waits on CAP-010. It unblocks only CAP-014 and CAP-037.
- CAP-021 (S). Waits on CAP-007 and CAP-010. Its main dependent, CAP-022, also needs CAP-014, so CAP-021 is not on the near path.
These three go at the top of the Backlog in this return order: CAP-021, CAP-013, CAP-014. They should return to Ready as CAP-055, CAP-056 and CAP-054 leave it.

New Ready pull order:
1. CAP-055: unblocked now; gates CAP-011, CAP-017 and M0 exit.
2. CAP-056: unblocked now; Security wants it before CAP-007's development.
3. CAP-054: unblocked now; XS security guard (A6).
4. CAP-010: waits on CAP-007 and CAP-012; unblocks the most (CAP-011, 013, 014, 017, 021, 022, 024, 046, 050, 051).
5. CAP-008: waits on CAP-007 only; unblocks CAP-009 and CAP-041, and through CAP-009 the run and pack chain.
6. CAP-015: waits on CAP-007 only; unblocks CAP-017, CAP-020, CAP-022 and CAP-024.
7. CAP-009: waits on CAP-008 and CAP-012; unblocks CAP-024, 025, 026, 042, 043, 050 and 051.
8. CAP-011: waits on CAP-010, CAP-012 and CAP-055; unblocks CAP-014, 017, 037, 038, 049 and 050.

Sizes and priorities are unchanged; all of these are P1. No XL ticket and no split. Nothing still blocked by a missing input.
