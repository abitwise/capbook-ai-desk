---
id: 20261217T013114Z-software-engineer-observation-2d5eaa4e
kind: observation
by: software-engineer
at: 2026-12-17T01:31:14.265Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-dev
  - ADR-0032
  - ADR-0002
  - 7fdcced1
  - 20261215T075844Z-tech-lead-decision-a6305e8f
supersedes: 
seal: sha256:115feacb8fa1c33ba32109c8884aac7befe81cf296e97a8e6c0d57ac60296b03
---

# Software engineer (cap026-dev): CAP-026 branch, tests, gate and what was not checked

Branch grugops/ticket-to-pr-CAP-026, worktree /tmp/capdesk-cap026, head 7fdcced1, 7 commits from fdc9d3db. Not merged, not pushed.

New tests: test/core/context/pack.test.ts (c1, 2, 3, 8, 11, 12, 20, 22), pack-property.test.ts (c5), test/cli/cap026-context.test.ts (c3, 6, 7, 9, 20, 22), cap026-context-run.test.ts (c4, 13, 14, 16, 21), cap026-show.test.ts (c19), test/core/book/cap026-immutable-packs.test.ts (c4e), test/docs/cap026-privacy-packs.test.ts (c23). c10 is met by CAP-030's md-escape.test.ts, unedited; c15 by codes.test.ts with E-1.
E-1 to E-5 are edited, one commit each. No other existing test was edited.

T1 gate on 7fdcced1: vitest exit 0, 402 files, 10041/10041, N = 0, registry exit 0, Lines 98.8, 1892 s, Node v26.14.0. Base main, merge base fdc9d3db. Excluded by the selector: parse-work-calibration-p4b-2, parse-work-calibration, parse-work-p4b-qe. The other 17 heavy files ran. Records: /tmp/claude-1000/s/504679386370/scratchpad/cap026/ (gate.log, vitest.json, tier.json; the failed first run is in gate1/). Lint, typecheck and build exit 0.
19 source mutations each made a new test fail; they ran before the file move in 7fdcced1 and were not repeated.

Not checked: T2, macOS, the merge with CAP-025, and a damaged or missing state.yaml through `context` or `show` (pass-through, no test).
