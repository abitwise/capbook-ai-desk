---
id: 20261217T025517Z-software-engineer-observation-c1b50bd8
kind: observation
by: software-engineer
at: 2026-12-17T02:55:17.863Z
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
supersedes: 
seal: sha256:2c8017324667a70d27fdc66827ebb771401ac4675714bb201266212d85c83040
---

CAP-025 fix for S25-1 at 67099f97 on grugops/ticket-to-pr-CAP-025, per note cf9c8234 section 1.
- `findOpenRun(root, names)` in src/core/run/manifest.ts walks the run ids from last to first, passes over RUN_NOT_FOUND, and stops at the first manifest: the open run, none, or the reader's fault. `run start` calls it; CAP-051 can call it with its own `listRuns` names.
- The quadratic listing cost stays. An lstat before the read would skip the fault of a run folder that cannot be listed, so the refusals would not be the same; a faster reader path is not a small change.
- Review L2: one `closedText` for `run finish` and `run abandon`. docs/commands.md `run start` step 1 and docs/privacy.md (C25-1 text, verbatim) updated.
- Tests: 11 new cases in test/cli/cap025-seams.test.ts; 7 fail on d939ee78, among them all 5 S25-1 probe cases. No test file from before CAP-025 changed.
Results: lint, typecheck, build exit 0; the touched light files and run-heap.test.ts pass (counts in the hand-back). No T1 at this head, as instructed.
Not checked: macOS; the merge with CAP-026; the walk with a near-limit manifest under skipped folders; the time cost, not re-measured.
