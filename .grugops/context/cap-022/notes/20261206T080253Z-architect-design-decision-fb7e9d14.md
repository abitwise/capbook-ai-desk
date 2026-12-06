---
id: 20261206T080253Z-architect-design-decision-fb7e9d14
kind: decision
by: architect-design
at: 2026-12-06T08:02:53.146Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - FR-04
  - ADR-0017
  - ADR-0002
  - 20261206T075314Z-system-analyst-observation-9c06eeba
  - 20261206T075354Z-orchestrator-decision-4cec216f
  - 20261206T075311Z-system-analyst-observation-e626cf85
supersedes: 
seal: sha256:b52357cf0efe4c0c49a67cfbc87b018a8e92543f723761daf25a9a655c1184a1
---

Architect/Design, subtask cap-022-arch, 2026-12-06. Rulings on SA-Q70 and SA-Q71 for CAP-022 (note 1 of 3). Normative text: ADR-0017 decision 11 (cap-022-arch) and ADR-0002 rule 5 "Amounts and costs" (cap-022-arch). Read against the SA notes cea16935, e626cf85, 9c06eeba and the code at main 43bc461.

SA-Q70, CASH BUCKETS BELOW THE FLOOR. Ruled: SA option (b), with a shortfall figure. Architect default; BA/PM may change it.
- C = the valued cash total (cash rows only, in the base currency). F = cash.floor x V.
- C >= F: permanent = F, excess = C - F, shortfall = 0.
- C < F: permanent = C, excess = 0, shortfall = F - C.
- The branch is decided on unrounded binary64. permanent + excess = C always. Excess and shortfall are never both above 0.
- Negative C (net overdraft): permanent = C (below 0), shortfall = F - C.
- No floor breach and no warning in M0 (ADR-0002 rule 5 "Cash floor"). The buckets stay weight-based (ADR-0017 d9). The range is safe: |F - C| < 4e19, under 1e21.
- Measured, Node v26.12.1, V 1000, floor 0.05:
  - C 100 gives 50.00 / 50.00 / 0.00 (criterion 8 unchanged);
  - C 40 gives 40.00 / 0.00 / 10.00;
  - C -20 gives -20.00 / 0.00 / 70.00;
  - C 0 gives 0.00 / 0.00 / 50.00.
- Owner preference: UNKNOWN - verify. Not blocking.

SA-Q71, THE UNLABELLED-EXCESS BREACH (explicit excess_must_be_labelled: true only).
- (i) Raised only when excess > 0, judged as in (ii). One breach for the book, not one per cash row. No breach under WEIGHTS_UNAVAILABLE.
- (ii) Judged on the displayed amount: a breach when formatAmount(excess) is not "0.00". It does not go through toBasisPoints. This is owner decision 1A applied to an amount.
  - Measured: floor 0.29, V 100, C 29 gives F 28.999999999999996 and excess 3.552713678800501e-15, displayed "0.00": no breach.
  - C 29.01 gives "0.01": a breach.
- (iii) One code from one function (excessWarnings, src/core/policy/check.ts) for policy validate, policy set and compute.
  - compute emits it whenever the policy version in use has true. That includes runs under WEIGHTS_UNAVAILABLE and runs whose excess displays 0.00.
  - file: the stored policy version path policy/<NNNN>-<id16>.yaml. field: cash.excess_must_be_labelled. No line.
  - New message for all three commands: `cash excess labels arrive in M1; until then any excess cash is reported as a breach`. The old one ("no excess cash is checked") is false next to the breach. BA/PM may reword it, as long as it stays one fixed ASCII text.
  - Warning order: OUT_OF_BAND_PENDING (gate), then EXCESS_LABELS_UNAVAILABLE, then WEIGHTS_UNAVAILABLE.
- Needs-human: the old message is pinned in test/core/policy/check.test.ts (the "EXCESS_LABELS_UNAVAILABLE (ADR-0017)" case, near line 401 at main 43bc461). Changing it is a declared existing-test edit in CAP-022, and the owner signs it off by name before merge (the route of criteria 13 and 21). This does not block design or the start of the build.
  - Fallback if the owner declines: compute passes the new text with the same code, and the policy commands keep the old text.
