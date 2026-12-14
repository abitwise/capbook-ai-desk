---
id: 20261214T225112Z-software-engineer-observation-f9ecafab
kind: observation
by: software-engineer
at: 2026-12-14T22:51:12.344Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-dev
  - 130b89cd
  - ADR-0034
  - ADR-0033
  - ADR-0003
  - ADR-0002
  - NFR-15
  - 20261214T091654Z-tech-lead-decision-effb19b4
  - 20261214T222210Z-orchestrator-decision-b0e8c612
supersedes: 
seal: sha256:059297c021fd196c27e34d3d56f2995ce36f49778e0d71d368c8f0b9ba8a05ef
---

# Software engineer (cap030-dev): branch, files and tests for CAP-030 (artifact pointer recorded as an observation: a scripted host refuses artifact-ref without a gate run, workflow 16)

CAP-030 built on branch grugops/ticket-to-pr-CAP-030, worktree /tmp/capdesk-cap030, cut from local main 917dc430 (CAP-023 merged at 39210dba is in it). Head 130b89cd, 3 commits: 351d0ce5 feat, 8c67ae9d E-1, 130b89cd E-2. Not pushed, not merged.

Base check (TL plan "Base and CAP-023"): `git diff --stat baa7e488 917dc430` over the planned paths shows only src/cli/commands.ts (S24-1 --harness check in runStartCommand) and src/core/instruments/master.ts (CAP-128 repeated-id refusal in readMaster). Neither touches a planned hunk; E-1 and E-2 lines did not move.

Source (7 files):
- src/core/model/escape.ts: mdInline, mdFence (T1; CAP-026 had not merged them). mdFence has no CAP-030 caller (CAP-026's).
- src/core/model/canonical.ts: numberText (ADR-0034 1a/1b option A), canonicalJson unchanged.
- src/core/instruments/master.ts: readHeldInstruments(root, held, refIds?) also returns instrumentsRef from the same readMaster parse; without refIds the result is unchanged.
- src/core/compute/command.ts: computeRead(root, asOf, withInstrumentsRef); compute() = computeRead(..., false) mapped to succeed/fail. refIds = held plus every policy.sleeves[].vehicles[].instrument.
- src/core/render/blocks.ts (new, pure): BLOCK_KINDS, bodyOf, unknownsBody, blockOf, kindWarnings.
- src/core/render/command.ts (new): render(root, asOf, kind), data {kind, refs, body, block}.
- src/cli/commands.ts: renderCommands (7 specs, "render <kind>"), spread after computeCommand.
Docs: docs/commands.md render section and the Codes "Commands" cells of EXCESS_LABELS_UNAVAILABLE, WEIGHTS_UNAVAILABLE, FILE_MISSING, FILE_MODIFIED. Config: vitest.config.ts HEAVY_TEST_FILES += test/cli/render-heap.test.ts (sorted).

Tests: 8 new test files, 1 helper, 7 goldens.
- test/core/model/md-escape.test.ts 7 (c8), test/core/model/number-text.test.ts 12 (ADR-0034 vector table), test/core/render/instruments-ref.test.ts 5 (c14 library), test/core/render/blocks.test.ts 47 (c2, c4, c5, c9, c11, c12, c18, c19 unit), test/cli/render.test.ts 18 (c4-7, c10-12, c14 example, c17, c18, usage), test/cli/render-faults.test.ts 7 (c13, c19, c14 unknowns), test/cli/render-golden.test.ts 22 (c1, c3, c16, c9 CLI), test/cli/render-heap.test.ts 3 (c15, heavy, NOT RUN: lock-blocked).
- test/helpers/render-body.ts (criterion 9 checker). test/fixtures/render/{weights,drift,cash-buckets,caps,concentration,coverage,unknowns}.golden.md, hand-checked against test/fixtures/compute/example.golden.txt (every figure and the policy, positions and prices ids).
- Green on the branch: 118/118 light tests in the 7 light files, single-file runs under taskset -c 0 --maxWorkers=1.
- Red at base (throwaway worktree at 917dc430, the new files copied in, single-file): md-escape 7/7 failed; number-text 12/12 failed; instruments-ref 3 failed, 2 passed (guards on unchanged behaviour: no ref without refIds, damaged master equals readInstruments); blocks: module missing, file failed; render 15 failed, 3 passed (the COMMAND_UNKNOWN usage cases, true at base by design); render-faults 7/7 failed; render-golden: import of BLOCK_KINDS fails, file failed.

E-lines (owner signs "CAP-030 E-1..E-2" before merge; line numbers unchanged from the plan):
- E-1 test/cli/book.test.ts: after :189 (`["compute", true, false],`) 7 rows added at new :190-:196, `["render weights", true, false],` ... `["render unknowns", true, false],` in BLOCK_KINDS order. Commit 8c67ae9d.
- E-2 test/cli/out-of-band-read.test.ts: :207 `}, 15_000);` -> `}, 25_000);`; :216 `}, 10_000);` -> `}, 20_000);`. Commit 130b89cd. CAP-112 sum: hosted maxima at 5 commands 4510 ms and 3636 ms (TL note) scale to about 10.5 s and 9.5 s at 13; twice, rounded up to 5000: 25000 and 20000. Alone here (13 reads, Linux, taskset): 1443/1472 ms and 832/775 ms; alone term 4 x 1.47 s = 5.9 s, smaller. The newest hosted survey row was not re-read: UNKNOWN - verify.
No other existing test line was edited.
