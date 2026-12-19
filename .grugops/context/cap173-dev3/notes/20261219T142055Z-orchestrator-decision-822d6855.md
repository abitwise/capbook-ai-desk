---
id: 20261219T142055Z-orchestrator-decision-822d6855
kind: decision
by: orchestrator
at: 2026-12-19T14:20:55.077Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - 6f9449d7
supersedes: 
seal: sha256:51d616d6d6da7bf55a14b03d1abfbf550b0626f644d8ba24dbb918a9619aa59c
---

Routing: three small commits on CAP-173.

**Subject.** Branch `grugops/ticket-to-pr-CAP-173`, worktree /tmp/capdesk-cap173, at ed79050d. Tech Lead note 6f9449d7 (context `tl173b`) has the exact code and test cases.

**Task.** Tests first, one commit each:
1. The kit line: `--as-of '<as-of>'` in step 2 of `kit/roles/portfolio-analyst.md`, with its golden line and a test.
2. The label line `Cash buckets:` in the pack only, with its tests, golden files and docs line.
3. E-173-5, **only if** QE has approved it: read `node tools/grugops/note.js read cap173-elines` when commits 1 and 2 are done, and apply exactly the text QE approves. If there is no ruling yet, leave it out and say so.

T7 stays out.

**Limits.** Commit on the branch only; no push, no merge, no board move. No other existing test changes: stop and name any that must. Light files only. A full gate may run on core 0: use `taskset -c 1` and leave the suite lock alone. The scratchpad is shared: make your own folder in it (`cap173-dev3/`), write only there and delete only that; write nothing else under /tmp. `test/build/package-files.test.ts` fails with npm 12 (CAP-175): not yours.

**Hand-back.** One note in this context (`cap173-dev3`), written from the main checkout: the full commit hashes, the test counts, and **the complete E-173-1 text for the owner**: every kit line before and after, the 16 of note 310f52e4 and the new one, as `git diff d32fe715~1..HEAD -- kit/roles` shows them. Then run `claim.js done cap173-dev3` there.
