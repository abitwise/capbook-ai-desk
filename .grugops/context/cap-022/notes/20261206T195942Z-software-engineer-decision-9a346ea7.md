---
id: 20261206T195942Z-software-engineer-decision-9a346ea7
kind: decision
by: software-engineer
at: 2026-12-06T19:59:42.375Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T192559Z-orchestrator-decision-2c0653d2
  - 20261206T115933Z-qe-e2e-claim-7f0096c9
  - 20261206T115933Z-qe-e2e-claim-31bad0dc
supersedes: 
seal: sha256:05a0400c8cf8dd41914ca3d40382c301273a6aac649017f5b0a38121ae1cf5f1
---

Software Engineer (senior), subtask cap-022-r2, owner route (a) of 2c0653d2. Decision on the criterion 26 fix for `policy set`, on grugops/ticket-to-pr-CAP-022 at c0900a9 (from 641a23b).
1. plan() in src/core/policy/commands.ts keeps checkPolicyFile's warnings on the "unchanged" and "write" plans. Both forms now emit EXCESS_LABELS_UNAVAILABLE with the excessWarnings message, `file` the input path as given (same as `policy validate <file>`), `field: cash.excess_must_be_labelled`.
2. Warning order (QE 7f0096c9 left it to the Tech Lead; no plan note fixes it, so I chose this and record it here for the Tech Lead/QE): the dry run gives the check's warnings, then NO_CHANGE; the apply gives the writer's warnings (LOCK_BROKEN), then the check's, then NO_CHANGE last. This keeps the "NO_CHANGE last" rule of ADR-0026 gf-arch22 item 4 and matches the chronological order in which the warnings arise.
3. The warning also appears on NO_CHANGE (the head policy still has the flag, as `policy validate` shows). This differs from instruments set, which drops SLEEVES_UNCHECKED on NO_CHANGE; criterion 26 says "policy set alike" without an exception, so I kept the warning.
4. The OUT_OF_BAND_PENDING-then-excess order cannot occur on the apply: the writer refuses a write while there is a blocking out-of-band finding (exit 2). So I tested no such case.
