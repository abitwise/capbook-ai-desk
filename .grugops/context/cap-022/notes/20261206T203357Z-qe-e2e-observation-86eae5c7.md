---
id: 20261206T203357Z-qe-e2e-observation-86eae5c7
kind: observation
by: qe-e2e
at: 2026-12-06T20:33:57.390Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - ADR-0017
  - 20261206T115933Z-qe-e2e-claim-7f0096c9
  - 20261206T195942Z-software-engineer-decision-9a346ea7
  - 20261206T195942Z-software-engineer-observation-53cb484c
supersedes: 
seal: sha256:4146828974a743e2dc353ee9dc09784fdb794867c0e3ea9df80de8caf1b6b327
---

QE/E2E, subtask cap-022-qe2. Criterion 26 end to end through the BUILT bin (node dist/cli/index.js, spawned as a child) at c0900a9. Scratch probe, not committed: /tmp/claude-1000/s/303344377090/scratchpad/qe2/probes/qe2-probe.test.ts, run with its own vitest config so the gate run never saw it. 8 cases, 8 passed. Books built with test/helpers/compute-book.ts; synthetic ids and values only.
Verdict on criterion 26: MET on compute, policy validate and policy set alike. The gap in 7f0096c9 is closed.
- One book (head excess false, fund 70.99, cash 29.01, floor 0.29), input t.yaml with excess true. Results: policy validate t.yaml, exit 0, exactly [EXCESS_LABELS_UNAVAILABLE, file t.yaml, field cash.excess_must_be_labelled, the new message]. policy set --dry-run, exit 0, the same single warning, book snapshot byte-identical. policy set --approval, exit 0, the same single warning, one commit, data.file policy/0002-<id16>.yaml. policy validate on the head: the same warning with file = that stored path. compute --json: the same warning with the stored path, and breaches exactly [cash_excess]. The message is one byte string across all five.
- NO_CHANGE: a YAML (not JSON) input equal to a true head gives, on both forms, exactly [EXCESS_LABELS_UNAVAILABLE, NO_CHANGE], with the warning byte for byte. The book is byte-identical afterwards (snapshot: files, HEAD, commit count).
- LOCK_BROKEN (a dead-pid lock on this host): an apply that writes gives [LOCK_BROKEN, EXCESS_LABELS_UNAVAILABLE]. An apply that hits NO_CHANGE gives [LOCK_BROKEN, EXCESS_LABELS_UNAVAILABLE, NO_CHANGE]. An excess-false head move gives [LOCK_BROKEN] only. This closes the engineer's untested item in 53cb484c.
- Head moves: a move back to a stored version with true (0001) warns. Moves to false, an omitted key or `null` give no warning on either form.
- Dry run with --instruments <draft>: the warning is present.
- Text mode (no --json) prints the line `capdesk: EXCESS_LABELS_UNAVAILABLE: cash excess labels arrive in M1; until then any excess cash is reported as a breach (file: t.yaml, field: cash.excess_must_be_labelled)` on the dry run, on the apply, and before the NO_CHANGE line on a no-op apply.
- Refusals carry no excess warning and write nothing (exit 2): APPROVAL_REQUIRED, APPROVAL_NOT_APPLICABLE, PROFILE_DENIED, VALUE_INVALID on the dry run and the apply. On the first three the check never runs; on VALUE_INVALID the check fails before excessWarnings. Criterion 26 covers passing runs only, so this is consistent.
- The compute order on the built bin, on the criterion 21 book with strategy.md edited: OUT_OF_BAND_PENDING, EXCESS_LABELS_UNAVAILABLE, WEIGHTS_UNAVAILABLE; cash_buckets null; breaches []. On the same book, policy set --dry-run gives [OUT_OF_BAND_PENDING, EXCESS_LABELS_UNAVAILABLE] (the CLI read scan comes first, as docs/commands.md:98 says for every read). The apply refuses with OWNER_EDIT plus the OUT_OF_BAND_PENDING warning, as the engineer's item 4 says.
Claims made true:
- docs/commands.md:207 ("on both forms of policy set ... passes with the warning"): true now.
- The new sentence in the policy set bullet (:211): true, as probed above. It states the apply order only; the dry run's scan-first order follows from the general read rule at :98.
- The Codes row (:316, policy validate, policy set, compute): true.
- The src/core/policy/check.ts excessWarnings docstring "(policy validate, policy set, compute; decision 11)": true without an edit. checkPolicyFile's only warning source is excessWarnings (check.ts:284), so plan() passing checked.warnings adds nothing else to policy set.
- test/cli/compute.test.ts titles: "criterion 26: the warning order on compute, and the message on compute and policy validate" describes its two cases. "criterion 26: policy set carries the same message on both forms" describes its two cases. The stale comment is gone.
