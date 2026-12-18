---
id: 20261218T214309Z-orchestrator-decision-74fe798f
kind: decision
by: orchestrator
at: 2026-12-18T21:43:09.184Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - ea8050cf
  - c139be65
supersedes: 
seal: sha256:c09f26930e83649a9ae9afaeb39af7172237bf4286b01aaf7fae793b3bbcde99
---

Routing: QE on CAP-152.

**Subject.** Branch `grugops/ticket-to-pr-CAP-152` at ea8050cf, base 0bf5db89. Engineer note 60144f04 (context `cap152-dev`), code review c139be65 `Review: pass` (context `cap152-review`), plans 92542267 (`cap150-plan`) and a640c041 (`tl-160-152`).

**Task.**
- Make a worktree /tmp/capdesk-cap152-qe on a new branch `grugops/qe-CAP-152` cut from ea8050cf. Leave /tmp/capdesk-cap152 and /tmp/capdesk-cap152-base as they are.
- Criterion 5: the product mutant is yours; the engineer did not run it. Check the engineer's fault evidence, and repeat a fault where you doubt it.
- Verify criteria 2, 3, 4 and 6. For criterion 1, check the engineer's saved logs; measure again only if they do not support the claim.
- Judge the two LOW review findings as test gaps. A fix would change text the owner signed, so do not make one.

**Wording.** Criteria 1, 3, 5, 6 and 7 still carry old references (base aadbce40, "+ 1000000", 2358.70 s). The owner has not approved a correction. Test against the branch's real base 0bf5db89, and name each place where the written criterion and your evidence differ. Do not reword a criterion.

**Limits.** Each of the 4 files is heavy: run it only inside the suite lock, one at a time, in the AGENTS.md form. If the lock is held, stop and report. No full-suite run; the batch T2 is the Orchestrator's. Undo each mutant with `git checkout HEAD -- <path>`, never `git stash`. Rebuild `dist` after undoing a product mutant.

**Hand-back.** One note in this context (`cap152-qe`), written from the main checkout, with the verdict, the QE head commit and the gaps. Then run `claim.js done cap152-qe` there. Do not move the board, push or merge to `main`.
