---
id: 20261206T203915Z-architect-design-decision-7e07b8a2
kind: decision
by: architect-design
at: 2026-12-06T20:39:15.681Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - ADR-0026
  - ADR-0011
  - ADR-0009
  - ADR-0004
  - NFR-01
  - NFR-10
  - 20261206T203417Z-qe-e2e-decision-3579a368
  - 20261206T195942Z-software-engineer-decision-9a346ea7
  - 20261206T203357Z-qe-e2e-observation-86eae5c7
  - 20261206T203357Z-qe-e2e-observation-0d597c89
supersedes: 
seal: sha256:b479165c254fb999f425f0b5794eecf6bbe562d31421c10f4e29b852ba282ae7
---

Architect/Design, subtask cap-022-arch2, 2026-12-06. Ruling on the policy set warning order, the criteria gap in QE ruling 20261206T203417Z-qe-e2e-decision-3579a368 on CAP-022 candidate c0900a9 (engineer decision 9a346ea7 items 2 and 3). Recorded in ADR-0026 gf-arch22 item 4, new sub-bullet "Warnings beside NO_CHANGE", marked "(cap-022-arch2)", with one entry each in Status, Alternatives, Consequences and Rollback. No new code.

RULING: CONFIRMED as built at c0900a9. No amendment and no code change.

The general rule (now in ADR-0026 item 4):
- warnings[] lists warnings in the order of the steps that raise them, and NO_CHANGE is always last, because it is decided last in group 5.
- The apply: the lock's warnings (LOCK_BROKEN, ADR-0004 step 2), then the command's own group 5 warnings, then NO_CHANGE. A passing apply never holds OUT_OF_BAND_PENDING, because step 2a refuses the write (ADR-0011).
- The dry run takes no lock. It gives the read scan's OUT_OF_BAND_PENDING first (ADR-0011 gf-arch52: "The scan warnings come before the read's own warnings"), then the command's own warnings, then NO_CHANGE.

What this means for policy set (each entry only when it applies):
- apply: LOCK_BROKEN, EXCESS_LABELS_UNAVAILABLE, NO_CHANGE.
- dry run: OUT_OF_BAND_PENDING (one per finding), EXCESS_LABELS_UNAVAILABLE, NO_CHANGE.

Basis, all checked at c0900a9 in my own detached worktree:
- src/core/book/writer.ts applyChangesOrUnchanged returns [...lock warnings, NO_CHANGE] on unchanged, and the lock warnings alone on a write.
- setPolicy removes the writer's NO_CHANGE, appends plan warnings, then NO_CHANGE. The result equals the rule above.
- instruments set (src/core/instruments/set.ts) already builds [...result.warnings, ...last.warnings], so the writer's warnings come first, then the plan's.
- ADR-0011 gf-arch52 already puts LOCK_BROKEN first on a refused write, and the scan warnings before a read's own warnings.

Keeping EXCESS_LABELS_UNAVAILABLE on a NO_CHANGE policy set: CONFIRMED. The new rule decides by what the warning describes.
- A warning about the content in force stays, because a no-op leaves that content in force. The head policy still has excess_must_be_labelled true, and policy validate and compute warn on it. Criterion 26 says "alike".
- A warning about the write goes, because nothing is written. SLEEVES_UNCHECKED on instruments set is this kind (docs/commands.md: "Without a policy head, a written result warns SLEEVES_UNCHECKED").
- A later ticket that adds a warning to a command with NO_CHANGE states which kind it is.

Rejected (ADR-0026 Alternatives, cap-022-arch2):
- own warnings before LOCK_BROKEN, which is out of step order and against ADR-0011 and instruments set;
- dropping the excess warning on NO_CHANGE, because policy set would then be the one command that hides it.

Pinning: no criterion change is needed. BA/PM need not fold a line into criterion 26: the ADR and docs/commands.md:211 hold the contract, and QE's built-bin probe (86eae5c7) checked every position. Mutation M3 survives the suite (0d597c89), so one CLI case with a dead-pid lock is advised, in the pattern of writer-unchanged.test.ts. It is not a condition of c0900a9. The Tech Lead can take it into any later round on this branch.

NFR impact: none. NFR-01 holds: the order is a fixed function of the steps. NFR-10 does not change: warnings only, and nothing is stored. The owners do not change.
