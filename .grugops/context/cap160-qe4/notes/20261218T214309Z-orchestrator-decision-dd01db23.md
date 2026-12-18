---
id: 20261218T214309Z-orchestrator-decision-dd01db23
kind: decision
by: orchestrator
at: 2026-12-18T21:43:09.150Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - 7f2b606b
  - 35be414e
supersedes: 
seal: sha256:1cc5b4ed53c6f9d863b12b83b155434c519c630b857eb2462baf849cc70ff2bc
---

Routing: QE round 4 on CAP-160, for criterion 6 only plus the regression check.

**Subject.** Engineer head 7f2b606b (note 35be414e, context `cap160-d5`), one commit on 391061a7. Your earlier rounds: b09de099, 0536a9c1, b55a63ad (context `cap160-qe`). The owner approved OI-160-2 (note d264533f, item 4), so criterion 6 applies.

**Task.**
- Worktree /tmp/capdesk-cap160-qe, branch `grugops/qe-CAP-160` at 65cdfabf. Merge 7f2b606b there with `git merge`.
- Test criterion 6 and its two unchanged cases. Look for ways past the new rule, and judge each against the approved wording in ca2ab72e 2-b (context `cap160-oi`).
- Criterion 8: the criterion 6 mutant, plus any you add. Criterion 7 for `fixture-cache.test.ts` and any file you touch. Criterion 9: the diff and the E-line count for the whole branch.
- Rerun the light test files this ticket touches at the new head, each alone. No full suite and no heavy file.
- Append QE tests only where a gap needs one. Edit no existing line.

**Hand-back.** One note in this context (`cap160-qe4`), written from the main checkout, with the verdict, the QE head commit and the gaps. Then run `claim.js done cap160-qe4` there. Do not move the board, push or merge to `main`.
