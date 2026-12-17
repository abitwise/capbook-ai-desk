---
id: 20261217T025538Z-software-engineer-observation-aac79148
kind: observation
by: software-engineer
at: 2026-12-17T02:55:38.725Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - ADR-0030
  - CAP-051
  - NFR-10
  - NFR-15
  - 67099f97
  - 20261217T024919Z-architect-design-decision-cf9c8234
  - 20261217T024352Z-security-nfr-decision-bbf0cb6d
supersedes: 20261217T025517Z-software-engineer-observation-c1b50bd8
seal: sha256:496c6120f7364abf63d5dc2d6511ca15499c59c7b73b0b8bf32a983998618e15
---

Replaces note c1b50bd8, which wrongly said all light files pass.
CAP-025 fix for S25-1 at 67099f97 on grugops/ticket-to-pr-CAP-025, per note cf9c8234 section 1.
- `findOpenRun(root, names)` in src/core/run/manifest.ts walks the run ids from last to first, passes over RUN_NOT_FOUND, and stops at the first manifest: the open run, none, or the reader's fault. `run start` calls it; CAP-051 can call it with its own `listRuns` names.
- The quadratic listing cost stays. An lstat before the read would skip the fault of a run folder that cannot be listed, so the refusals would not be the same; a faster reader path is not a small change.
- Review L2: one `closedText` for `run finish` and `run abandon`. docs/commands.md `run start` step 1 and docs/privacy.md (C25-1 text, verbatim) updated.
- Tests: 11 new cases in test/cli/cap025-seams.test.ts; 7 fail on d939ee78, among them all 5 S25-1 probe cases. No test file from before CAP-025 changed.
Results: lint, typecheck, build exit 0. run-heap.test.ts 3/3 under the lock. Touched light files: 28 files, 499 of 500 pass, 1 FAILS. No T1 at this head, as instructed.
OPEN, the branch is red until decided: test/cli/cap024-qe.test.ts "past 9999" starts a second run while 0001-status is open under an empty 9999-status, and expects exit 0. That is the S25-1 fault itself, so it now gets RUN_OPEN. The edit it needs is outside E-1 to E-8, so it is not made. Proposed E-9: `await runJson(root, "run", "finish", "0001-status");` before the mkdirSync of 9999-status, every assertion unchanged. Tried, then reverted: the file passes with it.
Not checked: macOS; the merge with CAP-026; the walk with a near-limit manifest under skipped folders; the time cost, not re-measured.
