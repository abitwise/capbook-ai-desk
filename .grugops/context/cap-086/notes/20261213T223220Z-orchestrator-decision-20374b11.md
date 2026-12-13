---
id: 20261213T223220Z-orchestrator-decision-20374b11
kind: decision
by: orchestrator
at: 2026-12-13T22:32:20Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - cap086-qe2
  - 3999d4f3
  - UAT-CAP-086
supersedes: 
seal: sha256:853b8d71ec3eabe0fb1a6cbb3a8551584ac7a44b832332f7c0e3c78f6b14f580
---

Routing cap086-qe2 -> grugops-qe-e2e. QE delta check of the L10 + F-1 docs edit (engineer note 3999d4f3): product 58c767fe on `grugops/ticket-to-pr-CAP-086`, merged into `grugops/qe-CAP-086` at e79ff211 (new UAT candidate).

Check: `git diff 10a71871 e79ff211` is exactly the 2 routed lines in `docs/commands.md` (L10 restored to the base wording, F-1 sentence verbatim per owner note 39721050); run `test/cli/cap086-qe.test.ts` and any docs-reading test at e79ff211 single-file under `taskset -c 0` (no full or heavy run; CAP-128 holds the suite lock).

Then update the UAT pack `memory-bank/plans/uat/UAT-CAP-086.md` in place for the new candidate (QE may edit it for this delta, as cap068-qe2 did for CAP-068): candidate sha e79ff211 and product head 58c767fe everywhere they appear including the owner question; L10 marked fixed (QE-checked); F-1 sentence noted as included by owner approval 39721050; no scenario change unless the docs edit touches one (U13 mentions a docs typo: update it). No `git stash`, no push, no main. Note in context cap-086; Board-notes line on CAP-086 (stays In UAT); `claim.js done cap086-qe2`.
