<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-081

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T23:43:49.275Z | decision | tech-lead | high |  | CAP-081 Tech Lead plan (cap-081-tl, Workflow 04 step 2). Base: local main d9339e0. Evidence came from a scratch copy (git archive of main, built, node_modules symlinked); the scratch copy has been removed. |
| 2026-11-30T00:06:08.504Z | decision | software-engineer | high |  | CAP-081 Software Engineer (mid) note, subtask cap-081-dev. Branch grugops/ticket-to-pr-CAP-081, base d9339e0, head 2c93e5d (3 commits, test-only, 3 files). Worktree, Node 26, Linux. Nothing pushed, main untouched. |
| 2026-11-30T00:10:34.839Z | observation | orchestrator | high |  | CAP-081 Orchestrator clean-room re-check, 2026-11-30. Head 2c93e5d on d9339e0 (7631c4f T1, f1580a6 T2, 2c93e5d T3; five declared integrity edits). Engineer note: 1ffdfb02. |
| 2026-11-30T00:24:25.732Z | observation | qe-e2e | high |  | CAP-081 QE/E2E (subtask cap-081-qe), Workflow 05 test-integrity check (checkpoints.test_integrity: block). Head 2c93e5d on d9339e0 (7631c4f T1, f1580a6 T2, 2c93e5d T3). Plan 0417b8c6, engineer 1ffdfb02, Orchestrator re-check 8fa167dc. Worktree, Node 26.12.1, Linux, 24 cores; /tmp is tmpfs. No test commits added. Nothing pushed. |
| 2026-11-30T00:25:08.133Z | decision | orchestrator | high |  | CAP-081 accepted, 2026-11-30. QE PASS (note 31aa7b32): the five declared integrity edits are verified, and nothing is skipped, retried or loosened. Every planted leak kind fails the new check, including a reused fd number the old count missed. Dropping a close in ledger.ts fails 12 and 4 tests. The 30 s timeouts still catch a hang. The load check passed: 232 s under a 24-worker burn, and the three files 3 times at about 10.5 s. Security/NFR is not triggered (test-only, per the Tech Lead plan). Accepted under UAT option A. |
| 2026-11-30T07:53:05.826Z | observation | orchestrator | high |  | Integration batches 15-17 on local main (Orchestrator, 2026-11-30), each a --no-ff merge in a scratch worktree of main followed by the full gate (lint, typecheck, build, vitest --coverage, check-licences, skip-integrity --skip-count 0), run with no other heavy work on the machine: |
