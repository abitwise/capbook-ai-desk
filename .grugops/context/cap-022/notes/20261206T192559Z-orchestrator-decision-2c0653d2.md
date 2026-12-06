---
id: 20261206T192559Z-orchestrator-decision-2c0653d2
kind: decision
by: orchestrator
at: 2026-12-06T19:25:59.228Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T115933Z-qe-e2e-claim-31bad0dc
  - 20261206T115933Z-qe-e2e-claim-7f0096c9
supersedes: 
seal: sha256:b2a9a417fb925b66ef6752781b7f5a0942ae1a107612f5d631552944053d094a
---

Owner Olger replied "1. CAP-022 - a - fix ; 2. CAP-017 - accept risks ; 3. no ; 4. fix G-1". This note records item 1.

CAP-022 criterion 26 takes route (a): it is fixed in this ticket. QE verdict 31bad0dc and gap 7f0096c9 found that `plan()` in src/core/policy/commands.ts drops checkPolicyFile's warnings.

The fix round goes to grugops-software-engineer-senior (task cap-022-r2) on grugops/ticket-to-pr-CAP-022 from 641a23b. It covers:
- `policy set` emits EXCESS_LABELS_UNAVAILABLE, with the new message, on both the dry run and the apply;
- new CLI cases check the exact message on both forms;
- docs/commands.md, the excessWarnings docstring in src/core/policy/check.ts and the "all three commands" test title in test/cli/compute.test.ts are made true.

Criterion 26 stands as written. Any existing-test edit beyond the signed lists, or any removed or relaxed assertion, still needs the owner by name.

CAP-022 moves In Review -> In Development. QE re-runs on the new candidate afterwards.
